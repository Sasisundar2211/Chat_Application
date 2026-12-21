/**
 * Offline demo of the Edge-AI ranking engine.
 *
 * The production path embeds text with a MiniLM transformer running on
 * ONNX Runtime Web inside the browser (see src/ai/edge.js). Model weights
 * are fetched by the end user's browser at runtime, so CI/sandbox
 * environments cannot download them — this script therefore uses a
 * deterministic hashed bag-of-words stand-in embedder and exercises the
 * *same* ranking code (src/ai/ranking.js) the app ships with.
 *
 * Run: npm run demo:ai
 */

import {
  cosineSimilarity,
  rankBySimilarity,
  formatScore,
} from "../src/ai/ranking.js";

// ── stand-in embedder (64-dim hashed bag-of-words, L2-normalized) ──────
function fnv1a(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

const STOPWORDS = new Set([
  "a", "an", "and", "are", "at", "for", "in", "is", "it", "of", "on", "or",
  "the", "to", "we", "you", "this", "that", "with", "what", "when", "how",
]);

function hashEmbed(text, dim = 1024) {
  const vector = new Array(dim).fill(0);
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token && !STOPWORDS.has(token));
  for (const token of tokens) {
    vector[fnv1a(token) % dim] += 1;
  }
  const norm = Math.sqrt(vector.reduce((s, v) => s + v * v, 0)) || 1;
  return vector.map((v) => v / norm);
}

// ── sample conversation ────────────────────────────────────────────────
const conversation = [
  { sender: "them", text: "Can we push the release to Friday?" },
  { sender: "me", text: "Friday works — I will freeze main tomorrow." },
  { sender: "them", text: "What is the ETA on the API migration?" },
  { sender: "me", text: "Two days, the hard part is already done." },
  { sender: "them", text: "Are we still on track for the deployment deadline?" },
  { sender: "me", text: "Yes, the deadline is Friday and staging is green." },
  { sender: "them", text: "How much did the incident cost us?" },
  { sender: "me", text: "Roughly two hours of downtime, no data loss." },
];

const query = "when is the deadline for the deploy?";
const queryVector = hashEmbed(query);

const items = conversation.map((message) => ({
  vector: hashEmbed(message.text),
  message,
}));

// ── sanity checks ──────────────────────────────────────────────────────
const selfSimilarity = cosineSimilarity(queryVector, queryVector);
if (Math.abs(selfSimilarity - 1) > 1e-9) {
  throw new Error(`sanity failed: self-similarity was ${selfSimilarity}`);
}

const t0 = performance.now();
const ranked = rankBySimilarity(queryVector, items, 4);
const elapsed = (performance.now() - t0).toFixed(3);

// ── output ─────────────────────────────────────────────────────────────
console.log("═".repeat(72));
console.log(" EDGE-AI RANKING ENGINE · offline demo (hashed BoW stand-in)");
console.log("═".repeat(72));
console.log(` model (browser): Xenova/all-MiniLM-L6-v2 · int8 · 384-dim`);
console.log(` stand-in dim   : 1024 |  self-similarity sanity: ${selfSimilarity.toFixed(3)}`);
console.log(` query          : "${query}"`);
console.log("─".repeat(72));
for (const { score, item } of ranked) {
  const who = item.message.sender === "me" ? "me  " : "them";
  const text = item.message.text.length > 52
    ? item.message.text.slice(0, 49) + "…"
    : item.message.text;
  console.log(`  ${formatScore(score).padStart(6)}  [${who}] ${text}`);
}
console.log("─".repeat(72));
console.log(` ranked ${items.length} messages → top ${ranked.length} in ${elapsed} ms`);
console.log(" in-app: same pipeline on WebGPU/WASM with real embeddings.\n");
