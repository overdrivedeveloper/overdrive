import { describe, expect, test } from "bun:test";
import { ToolError } from "./api-client";
import { loadMcpSettings } from "./config";
import { createSessionLimit } from "./guards";
import { rig } from "./test-support";
import { TOOLS } from "./tools";

const tool = (name: string): any => TOOLS.find((t) => t.name === name)!;
const limited = (limitUsdg: bigint, o: Parameters<typeof rig>[0] = {}) => {
  const r = rig(o);
  const sessionLimit = createSessionLimit(limitUsdg);
  return { ...r, sessionLimit, ctx: { ...r.ctx, sessionLimit } };
};

describe("TU A12 session limit", () => {
  test("a buy over the limit is refused with LIMIT_EXCEEDED, the limit and the amount, before any quote or send", async () => {
    const r = limited(3_000_000n);
    const refused = await tool("od_buy_gear").run(r.ctx, { gear: "TSLA-SPORT", usdg: "5000000" }).catch((e: any) => e);
    expect(refused).toBeInstanceOf(ToolError);
    expect(refused.code).toBe("LIMIT_EXCEEDED");
    expect(refused.detail).toMatchObject({ limit: "3000000", amount: "5000000", spent: "0", remaining: "3000000" });
    expect(r.sent.length).toBe(0);
    expect(r.calls.some((c) => c.startsWith("GET /v1/quote") || c.startsWith("POST"))).toBe(false);
  });
  test("sent spend counts toward the limit, so a second buy that no longer fits is refused", async () => {
    const r = limited(8_000_000n);
    const first = await tool("od_buy_gear").run(r.ctx, { gear: "TSLA-SPORT", usdg: "5000000" }) as any;
    expect(first.status).toBe("sent");
    expect(r.sessionLimit.spent()).toBe(5_000_000n);
    const second = await tool("od_buy_gear").run(r.ctx, { gear: "TSLA-SPORT", usdg: "5000000" }).catch((e: any) => e);
    expect(second.code).toBe("LIMIT_EXCEEDED");
    expect(second.detail).toMatchObject({ spent: "5000000", remaining: "3000000" });
    expect(r.sent.length).toBe(1);
    // an amount that fits still goes
    expect(((await tool("od_buy_gear").run(r.ctx, { gear: "TSLA-SPORT", usdg: "3000000" })) as any).status).toBe("sent");
  });
  test("prepared (unsent) orders do not use up the limit; sells are not limited", async () => {
    const r = limited(6_000_000n, { mode: "prepare" });
    await tool("od_buy_gear").run(r.ctx, { gear: "TSLA-SPORT", usdg: "5000000" });
    await tool("od_buy_gear").run(r.ctx, { gear: "TSLA-SPORT", usdg: "5000000" });
    expect(r.sessionLimit.spent()).toBe(0n);
    const s = limited(1n, { policy: { canSell: true } });
    expect(((await tool("od_sell_gear").run(s.ctx, { gear: "TSLA-SPORT", tokens: "1000000000000000000" }).catch((e: any) => e)).code ?? "ok")).not.toBe("LIMIT_EXCEEDED");
  });
  test("no limit set means no extra refusal; the setting parses and rejects junk", () => {
    expect(loadMcpSettings({}).sessionLimitUsdg).toBeUndefined();
    expect(loadMcpSettings({ MCP_SESSION_LIMIT_USDG: "25000000" }).sessionLimitUsdg).toBe(25_000_000n);
    expect(() => loadMcpSettings({ MCP_SESSION_LIMIT_USDG: "-5" })).toThrow();
    expect(() => createSessionLimit(-1n)).toThrow(RangeError);
  });
});

describe("TU A12 dry run", () => {
  test("dry_run on a buy shows the quote and builds, signs and sends nothing", async () => {
    const r = rig();
    const out = await tool("od_buy_gear").run(r.ctx, { gear: "TSLA-SPORT", usdg: "5000000", dry_run: true }) as any;
    expect(out.status).toBe("dry_run");
    expect(out.dryRun).toBe(true);
    expect(out.executable).toBe(true);
    expect(out.tx).toBeUndefined();
    expect(out.data.quote.amountOut).toBeDefined();
    expect(out.display.spendUsdg).toBe("5");
    expect(r.sent.length).toBe(0);
    expect(r.calls.some((c) => c.startsWith("POST"))).toBe(false);
    expect(r.router.trades.length).toBe(0);
  });
  test("dry_run on a sell, and a blocked quote is shown, not thrown", async () => {
    const r = rig({ api: { quote: { buyable: false, code: "CLOSED" } } });
    const out = await tool("od_sell_gear").run(r.ctx, { gear: "TSLA-SPORT", tokens: "1000000000000000000", dry_run: true }) as any;
    expect(out.status).toBe("dry_run");
    expect(out.executable).toBe(false);
    expect(out.blockedCode).toBe("CLOSED");
    expect(out.display.sellTokens).toBe("1");
    expect(r.calls.some((c) => c.startsWith("POST"))).toBe(false);
  });
  test("dry_run false or absent still trades; the limit also applies to a dry run", async () => {
    const r = limited(3_000_000n);
    expect((await tool("od_buy_gear").run(r.ctx, { gear: "TSLA-SPORT", usdg: "5000000", dry_run: true }).catch((e: any) => e)).code).toBe("LIMIT_EXCEEDED");
    const plain = rig();
    expect(((await tool("od_buy_gear").run(plain.ctx, { gear: "TSLA-SPORT", usdg: "5000000", dry_run: false })) as any).status).toBe("sent");
    expect(tool("od_buy_gear").input.safeParse({ gear: "TSLA-SPORT", usdg: "5", dry_run: "yes" }).success).toBe(false);
  });
});
