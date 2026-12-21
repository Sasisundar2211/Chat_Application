const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

const {
  startServer,
  post,
  get,
  tokenFor,
  TEST_USER_ID,
  OTHER_USER_ID,
} = require("./helpers");

let server;
let base;

before(async () => {
  ({ server, base } = await startServer());
});

after(() => {
  server.close();
});

test("health check responds", async () => {
  const { status, json } = await get(base, "/");
  assert.equal(status, 200);
  assert.equal(json.success, true);
});

test("unknown routes return JSON 404", async () => {
  const { status, json } = await get(base, "/definitely-not-a-route");
  assert.equal(status, 404);
  assert.equal(json.success, false);
});

test("malformed JSON body is rejected with 400", async () => {
  const res = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not json",
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.equal(json.success, false);
});

test("login validates required fields before touching the database", async () => {
  const { status, json } = await post(base, "/auth/login", {
    body: { email: "" },
  });
  assert.equal(status, 400);
  assert.equal(json.success, false);
});

test("login rate limiting is disabled in tests (no 429 under load)", async () => {
  for (let i = 0; i < 8; i++) {
    const { status } = await post(base, "/auth/login", { body: {} });
    assert.equal(status, 400);
  }
});

test("send-message requires authentication", async () => {
  const { status, json } = await post(base, "/messages/send-message", {
    body: { message: "hi", reciever: OTHER_USER_ID },
  });
  assert.equal(status, 401);
  assert.equal(json.success, false);
});

test("send-message rejects an empty message", async () => {
  const { status, json } = await post(base, "/messages/send-message", {
    token: tokenFor(),
    body: { message: "   ", reciever: OTHER_USER_ID },
  });
  assert.equal(status, 400);
  assert.equal(json.success, false);
});

test("send-message rejects a malformed receiver id", async () => {
  const { status, json } = await post(base, "/messages/send-message", {
    token: tokenFor(),
    body: { message: "hello", reciever: "not-an-object-id" },
  });
  assert.equal(status, 400);
  assert.match(json.message, /receiver id/i);
});

test("get-message rejects a malformed peer id", async () => {
  const { status } = await get(base, "/messages/get-message/nope", {
    token: tokenFor(),
  });
  assert.equal(status, 400);
});

test("ai-suggest answers 501 when no API key is configured", async () => {
  const { status, json } = await post(base, "/messages/ai-suggest", {
    token: tokenFor(),
    body: { reciever: OTHER_USER_ID },
  });
  assert.equal(status, 501);
  assert.equal(json.success, false);
});

test("ai-suggest requires authentication", async () => {
  const { status } = await post(base, "/messages/ai-suggest", {
    body: { reciever: OTHER_USER_ID },
  });
  assert.equal(status, 401);
});

test("pusher auth requires authentication", async () => {
  const { status } = await post(base, "/pusher/auth", {
    body: { channel_name: `private-user-${TEST_USER_ID}`, socket_id: "1.1" },
  });
  assert.equal(status, 401);
});

test("pusher auth rejects joining another user's channel", async () => {
  const { status, json } = await post(base, "/pusher/auth", {
    token: tokenFor(),
    body: { channel_name: `private-user-${OTHER_USER_ID}`, socket_id: "1.1" },
  });
  assert.equal(status, 403);
  assert.equal(json.success, false);
});

test("pusher auth rejects a conversation you are not part of", async () => {
  const otherPair = "a".repeat(24) + "b".repeat(24);
  const { status } = await post(base, "/pusher/auth", {
    token: tokenFor(),
    body: {
      channel_name: `private-conversation-${otherPair}`,
      socket_id: "1.1",
    },
  });
  assert.equal(status, 403);
});

test("pusher auth accepts your own channel but answers 503 when unconfigured", async () => {
  const { status, json } = await post(base, "/pusher/auth", {
    token: tokenFor(),
    body: { channel_name: `private-user-${TEST_USER_ID}`, socket_id: "1.1" },
  });
  assert.equal(status, 503);
  assert.equal(json.success, false);
});

test("pusher auth refuses public channels", async () => {
  const { status } = await post(base, "/pusher/auth", {
    token: tokenFor(),
    body: { channel_name: "public-everyone", socket_id: "1.1" },
  });
  assert.equal(status, 403);
});

test("search-friend requires a non-empty query", async () => {
  const { status } = await post(base, "/friends/search-friend", {
    token: tokenFor(),
    body: { query: "  " },
  });
  assert.equal(status, 400);
});

test("add-friend rejects a malformed friend id", async () => {
  const { status } = await post(base, "/friends/add-friend/whatever", {
    token: tokenFor(),
  });
  assert.equal(status, 400);
});

test("accept-request rejects a malformed request id", async () => {
  const { status } = await post(base, "/friends/accept-request/nope", {
    token: tokenFor(),
  });
  assert.equal(status, 400);
});

test("profile upload without a file returns 400", async () => {
  const form = new FormData();
  const { status, json } = await post(base, "/auth/upload/profile-pic", {
    token: tokenFor(),
    body: form,
  });
  assert.equal(status, 400);
  assert.equal(json.success, false);
});

test("profile upload rejects non-image files with 415", async () => {
  const form = new FormData();
  form.append(
    "profilepic",
    new Blob(["definitely not an image"], { type: "text/plain" }),
    "evil.txt"
  );
  const { status, json } = await post(base, "/auth/upload/profile-pic", {
    token: tokenFor(),
    body: form,
  });
  assert.equal(status, 415);
  assert.match(json.message, /image/i);
});

test("CORS allows the configured frontend origin only", async () => {
  const allowed = await fetch(`${base}/`, {
    headers: { Origin: "http://localhost:5173" },
  });
  assert.equal(
    allowed.headers.get("access-control-allow-origin"),
    "http://localhost:5173"
  );

  const denied = await fetch(`${base}/`, {
    headers: { Origin: "http://evil.example" },
  });
  assert.equal(denied.headers.get("access-control-allow-origin"), null);
});

test("database failures surface as JSON 500, not a hang", async () => {
  // bufferCommands is disabled in helpers, so this query fails immediately.
  const { status, json } = await post(base, "/auth/login", {
    body: { email: "someone@example.com", password: "password123" },
  });
  assert.equal(status, 500);
  assert.equal(json.success, false);
  assert.ok(typeof json.message === "string");
});
