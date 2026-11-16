import { describe, expect, test } from "bun:test";
import { DEGRADED_LAG_BLOCKS, EventRate, healthOf, lagOf } from "./metrics";
import { applyMigrations, createTestDatabase, testDatabaseUrl, type TestDatabase } from "../testing/db";
import { accrued, drain, FakeChain, GEAR_1, listGear, MARKET_TSLA, newState, TOKEN_1, testDeployment, transfer, USERS, ZERO } from "./test-support";

test("lag is head minus last indexed, never negative", () => {
  expect(lagOf(1_000n, 970n)).toBe(30n);
  expect(lagOf(1_000n, 1_000n)).toBe(0n);
  expect(lagOf(1_000n, 1_002n)).toBe(0n);
});

test("ok up to 30 blocks behind, degraded over 30 or unknown", () => {
  expect(DEGRADED_LAG_BLOCKS).toBe(30n);
  expect(healthOf(0n)).toBe("ok");
  expect(healthOf(30n)).toBe("ok");
  expect(healthOf(31n)).toBe("degraded");
  expect(healthOf(null)).toBe("degraded");
});

test("event rate is a five minute sliding window per minute", () => {
  const rate = new EventRate();
  expect(rate.perMinute(0)).toBe(0);
  rate.record(50, 0);
  rate.record(25, 60_000);
  expect(rate.perMinute(60_000)).toBe(15);
  expect(rate.perMinute(5 * 60_000 + 1)).toBe(5); // the first sample aged out
  expect(rate.perMinute(10 * 60_000)).toBe(0);
});

const suite = testDatabaseUrl() ? describe : describe.skip;
suite("indexer status row on a fake chain", () => {
  test("the lag gauge equals head minus the last indexed block, and the event rate is written", async () => {
    const db: TestDatabase = (await createTestDatabase("metrics"))!;
    try {
      await applyMigrations(db);
      const d = testDeployment();
      const chain = new FakeChain();
      chain.add([listGear(d, GEAR_1, MARKET_TSLA, TOKEN_1)]);
      chain.add([transfer(TOKEN_1, ZERO, USERS[0]!, 500n), accrued(d, GEAR_1, 9n * 10n ** 17n)]);
      const state = await newState(db.sql, chain);
      await drain(state);
      const [row] = await db.sql<{ meta: Record<string, string | number> }[]>`SELECT meta FROM service_status WHERE job = 'indexer'`;
      const [cursor] = await db.sql<{ block: string }[]>`SELECT block::text FROM cursors WHERE name = 'main'`;
      expect(BigInt(row!.meta.lastHeadBlock as string) - BigInt(cursor!.block)).toBe(BigInt(row!.meta.lag as string));
      expect(row!.meta.lag).toBe("0");
      expect(row!.meta.eventsPerMinute as number).toBeGreaterThan(0);
    } finally { await db.close(); }
  }, 60_000);
});
