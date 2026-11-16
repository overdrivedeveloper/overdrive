import { afterAll, expect, test } from "bun:test";
import { harness, idOf } from "../test-support";
import { ratioText } from "./governor-reads";

const NOW = new Date("2026-11-15T12:00:00Z");
const h = await harness("governorreads", { now: NOW });
afterAll(async () => { await h?.close(); });

test("ratio text is reserve over floor, 4 places, rounded down", () => {
  expect(ratioText(400_000_000n, 100_000_000n)).toBe("4.0000");
  expect(ratioText(150_000_000n, 100_000_000n)).toBe("1.5000");
  expect(ratioText(99_999_999n, 100_000_000n)).toBe("0.9999");
  expect(ratioText(1n, 0n)).toBeNull();
});

test("exit reserve: the ratio equals the seeded reserve over the seeded floor, and the latest row wins", async () => {
  if (!h) return;
  await h.seedIndexer();
  const empty = (await (await h.app.request("/v1/governor/exit-reserve")).json()) as any;
  expect([empty.ratio, empty.aboveFloor, empty.readAt]).toEqual([null, false, null]);
  const row = (block: number, balance: number, floor: number, ts: string) => h.raw`INSERT INTO exit_reserve_log (ts, block, tx_hash, log_index, balance, floor, ring_fenced) VALUES (${ts}, ${block}, ${idOf(`r${block}`)}, 0, ${balance}, ${floor}, true)`;
  await row(10, 50_000_000, 100_000_000, "2026-11-15T10:00:00Z");
  await row(11, 250_000_000, 100_000_000, "2026-11-15T11:00:00Z");
  const body = (await (await h.app.request("/v1/governor/exit-reserve")).json()) as any;
  expect(body).toMatchObject({ reserveUsdg: "250000000", floorUsdg: "100000000", ratio: "2.5000", aboveFloor: true, ringFenced: true, readAtBlock: "11", readAt: "2026-11-15T11:00:00.000Z" });
  await row(12, 80_000_000, 100_000_000, "2026-11-15T11:30:00Z");
  const below = (await (await h.app.request("/v1/governor/exit-reserve")).json()) as any;
  expect([below.ratio, below.aboveFloor]).toEqual(["0.8000", false]);
});

test("exposure: delta and gamma match the newest ledger row per name, residual is delta minus hedge", async () => {
  if (!h) return;
  const led = (ts: string, name: string, delta: number, gamma: number, hedge: number, block: number) => h.raw`INSERT INTO governor_ledger (ts, underlying, delta, gamma, hedge_delta, equity, exit_reserve, block) VALUES (${ts}, ${name}, ${delta}, ${gamma}, ${hedge}, 9, 1, ${block})`;
  await led("2026-11-15T09:00:00Z", "TSLA", 1_000_000, 400_000, 1_000_000, 5);
  await led("2026-11-15T11:00:00Z", "TSLA", 2_000_000, 500_000, 1_500_000, 8); // newest TSLA
  await led("2026-11-15T10:00:00Z", "NVDA", -300_000, 90_000, -300_000, 7);
  const body = (await (await h.app.request("/v1/governor/exposure")).json()) as any;
  const by = Object.fromEntries(body.names.map((n: any) => [n.underlying, n]));
  expect(Object.keys(by).sort()).toEqual(["NVDA", "TSLA"]);
  expect(by.TSLA).toMatchObject({ delta: "2000000", gamma: "500000", hedgeDelta: "1500000", residual: "500000", ledgerBlock: "8", ledgerAt: "2026-11-15T11:00:00.000Z" });
  expect(by.NVDA).toMatchObject({ delta: "-300000", gamma: "90000", residual: "0" });
  const res = await h.app.request("/v1/governor/exposure");
  expect(res.headers.get("cache-control")).toBe("public, max-age=5");
});
