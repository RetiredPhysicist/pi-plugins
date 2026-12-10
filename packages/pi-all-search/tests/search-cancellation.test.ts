import { test } from "node:test";
import assert from "node:assert/strict";
import { executeSingleSearchWithTimeout } from "../src/web-search.js";
import type { SearchProvider } from "../src/providers/types.js";

for (const reason of ["timeout", "caller"] as const) {
  test(`${reason} cancels the in-flight provider and prevents another request`, async () => {
    const caller = new AbortController();
    const calls: string[] = [];
    const providers = new Map<string, SearchProvider>([
      ["exa", { name: "exa", async search(_q, _n, signal) {
        calls.push("exa");
        await new Promise<void>(resolve => signal!.addEventListener("abort", () => resolve(), { once: true }));
        return { results: [] };
      } }],
      ["tavily", { name: "tavily", async search() { calls.push("tavily"); return { results: [] }; } }],
    ]);
    const pending = executeSingleSearchWithTimeout(providers, "query", 5, "exa", caller.signal, reason === "timeout" ? 5 : 1000);
    if (reason === "caller") caller.abort(new Error("cancelled by caller"));
    await assert.rejects(pending, reason === "timeout" ? /timed out/ : /cancelled by caller/);
    assert.deepEqual(calls, ["exa"]);
  });
}
