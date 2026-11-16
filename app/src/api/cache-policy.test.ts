import { afterAll, expect, test } from "bun:test";
import { CACHE } from "./http-cache";
import { ROUTE_TABLE } from "./route-kit";
import { harness } from "./test-support";

const PRICES = ["/v1/gears", "/v1/gears/{id}", "/v1/tolls", "/v1/exit", "/v1/governor", "/v1/status", "/v1/markets/status", "/v1/governor/exit-reserve", "/v1/governor/exposure", "/v1/account/{address}"];
const LISTS = ["/v1/config", "/v1/risk"];

const built = await harness("cachepolicy"); // creating the app registers every route into the table
afterAll(async () => { await built?.close(); });

test("prices are cached 5 seconds and static lists 60 seconds", () => {
  if (!built) return;
  expect(CACHE).toEqual({ price: "public, max-age=5", list: "public, max-age=60" });
  const cacheOf = (path: string) => ROUTE_TABLE.find((r) => r.method === "GET" && r.path === path)?.cache;
  for (const path of PRICES) expect(cacheOf(path)).toBe(CACHE.price);
  for (const path of LISTS) expect(cacheOf(path)).toBe(CACHE.list);
});

test("every public read route declares a public cache time; only the live quote is no-store", async () => {
  if (!built) return;
  const reads = ROUTE_TABLE.filter((r) => r.method === "GET" && r.tag !== "docs" && !r.path.startsWith("/v1/compat/")); // the compat routes keep the website's own contract
  expect(reads.length).toBeGreaterThan(15);
  for (const r of reads) {
    if (r.path === "/v1/quote") { expect(r.cache).toBeUndefined(); continue; }
    if (!r.cache) throw new Error(`no cache time on ${r.path}`);
    expect(r.cache).toMatch(/^public, max-age=\d+$/);
  }
});
