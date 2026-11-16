# Alert runbook

A step list for each alert in `guides/alert-glossary.md`. Every alert there has a heading here, and `.github/scripts/check-alerts.sh` fails if one is missing.
Holders are never liquidated: only backer alerts mention liquidation. Steps read from the API and the chain; none of them sends funds.
The guardian can pause and reduce risk at once. Only the 48 hour timelock unpauses or raises caps.

## REF_UNAVAILABLE <name>

Steps:
1. Check `GET /v1/status`: `oracle.markets` shows the source and the reason for that name.
2. Confirm buys on that name are off and sells still work at the lower price.
3. If the pool average is the problem, check the pool has recent trades. Only the timelock changes the configuration.
4. When a fresh second price returns, the alert clears by itself. Post the all-clear in the group.

## stale feed <name> (<age>)

Steps:
1. Read the feed's last update time with `cast call <proxy> 'latestRoundData()(uint80,int256,uint256,uint256,uint80)'`.
2. If the market is closed or quiet, nothing is wrong: feeds update on a price move or a heartbeat.
3. If the market is open and the feed is old for longer than its heartbeat, tell the group that buys on that name stay off.
4. Sells keep working at the lower of the last price and the pool price.

## market closed <name>

Steps:
1. Compare the time with the market calendar. A night, a weekend or a holiday is expected.
2. If it is a trading hour, check `GET /v1/status` for a pause or a stale feed on that name.
3. No action when expected. Buys are off by design and sells use the lower price or the queue.

## feed paused by issuer <name>

Steps:
1. Confirm the flag: `cast call <stock token> 'oraclePaused()(bool)'`.
2. Tell the group the name behaves like a stale feed: buys off, sells at the lower price.
3. Watch the issuer. There is nothing to fix on our side; the alert clears when the flag turns off.

## split or multiplier change <name>

Steps:
1. Read the token's `uiMultiplier()` before and after.
2. Check the replay test passes and the posted value did not jump.
3. If the value jumped, pause buys on that name through the guardian and open a note for the timelock.

## price deviation <name>

Steps:
1. Read both prices: the feed and the second source.
2. Buys on that name stay paused until the two agree within the band.
3. If they stay apart for hours, find out which one is wrong before anything is resumed.

## hedger out of band <name>

Steps:
1. Read the Governor exposure for that name: `GET /v1/governor`.
2. Check the hedge order log and that the venue is reachable.
3. If the exposure grows, tell the group and consider lowering the cap through the timelock.

## hedger venue down <venue>

Steps:
1. Open the venue's status page and try a read call.
2. If the venue is down for over 30 minutes, tell the operator.
3. Do not move funds by hand. The hedger resumes by itself when the venue answers.

## hedge order rejected

Steps:
1. Read the venue's reason in the order log.
2. Fix the cause (size, margin, market closed). The hedger retries on its next pass.
3. If the same order is rejected three times, treat it as `hedger out of band`.

## cap used > 80% <name>

Steps:
1. Read the cap and open value for that market.
2. Tell the group buys may be refused soon on that name.
3. Caps rise only through the timelock. The operator decides whether to queue a change.

## exit reserve low

Steps:
1. Read the reserve: `GET /v1/exit` and the Governor page.
2. Tell the operator and the developer at once. The reserve is within 20 percent of its floor.
3. The guardian can pause buys to stop the reserve falling. Sells still work above the floor.

## exit reserve at floor

Steps:
1. Confirm with `GET /v1/exit` that sells above the floor now queue.
2. Tell the group plainly that some sells wait.
3. The operator and the guardian decide on pausing buys. The queue fills as the reserve recovers.

## Governor equity down > 5% (24h)

Steps:
1. Read the Governor snapshot and find which name lost value.
2. Compare with the stress report. The operator reviews; the risk limits use 10 percent in 30 days.
3. No user action is needed. Record what was found.

## stress report breach

Steps:
1. Open the nightly stress report and find the scenario above 15 percent of equity.
2. Tell the operator which names drive it.
3. The operator lowers caps through the timelock.

## vol post rejected <name>

Steps:
1. Read the rejection reason: step too large, too fast, or out of bounds.
2. The old value stays in force, so the toll does not change.
3. The developer checks the engine input and lets the value move in steps.

## vol post stale <name>

Steps:
1. Check when the last value was posted: `GET /v1/tolls` shows `sigmaAgeSec`.
2. Check the engine is running and its prices are fresh.
3. Restart the engine if it stopped. The toll stays on the last value meanwhile.

## crank late

Steps:
1. Check when the normalisation factor was last updated.
2. Check the crank job and its gas wallet.
3. Value is still computed from the last factor, so no user is hurt. The next successful run clears it.

## crank failed (3 tries)

Steps:
1. Read the crank error in the log.
2. Fix the cause (gas, RPC, a revert) and run it again.
3. If it lasts hours, tell the group and the operator.

## backer liquidation batch sent

Steps:
1. Read the batch result in the activity list.
2. Nothing to do. Only backer vaults below maintenance are closed; holders are never liquidated.

## backer liquidation failed

Steps:
1. Read the revert reason in the liquidator log.
2. The liquidator retries. If the same batch fails twice, the developer checks the vaults and the gas wallet.
3. Tell the backers affected if it repeats.

## backer health low (N vaults)

Steps:
1. Read the vault list and find what moved: a price drop or a weekend gap.
2. Watch only. No action is needed unless the count keeps rising.
3. Tell backers the collateral ratio is close to maintenance.

## bad debt > 0

Steps:
1. Read the shortfall from the Governor snapshot.
2. The insurance fund pays first. Check its balance.
3. Tell the operator and the developer at once. If the fund runs out, the guardian decides on a pause.

## liquidator out of gas

Steps:
1. Read the liquidator wallet balance.
2. The operator tops it up with a small amount from the operations wallet.
3. Backers are at risk until it runs again.

## indexer behind (N blocks)

Steps:
1. Read `indexer.lagBlocks` in `GET /v1/status`.
2. Check the indexer log and the RPC. Site data is late; trading is not.
3. If it is over 30 blocks and rising, restart the indexer.

## reorg handled (depth N)

Steps:
1. Read the depth. Shallow reorgs are normal.
2. No action. The indexer rolled back and replayed.
3. If the depth is unusually large, tell the developer.

## RPC fallback in use

Steps:
1. Check which RPC is serving and why the main one failed.
2. If it lasts over an hour, the developer replaces or fixes the main RPC.
3. No user is affected.

## API 5xx > 1%

Steps:
1. Read the error codes and routes in the API log.
2. Check the database and the RPC the failing route uses.
3. Roll back the last API release if it began right after one.

## gas wallet low <name>

Steps:
1. Read the wallet balance and the service it feeds.
2. The operator tops it up with a small amount.
3. Do it before the service stops; a stopped crank or liquidator is a bigger alert.

## contract paused by guardian

Steps:
1. Read the pause list in `GET /v1/status` (`pauses`): scope, reason, who paused.
2. Explain in the group what is paused and why.
3. Only the timelock unpauses. Queue the unpause once the cause is fixed.

## timelock action queued

Steps:
1. Read the queued action and its 48 hour delay.
2. Check it is one the team expects, and what it changes.
3. If it is not expected, the guardian can act within the delay. Tell the group either way.
