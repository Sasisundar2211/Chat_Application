// Pure similarity math — no DOM, no model imports, runnable in Node
// (see scripts/ranking-demo.mjs). The browser engine produces the
// vectors; this file only ranks them.

/** Cosine similarity between two equal-length vectors (0 when degenerate). */
export function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Rank items by cosine similarity to a query vector.
 * @param {number[]} queryVector
 * @param {{vector: number[]}[]} items
 * @param {number} topK
 * @returns {{score: number, item: object}[]} best first
 */
export function rankBySimilarity(queryVector, items, topK = 5) {
  return items
    .map(({ vector, ...rest }) => ({
      score: cosineSimilarity(queryVector, vector),
      item: rest,
    }))
    .sort((x, y) => y.score - x.score)
    .slice(0, Math.max(0, topK));
}

/** Human-friendly similarity display (cosine clamped to 0..1). */
export function formatScore(score) {
  const pct = Math.min(1, Math.max(0, score)) * 100;
  return `${pct.toFixed(1)}%`;
}
