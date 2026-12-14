import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";

test("production bundle starts without a database and serves health separately from accounts", async () => {
  delete process.env.DATABASE_URL;
  process.env.NODE_ENV = "production";
  process.env.SESSION_SECRET = "test-only-secret-long-enough-for-local-tests";
  const { default: app } = await import("../dist/app.cjs");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const origin = "http://127.0.0.1:" + server.address().port;
    const health = await fetch(origin + "/api/healthz");
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok" });
    const signin = await fetch(origin + "/api/auth/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "local-test@example.com", password: "local-test-only" }),
    });
    assert.equal(signin.status, 503);
    assert.deepEqual(await signin.json(), { error: "The account service is temporarily unavailable" });
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
