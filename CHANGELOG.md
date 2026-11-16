# Changelog

## Update 23: Gear maths explained with numbers

2026-12-19 (UTC) - [commit b5322090d6](https://github.com/overdrivedeveloper/overdrive/commit/b5322090d697c08b33c2e6bc4b5c44bf3f95e2b7)

Overdrive now has a guide that explains gear maths with worked numbers: guides/gear-maths.md in the public repo. One table shows how far a gear moves for a market move, and one shows the daily toll at different volatilities. Every number is checked on every build against the toll table script and the site calculator maths (.github/scripts/doc-numbers.test.sh). To check it, open the guide and redo any example by hand.

## Update 22: Site checks: links and page weight

2026-12-19 (UTC) - [commit 5edd424d87](https://github.com/overdrivedeveloper/overdrive/commit/5edd424d875a4b61fd46ab641eb715e187249f10)

Two site checks are added to the public repo. .github/scripts/check-links.sh finds broken internal links in the site source. .github/scripts/page-weight.sh fails if any built page is over 300 KB gzipped, counting its own scripts and stylesheets. The links check also runs as a test (web/tests/links.test.ts). To check it, run both scripts from the public repo.

## Update 21: Glossary and liquidation FAQ

2026-12-19 (UTC) - [commit 128e17e2b1](https://github.com/overdrivedeveloper/overdrive/commit/128e17e2b179ab9854b21096e6ef7b375bdbd15e)

Overdrive now has a glossary at https://get-overdrive.com/glossary and an FAQ at https://get-overdrive.com/faq. The glossary has short entries for gear, daily toll, the Governor, exit reserve, backers, power and spread. The FAQ answers four questions, including why holders are never liquidated and who can be. Each answer links to the glossary entry behind it. To check it, open both pages and follow the links between them.

## Update 20: Exit reserve gauge on the Governor page

2026-12-19 (UTC) - [commit 25190eae9e](https://github.com/overdrivedeveloper/overdrive/commit/25190eae9e9fb13f3ebf283e463a5219f254cd1b)

The Governor page at https://get-overdrive.com/governor now has a gauge for the exit reserve. It shows the reserve as a percent of its floor, for example 100% is the floor itself. If the reserve is below its floor, the gauge changes to a warning style and says sells may be queued until it recovers. If the figures are not available it says so. To check it, open the page and compare the percent with the ratio from /v1/governor/exit-reserve.

## Update 19: Gears page: toll history chart and honest limits

2026-12-19 (UTC) - [commit c83b2c56e6](https://github.com/overdrivedeveloper/overdrive/commit/c83b2c56e6d4752cf30ed0fc5486e533db9923e3)

The Overdrive gears page at https://get-overdrive.com/gears now has a chart of a gear's daily toll over the last 30 days, using the last point of each UTC day. It shows TSLA-SPORT by default, and another gear with ?gear= in the address. If there is no data yet, the page says so in plain words. The page also lists the honest limits, including that a gear can fall toward zero and that holders are never liquidated. To check it, open the page and read the chart and the limits.

## Update 15: MCP dry run and session-limit refusal

2026-12-19 (UTC) - [commit 3c14675b38](https://github.com/overdrivedeveloper/overdrive/commit/3c14675b38b08a46164a9d59f0239973a646b9fa)

The Overdrive MCP buy and sell tools (od_buy_gear and od_sell_gear) now accept dry_run. With dry_run set to true, nothing is built, signed or sent, and the result shows the quote and what would be ordered. The server operator can also set a session limit (MCP_SESSION_LIMIT_USDG). A buy that would go over it is refused with LIMIT_EXCEEDED, the limit and the amount, and only spend that was sent counts. The limit adds to the owner's on-chain policy and never replaces it. To check it, call od_buy_gear with dry_run true from an MCP client.

## Update 13: MCP tools: toll estimate and explain quote

2026-12-19 (UTC) - [commit d242536b5c](https://github.com/overdrivedeveloper/overdrive/commit/d242536b5c6ebe6cd345c3e00e749844deab310a)

The Overdrive MCP server now has two more read tools. od_toll_estimate works out the daily toll from a power and a yearly volatility, or from a gear name, using the same maths as the SDK helper. It is an estimate, not a quote. od_explain_quote gets a quote and describes it in plain words: the gear, the spread, the daily toll and whether it can run now. Nothing is sent. To check it, call od_toll_estimate with power 2 and sigma 0.6 and compare it with the offline SDK result.

## Fix: back out "test(contracts): move the out-of-band edge in the I5-1 fuzz test clear of the real band edge"

2026-12-19 (UTC) - [commit 3d75411206](https://github.com/overdrivedeveloper/overdrive/commit/3d75411206bd518ba2d6569c61eae73229ec11fe)

The runner publishes no change under contracts/ (GATE_CONTRACTS=0). The test fix waits on branch test/i5-1-band-edge for a contracts release.

## Update 12: MCP read tools

2026-12-19 (UTC) - [commit 2bac04bbe9](https://github.com/overdrivedeveloper/overdrive/commit/2bac04bbe9e7868bd2131a0781c2d2292560b51c)

The Overdrive MCP server now has three read tools: od_list_gears, od_market_status and od_gear_info. od_list_gears lists the gears with their daily toll and whether buys are open. od_market_status returns the same data as the markets status route. od_gear_info returns one gear with the toll formula and a plain line that a gear can fall toward zero. None of them sends anything. To check it, connect an MCP client and call each tool.

## Update 18: Market strip and closed-market note

2026-12-19 (UTC) - [commit 961f8d2009](https://github.com/overdrivedeveloper/overdrive/commit/961f8d20092e2d91a288af1e9054d274b9df3456)

The Overdrive info pages (status, calculators, gears, Governor, glossary, FAQ and updates) now show a strip of small chips, one per market name: Open, Closed or Paused. A name shows Open if any of its gears can be bought now. In the buy form, when a quote is refused because the market is closed, the form now says when the market reopens (UTC) in place of a bare error. If buying is paused it says so. To check it, open https://get-overdrive.com/status on a weekend and read the chips, then ask for a quote on a US stock gear.

## Update 17: Toll and move calculators

2026-12-19 (UTC) - [commit f7f7994d8c](https://github.com/overdrivedeveloper/overdrive/commit/f7f7994d8cfb5f8527e7c282bbce5954cfc72f09)

Overdrive now has two calculators at https://get-overdrive.com/calc. One works out the daily toll for a gear from the market's yearly volatility. The other shows how a gear moves when the market moves, before toll and trading costs. Cruise and Sport are the two live gears, so they are the two you can pick. For Sport at 60 percent volatility the toll shows 0.099 percent per day. For Sport, a 10 percent market rise shows about +21 percent, and for Cruise about +15.4 percent. Both can be checked with a hand calculator.

## Update 16: Status page

2026-12-19 (UTC) - [commit 32df2273b5](https://github.com/overdrivedeveloper/overdrive/commit/32df2273b5f8e7d1b1d3984c3afd128a19ad0494)

Overdrive now has a status page at https://get-overdrive.com/status. It reads /v1/health and shows Healthy or Degraded in plain words, with the indexer lag in blocks. If the health answer cannot be read it says the status is unknown. To check it, open the page and compare it with https://api.get-overdrive.com/v1/health.

## Update 14: Runbook for each alert

2026-12-19 (UTC) - [commit 6b3ef55202](https://github.com/overdrivedeveloper/overdrive/commit/6b3ef55202c5367cda121bef722e77f5791f28f7)

Overdrive now has an alert runbook, guides/runbooks/alerts.md in the public repo, with a step list for each of the 30 alerts in guides/alert-glossary.md. The steps read from the API and the chain and none of them sends funds. A script, .github/scripts/check-alerts.sh, fails if an alert has no matching heading. To check it, compare the runbook headings with the alerts in the glossary.

## Update 11: SDK typed errors and polite retry

2026-12-19 (UTC) - [commit 541e22463d](https://github.com/overdrivedeveloper/overdrive/commit/541e22463df259b8c7c61cf121e1eec6dc4cb9db)

SDK errors on Overdrive now say what went wrong. Each API error code (such as RATE_LIMITED, CLOSED or STALE) maps to its own error class, and unknown codes map to the base OverdriveApiError. The SDK already waited and retried on 429. It now also retries 5xx answers (501 is not retried), 2 retries by default, with a retryBaseMs option for the pause. In the tests, a server that fails twice and then answers is handled on the third call. To check it, read the tests in the release.

## Update 10: Scripts: daily toll table and chain facts check

2026-12-19 (UTC) - [commit 7ad711d0d1](https://github.com/overdrivedeveloper/overdrive/commit/7ad711d0d16539bb8889c461f6b2d34f2da5c7ec)

Two scripts are added to the public repo. .github/scripts/toll-table.sh prints the daily toll of Cruise and Sport at the volatilities you give (30, 45, 60 and 80 percent by default). .github/scripts/check-facts.sh checks that every external address in the deployment files is listed in guides/chain-facts.md. At 60 percent the table prints 0.099 percent per day for Sport and 0.037 for Cruise. To check it, clone the public repo and run both scripts.

## Update 9: SDK offline math helpers

2026-12-19 (UTC) - [commit 9d8e248e4b](https://github.com/overdrivedeveloper/overdrive/commit/9d8e248e4be33453f4934bd989a3c605d1be04d0)

The Overdrive SDK can now work out the daily toll and a price move with no network call. dailyToll with power 2 and volatility 0.6 gives 0.00099 a day, about 0.099 percent. Before toll and costs, valueMove for a 10 percent rise gives +21 percent on Sport and about +15.4 percent on Cruise. The helpers throw on a fall of 100 percent or more. To check it, run the helpers offline and use a calculator.

## Update 8: Tested API quickstart

2026-12-19 (UTC) - [commit eaf0db66ba](https://github.com/overdrivedeveloper/overdrive/commit/eaf0db66baf5e4e0b2cceb2e9233820f4c0bcf25)

Overdrive now has an API quickstart, guides/api-quickstart.md in the public repo. It has four steps: check the API is up, see how fresh the data is, read the toll formula, and read the daily toll of each gear. Every curl example is run on every build against a mock API (.github/scripts/doc-run.sh), so the examples match the shape the API returns. To check it, open the guide and run any example against the API.

## Update 7: SDK read helpers

2026-12-19 (UTC) - [commit 07137e94ed](https://github.com/overdrivedeveloper/overdrive/commit/07137e94ed3f8c1709541f171350de3eb2bf2506)

The Overdrive SDK can now read toll history, market status, the exit reserve and the Governor's exposure. The helpers are readTollHistory, readLatestToll, readMarkets, readMarket, readOpenMarkets, readExitReserve, isReserveAboveFloor, readExposure and readExposureFor, and each returns typed rows. To check it, build the SDK from the public repo, call a helper against the public API and compare it with the matching route.

## Update 6: Cache headers and a clear 429

2026-12-19 (UTC) - [commit becc265334](https://github.com/overdrivedeveloper/overdrive/commit/becc2653343d28ab40807caef3d8b7a01580f8b7)

Overdrive API reads now name their cache time. Prices and state routes are cached for 5 seconds and static lists for 60 seconds, and a test checks that every public read route has a cache time (the live quote is never cached). If a client sends more than 300 requests in a minute (the default limit), it gets a 429 with a Retry-After header, and the error body now says how many seconds to wait in retryAfterSeconds. To check it, call a price route with curl -i and read the cache-control header.

## Update 5: Governor read routes: exit reserve and exposure

2026-12-19 (UTC) - [commit d2064f3ce3](https://github.com/overdrivedeveloper/overdrive/commit/d2064f3ce3da8eb8335d8af15461843ef11aa926)

Overdrive now has two read routes for the Governor. /v1/governor/exit-reserve shows the reserve, its floor and their ratio to 4 decimal places. A ratio under 1 means the reserve is below its floor and new buys wait. /v1/governor/exposure shows the Governor's exposure by name: delta, gamma, hedge delta and the part left unhedged, in raw USDG. To check it, call both routes and compare the ratio with reserveUsdg divided by floorUsdg.

## Update 4: Toll and value history routes

2026-12-19 (UTC) - [commit f95841d44f](https://github.com/overdrivedeveloper/overdrive/commit/f95841d44f4c3b30c578170e7280423c1d8387c3)

Overdrive now has two history routes for each gear. /v1/gears/{id}/toll-history returns the daily toll, one row per UTC day, oldest first. /v1/gears/{id}/value-history returns the value per token for each hour that had a trade, oldest first. An unknown gear returns 404. The limit option is cut to 720 rows at most, never refused. To check it, call each route for a listed gear and for a made-up name.

## Fix: let released updates show as LIVE on the roadmap instead of expecting none

2026-12-19 (UTC) - [commit f246201d89](https://github.com/overdrivedeveloper/overdrive/commit/f246201d89a2c59f42e594d94a06849d5ddf2c8a)

let released updates show as LIVE on the roadmap instead of expecting none

## Fix: add a Docs link to the nav, the mobile menu and the footer

2026-12-18 (UTC) - [commit 6cc1553e0e](https://github.com/overdrivedeveloper/overdrive/commit/6cc1553e0e9c3a9c96c0b4993980abb5cf48767d)

add a Docs link to the nav, the mobile menu and the footer

## Update 3: Clear closed and stale price errors

2026-12-18 (UTC) - [commit e57038cef5](https://github.com/overdrivedeveloper/overdrive/commit/e57038cef5c5acc5b3cb60dcc85743bcc37781d5)

Quote refusals on Overdrive now say why. When a buy is refused because a market is closed, the /v1/quote answer includes refusalDetail with kind MARKET_CLOSED and nextOpenUtc, the next open in UTC. When a price feed is stale, it includes kind STALE_FEED with the feed name and its age in seconds. The message field says the same in words. To check it, ask https://api.get-overdrive.com/v1/quote for a buy on a US stock gear on a Saturday and read refusalDetail.

## Update 2: Markets status route

2026-12-18 (UTC) - [commit bb63964bd6](https://github.com/overdrivedeveloper/overdrive/commit/bb63964bd60dbba562e9127d37c23c42a5e562ff)

Overdrive now has one route that shows which markets are open: /v1/markets/status. Each name comes back as open, closed or paused, with its session, the next open and the next close in UTC, and the pause reason if there is one. US stocks follow the 24/5 session calendar and crypto markets are always open. To check it, call https://api.get-overdrive.com/v1/markets/status and read the state of each name. On a Saturday, US stocks should show closed.

## Fix: list the 10 live gears and the $OVRD address in the record and README

2026-12-18 (UTC) - [commit 0b2f8f3095](https://github.com/overdrivedeveloper/overdrive/commit/0b2f8f3095358d904e667b1abf0f5e08d513c1bf)

Sync app/deployments/mainnet.json from chain 4663 with record-sync (10 gears, 5 markets, checksummed $OVRD address), regenerate the README Deployment section, the SDK address table and the MCP pin, state that the gears were listed and seeded on 2026-12-18, and allow the exact public gear ids, pool ids, token addresses and listing tx in the guards. The exit page CLI test now checks the mainnet refusal of --allow-incomplete, since the mainnet record is complete.

## Update 1: Health route with indexer lag

2026-12-18 (UTC) - [commit aa22b66357](https://github.com/overdrivedeveloper/overdrive/commit/aa22b66357d71e99803e85eb42ed42150e153b71)

Overdrive now has a health route at /v1/health. It returns status ok, or degraded when the indexer is more than 30 blocks behind the chain, has not reported yet, or its data is stale. It also returns lagBlocks, eventsPerMinute (over the last five minutes) and the last indexed block. To check it, call https://api.get-overdrive.com/v1/health and read the status and lagBlocks fields. The tests that cover it are in the release commit.

## Unreleased

Nothing is released or deployed yet. What exists in the repository:

- Contracts: gear token, factory and registry; minter with a single pricing path; Governor house book with risk loops and insurance; backer vaults with sealed liquidation batches; Uniswap v4 hook and miner; oracle guard, volatility oracle, market hours and TWAP readers; fees, buy-burn and stake; agent router and paymaster; maths libraries. Non-upgradeable cores, admin through a 48 hour timelock.
- Services: API, indexer, crank, hedger, liquidator, MCP server and migrations, with all configuration in `app/src/config.ts`.
- `sdk/` TypeScript client generated from the API spec.
- `sdk/mcp/` agent MCP package and guide.
- `app/python/vol-engine/` volatility engine and `app/python/risk-sim/` stress simulation.
- `.github/scripts/ci-local.sh` local CI, pre-commit public guard and commit-msg guard.

Fix round 12 (independent check 9):

- I9-3: the API quotes a sell above the hook seed from the minter (`source: "minter"`) and the sell intent builds `IODMinter.sell` with the quoted minimum, instead of refusing as UPSTREAM. SECURITY.md records I9-1 and I9-2 as accepted, corrects the keeper power row and the worst cold gas figure (224,690).

Fix round 11 (audit rescore 8 and independent check 8):

- The holiday list is on chain from the deploy: `script/config/*.json` list the NYSE full and early closes of 2026 to 2028, `SystemDeployer` writes them with `setHolidays`, the config loader refuses an empty or ended list and `SystemChecks` compares the chain with the config (tag `HOLIDAYS`) (R8-1).
- `ODCalendar.closeMinuteOf` is a binary search, so the calendar walk no longer grows with the list: at most 176,941 gas cold with 0 to 64 listed holidays, under two thirds of the guard's 300,000 gas read (R8-2).
- `ODMarketHours.closedBetween` measures a close over its whole length: a feed round printed before or inside an out-of-session stretch of 24 hours or more is not live after it, at any age. The guard asks the calendar for every in-session round of a stock market (the under 24 hours shortcut is gone) (I8-1). Signature unchanged, meaning changed: see the NatSpec.
- `ODMinter.fillQueued`: anyone but the ticket's owner may fill only while buys are open on the reading (reference inside the band, no pause). The owner may fill on any live reading with a reference (I8-2).
- API: a queued sell's suggested minimum comes from the last good value less 5% when the minter quotes no amount, never 0; `POST /v1/intent/sell` refuses to build a queued sell with no minimum (409 `QUEUE_MIN_UNKNOWN`) unless `minOut` is sent; `queue.minUsdgOutSuggested` may be null. `API_QUOTE_MAX_RPC_PER_REQUEST` default is 3 (one more read for that case). The exit page fills the same minimum.
- `.github/scripts/coverage.sh` leaves out the gas ceiling tests that fail only under instrumentation and runs green again.
- SECURITY.md: R8-1, R8-2, I8-1 and I8-2 entries; I7-2 residuals updated.

Fix round 10 (independent check 7):

- A sell on a reading that is not live (market closed, calendar unknown, halted) is paid only when every leg's reference is a Pyth print inside `refMaxAge`. With a v3 TWAP as the only reference it is refused `UseQueue` (direct and hook paths, `quote` returns `queued`), and the exit is the sell queue, filled at the first live round (I7-1). In session nothing changes.
- A feed round printed before a calendar close of 24 hours or more is not a live price at the reopen: the market reads HALTED until the feed prints again. New view `ODMarketHours.closedBetween`, new constant `ODOracleGuard.LONG_CLOSE` (I7-2). `IODMarketHours` ABI regenerated.
- `contracts/AUDIT-SCOPE.md` lists every file in scope, generated and checked in CI by `script/ci/audit-scope.py`.
- SECURITY.md: scope section refreshed, I7-1 and I7-2 entries, the weekend exit stated under accepted risks, the liquidation bonus wording of the sale credit residual made exact (R7-3).

Fix round 9 (independent check 6):

- Direct sales no longer take USDG out of the Governor (I6-1, I4-1b). `onBackerMint` books the proceeds of a sale to the Governor as sale credit: collateral of the vault that the Governor holds, locked behind the sold debt and paid to the backer contract from free cash only as that debt is repaid or liquidated. New: `ODGovernor.saleCredit`, `settleSaleCredit` (backer only), events `SaleCreditBooked` and `SaleCreditSettled`; `ODBacker.vaultHeld`, `totalHeld`. `ODBacker.withdraw` pays out only collateral that is not held. NAV subtracts the credit.
- The fix round 8 rule "a sell that leaves net below zero is paid from free cash only" is removed: a holder sell is paid from free cash, the exit reserve, then insurance at any net.
- System invariants S19 to S21 (reserve and insurance pay holders only, holder exit liveness against direct sales, proceeds stay in the Governor), with an attacker actor in the handler.
- `pyth-push`: the reference health check and its critical alert run on every pass, also with no Hermes key or a refused key; three failed Hermes passes in a row are critical (I6-3).
- SECURITY.md: the I4-4, I4-1b, I6-1, I6-2 and I6-4 entries state what is closed, what is accepted and what is left.

Fix round 8 (audit rescore 5 and independent check 5):

- Liquidation fails closed on a disagreeing reference: `sealBatch` reverts and `executeBatch` voids while `ODOracleGuard.liquidationBlock` reports `NOT_LIVE`, `CONTINUITY`, `SPLIT_PENDING`, `REF_UNAVAILABLE` or `REF_BAND` (I5-1). The 15 minute round rule at seal is removed (I5-3).
- `repayWithUsdg` and `withdraw` with debt need a reference or a round at most 15 minutes old; `setMarket` caps the in-session age at 3 days; ETH and SPY `maxAgeInSession` lowered to 259,200 in the configs (I4-3).
- Keeper moves to the exit reserve are held to `Params.maxReserveMoveBps` per 24 hours; new `moveFromExitReserve` (timelock); pushed session windows at most 5 days apart (I4-5).
- One vault owner holds at most `Params.maxLockOwnerBps` of the backer lock ceiling; new view `backerLockOf` (L-12). `onBackerMint`, `onBackerRepay` and `absorbLiquidation` take the vault owner.
- The post-deploy check fails when a market has no reference source (no v3 pool and no Pyth id).
- Push gate: the required jobs now include `contracts` and `slither`; a stamp from an `--only` run does not open the gate; only the stamp's job list is read. npm in the publish workflow is pinned to an exact version and the hygiene check enforces it (I5-4).
- `test/fork/OracleFork.t.sol` is deterministic on any day: a feed past its in-session age limit must read HALTED, one inside it must read live.
