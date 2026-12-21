const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const {
  signAccessToken,
  signActivationToken,
  verifyAccessToken,
  verifyActivationToken,
} = require("../utils/tokens");

const USER = { _id: "64a000000000000000000001", name: "Tester" };

before(() => {
  process.env.JWT_SECRET = "test-secret";
});

after(() => {
  // leave env as-is; other files set their own
});

test("access token round-trips id and name", () => {
  const token = signAccessToken(USER);
  const data = verifyAccessToken(token);
  assert.equal(data._id, USER._id);
  assert.equal(data.name, USER.name);
});

test("access token carries an expiry (exp in the future, within 7 days)", () => {
  const token = signAccessToken(USER);
  const data = verifyAccessToken(token);
  const now = Math.floor(Date.now() / 1000);
  assert.ok(data.exp > now, "exp must be in the future");
  assert.ok(data.exp <= now + 7 * 24 * 3600 + 60, "exp must be within 7d");
});

test("access token accepts the Bearer prefix", () => {
  const token = signAccessToken(USER);
  const data = verifyAccessToken(`Bearer ${token}`);
  assert.equal(data._id, USER._id);
});

test("access token rejects garbage and missing tokens", () => {
  assert.throws(() => verifyAccessToken("garbage"));
  assert.throws(() => verifyAccessToken(undefined));
  assert.throws(() => verifyAccessToken(""));
});

test("activation token cannot be used as an access token", () => {
  const activation = signActivationToken(USER);
  assert.throws(() => verifyAccessToken(activation));
  const data = verifyActivationToken(activation);
  assert.equal(data._id, USER._id);
  assert.equal(data.purpose, "activate");
});

test("access token cannot be used as an activation token", () => {
  const access = signAccessToken(USER);
  assert.throws(() => verifyActivationToken(access));
});

test("token signed with a different secret is rejected", () => {
  const jwt = require("jsonwebtoken");
  const forged = jwt.sign({ _id: USER._id }, "wrong-secret");
  assert.throws(() => verifyAccessToken(forged));
});

test("missing JWT_SECRET fails loudly", () => {
  const saved = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  try {
    assert.throws(() => signAccessToken(USER), /JWT_SECRET is not configured/);
  } finally {
    process.env.JWT_SECRET = saved;
  }
});
