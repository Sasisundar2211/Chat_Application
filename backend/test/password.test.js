const { test } = require("node:test");
const assert = require("node:assert/strict");

// bcrypt v6 sanity: the password hashing API the app relies on still works.
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");

test("bcrypt hashes and verifies passwords (promise API)", async () => {
  const hash = await bcrypt.hash("correct horse battery staple", 4);
  assert.notEqual(hash, "correct horse battery staple");
  assert.equal(await bcrypt.compare("correct horse battery staple", hash), true);
  assert.equal(await bcrypt.compare("wrong password", hash), false);
});

test("bcrypt.hashSync works for the legacy sync path", () => {
  const hash = bcrypt.hashSync("another-password", 4);
  assert.equal(bcrypt.compareSync("another-password", hash), true);
});

test("nodemailer still exposes createTransport/sendMail", () => {
  const transport = nodemailer.createTransport({
    host: "smtp.example.com",
    port: 587,
    auth: { user: "u", pass: "p" },
  });
  assert.equal(typeof transport.sendMail, "function");
});
