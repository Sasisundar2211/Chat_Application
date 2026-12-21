const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizeId,
  buildConversationId,
  buildConnectionId,
  splitPairId,
} = require("../utils/ids");

const A = "64a000000000000000000001";
const B = "ffffffffffffffffffffffff";

test("pair id is symmetric regardless of argument order", () => {
  assert.equal(buildConversationId(A, B), buildConversationId(B, A));
  assert.equal(buildConnectionId(A, B), buildConversationId(A, B));
});

test("pair id concatenates the two lowercased ids", () => {
  const expected = A + B; // A < B lexicographically
  assert.equal(buildConversationId(A, B), expected);
  assert.equal(buildConversationId(B, A), expected);
});

test("pair id normalizes uppercase and whitespace input", () => {
  assert.equal(
    buildConversationId(` ${A.toUpperCase()} `, B),
    buildConversationId(A, B)
  );
});

test("splitPairId round-trips a built pair id", () => {
  const pair = buildConversationId(A, B);
  const [left, right] = splitPairId(pair);
  assert.deepEqual([left, right].sort(), [A, B].sort());
});

test("normalizeId rejects malformed ids with statusCode 400", () => {
  for (const bad of [undefined, null, "", "not-an-id", "123", A.slice(0, 23)]) {
    assert.throws(
      () => normalizeId(bad, "test id"),
      (err) => err.statusCode === 400
    );
  }
});

test("buildConversationId rejects mismatched-id concatenation tricks", () => {
  // A 47-char id and a 25-char id would still be 24+24 if both were valid,
  // but each side must independently be a valid object id.
  assert.throws(
    () => buildConversationId("zzzzzzzzzzzzzzzzzzzzzzzz", B),
    (err) => err.statusCode === 400
  );
});

test("splitPairId rejects non-48-hex strings", () => {
  for (const bad of ["", A, A + B.slice(0, 23), "x".repeat(48)]) {
    assert.throws(
      () => splitPairId(bad),
      (err) => err.statusCode === 400
    );
  }
});
