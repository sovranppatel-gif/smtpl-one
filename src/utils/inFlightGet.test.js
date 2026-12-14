import test from "node:test";
import assert from "node:assert/strict";
import { fetchInFlightGet } from "./inFlightGet.js";

test("identical GET callers receive independently readable JSON bodies", async () => {
  let calls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options = {}) => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "X-Test": "preserved",
      },
    });
  };

  try {
    const [first, second] = await Promise.all([
      fetchInFlightGet("https://example.test/data", {
        credentials: "omit",
      }),
      fetchInFlightGet("https://example.test/data", {
        credentials: "omit",
      }),
    ]);

    assert.equal(calls, 1);
    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(first.headers.get("X-Test"), "preserved");
    assert.deepEqual(await first.json(), { ok: true });
    assert.deepEqual(await second.json(), { ok: true });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("different Authorization headers never share responses", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options = {}) => {
    const authorization =
      options.headers?.Authorization || options.headers?.authorization || "";
    return new Response(JSON.stringify({ authorization }), { status: 200 });
  };

  try {
    const [a, b] = await Promise.all([
      fetchInFlightGet("https://example.test/private", {
        headers: { Authorization: "Bearer a" },
      }),
      fetchInFlightGet("https://example.test/private", {
        headers: { Authorization: "Bearer b" },
      }),
    ]);

    assert.deepEqual(await a.json(), { authorization: "Bearer a" });
    assert.deepEqual(await b.json(), { authorization: "Bearer b" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("cookie-authenticated requests bypass deduplication", async () => {
  let calls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ calls }), { status: 200 });
  };

  try {
    const [a, b] = await Promise.all([
      fetchInFlightGet("https://example.test/me", { credentials: "include" }),
      fetchInFlightGet("https://example.test/me", { credentials: "include" }),
    ]);

    assert.equal(calls, 2);
    assert.equal((await a.json()).calls, 1);
    assert.equal((await b.json()).calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("failed requests are removed and can be retried", async () => {
  let calls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) throw new Error("temporary failure");
    return new Response(JSON.stringify({ retried: true }), { status: 200 });
  };

  try {
    await assert.rejects(
      fetchInFlightGet("https://example.test/retry", {
        credentials: "omit",
      }),
      /temporary failure/
    );
    const retried = await fetchInFlightGet("https://example.test/retry", {
      credentials: "omit",
    });
    assert.equal(calls, 2);
    assert.deepEqual(await retried.json(), { retried: true });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("different URLs and mutating methods are not deduplicated", async () => {
  let calls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify({ calls }), { status: 200 });
  };

  try {
    await Promise.all([
      fetchInFlightGet("https://example.test/a", { credentials: "omit" }),
      fetchInFlightGet("https://example.test/b", { credentials: "omit" }),
      fetchInFlightGet("https://example.test/a", {
        method: "POST",
        credentials: "omit",
      }),
    ]);
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
