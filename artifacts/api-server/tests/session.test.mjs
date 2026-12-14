import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword, needsPasswordUpgrade, issueSession, readSession } from "../src/lib/session.ts";

test("new passwords are salted and checked without exposing the input", async () => {
  const password = "a-local-test-password";
  const hash = await hashPassword(password);
  assert.equal(needsPasswordUpgrade(hash), false);
  assert.notEqual(hash, await hashPassword(password));
  assert.ok(!hash.includes(password));
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword("wrong-password", hash), false);
});

test("existing credentials can still sign in and are marked for upgrade", async () => {
  const legacy = "old-local-test-password";
  assert.equal(needsPasswordUpgrade(legacy), true);
  assert.equal(await verifyPassword(legacy, legacy), true);
  assert.equal(await verifyPassword("wrong-password", legacy), false);
});

test("sessions are HTTP-only, expire, and cannot be changed to a different profile", () => {
  const secret = "a-unique-test-only-secret-for-sessions";
  let cookie;
  issueSession({ cookie: (...args) => { cookie = args; } }, 123, secret);
  const [name, value, options] = cookie;
  assert.equal(name, "yasi_session");
  assert.equal(options.httpOnly, true);
  assert.equal(options.sameSite, "strict");
  assert.equal(readSession(value, secret), 123);
  assert.equal(readSession(value.replace(/^123/, "124"), secret), null);
  assert.equal(readSession(value, secret, Date.now() + options.maxAge + 1_000), null);
});
