// ── On-device Edge-AI engine ────────────────────────────────────────────
// Runs a quantized sentence-embedding model (all-MiniLM-L6-v2, int8,
// 384-dim) entirely in the browser via Transformers.js + ONNX Runtime
// Web. No API key, no cloud call, no data leaves the device: the model
// weights (~23 MB) are fetched once from the Hugging Face CDN by the
// user's browser and then served from the HTTP cache.
//
// State is exposed as a useSyncExternalStore-compatible external store
// (subscribe/getSnapshot) so components read live engine telemetry —
// status, download progress, load time, backend — without effects that
// call setState.

import { rankBySimilarity } from "./ranking.js";

const MODEL_ID = "Xenova/all-MiniLM-L6-v2";
const DIM = 384;
const EMBED_BATCH = 32;

function detectBackend() {
  if (typeof navigator === "undefined") return "node";
  if (navigator.gpu) return "WebGPU available · WASM runtime";
  return "WASM (SIMD)";
}

let snapshot = Object.freeze({
  status: "idle", // idle | loading | ready | error
  progress: 0, // model download progress (%)
  loadMs: 0, // time from first request to ready
  model: MODEL_ID,
  dim: DIM,
  backend: detectBackend(),
  indexed: 0, // messages embedded so far (session cache)
  lastQueryMs: 0, // last embed+rank latency
  error: null,
});

const listeners = new Set();

function setState(patch) {
  snapshot = Object.freeze({ ...snapshot, ...patch });
  for (const listener of listeners) listener();
}

export function subscribeEngine(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getEngineSnapshot() {
  return snapshot;
}

// ── model lifecycle ─────────────────────────────────────────────────────
let extractorPromise = null;

async function getExtractor() {
  if (extractorPromise) return extractorPromise;

  setState({ status: "loading", progress: 0, error: null });
  const startedAt = performance.now();

  extractorPromise = import("@huggingface/transformers")
    .then(({ pipeline }) =>
      pipeline("feature-extraction", MODEL_ID, {
        dtype: "q8",
        progress_callback: (event) => {
          if (
            event &&
            event.status === "progress" &&
            typeof event.progress === "number"
          ) {
            setState({ progress: Math.round(event.progress) });
          }
        },
      })
    )
    .then((pipe) => {
      setState({
        status: "ready",
        loadMs: Math.round(performance.now() - startedAt),
        progress: 100,
      });
      return pipe;
    })
    .catch((err) => {
      extractorPromise = null;
      setState({ status: "error", error: String(err?.message || err) });
      throw err;
    });

  return extractorPromise;
}

/** Warm the model up from a user gesture (shows download progress). */
export function preloadModel() {
  return getExtractor().catch(() => null);
}

// ── embeddings ──────────────────────────────────────────────────────────
export async function embed(texts) {
  const list = Array.isArray(texts) ? texts : [texts];
  const pipe = await getExtractor();
  const output = await pipe(list, { pooling: "mean", normalize: true });
  const { data, dims } = output;
  const dim = dims.length === 1 ? dims[0] : dims[dims.length - 1];
  const count = dims.length === 1 ? 1 : dims[0];
  const vectors = [];
  for (let i = 0; i < count; i++) {
    vectors.push(Array.from(data.subarray(i * dim, (i + 1) * dim)));
  }
  return vectors;
}

// ── incremental conversation index (per-message vector cache) ───────────
const vectorCache = new Map(); // message._id -> number[]

export async function ensureIndexed(messages) {
  const missing = (messages || []).filter(
    (m) => m && m._id && !vectorCache.has(m._id)
  );
  if (missing.length === 0) {
    setState({ indexed: vectorCache.size });
    return { added: 0, indexed: vectorCache.size };
  }

  let added = 0;
  for (let i = 0; i < missing.length; i += EMBED_BATCH) {
    const chunk = missing.slice(i, i + EMBED_BATCH);
    const vectors = await embed(
      chunk.map((m) => String(m.message ?? "").slice(0, 2000))
    );
    chunk.forEach((m, idx) => vectorCache.set(m._id, vectors[idx]));
    added += chunk.length;
    setState({ indexed: vectorCache.size });
  }
  return { added, indexed: vectorCache.size };
}

// ── high-level operations ───────────────────────────────────────────────

/** Semantic search over a conversation: meaning, not keywords. */
export async function searchConversation(query, messages, topK = 4) {
  const startedAt = performance.now();
  await ensureIndexed(messages);
  const [queryVector] = await embed([String(query)]);
  const items = (messages || [])
    .filter((m) => m && m._id && vectorCache.has(m._id))
    .map((m) => ({ vector: vectorCache.get(m._id), message: m }));
  const ranked = rankBySimilarity(queryVector, items, topK);
  setState({ lastQueryMs: Math.round(performance.now() - startedAt) });
  return ranked.map(({ score, item }) => ({ message: item.message, score }));
}

/**
 * Retrieval-based smart reply: embeds the other side's last message and
 * ranks *your* past messages as candidate replies — fully on-device.
 */
export async function suggestReply(messages, myId, topK = 3) {
  const list = messages || [];
  const context = [...list]
    .reverse()
    .find((m) => String(m.sender) !== String(myId));
  if (!context) return null;

  const startedAt = performance.now();
  await ensureIndexed(list);
  const [queryVector] = await embed([String(context.message)]);

  const mine = list.filter(
    (m) => String(m.sender) === String(myId) && vectorCache.has(m._id)
  );
  if (mine.length === 0) return null;

  const ranked = rankBySimilarity(
    queryVector,
    mine.map((m) => ({ vector: vectorCache.get(m._id), message: m })),
    topK
  );
  setState({ lastQueryMs: Math.round(performance.now() - startedAt) });
  return {
    context,
    options: ranked.map(({ score, item }) => ({
      message: item.message,
      score,
    })),
  };
}
