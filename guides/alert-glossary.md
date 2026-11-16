# Alert glossary

Every alert the operations bot can send, in plain words. The runbook (`guides/runbooks/alerts.md`) has a heading and a step list for each one,
and `.github/scripts/check-alerts.sh` fails if one is missing. Holders are never liquidated; only backer alerts mention liquidation.


## Price feeds and markets

| Alert | Means | Users affected? | Who acts |
|---|---|---|---|
| `REF_UNAVAILABLE <name>` | No usable second price (Pyth is stale on 4663, the pool average is not fresh either) so buys on that name pause | Yes: buys on that name are off; sells still work at the lower price | The developer checks the feed and pool; guardian can hold the pause; timelock resumes if config is needed |
| `stale feed <name> (<age>)` | The Chainlink price for that name is older than its limit | Yes: buys off for that name; sells at the lower of last and pool price | The developer checks if it is only a quiet market or a real feed fault |
| `market closed <name>` | US market is shut (night, weekend, holiday) so the stock price is not moving | Buys off by design; sells at the lower price or queued | Nobody; expected. Check only if it is a trading hour |
| `feed paused by issuer <name>` | The feed's own `oraclePaused()` flag is on | Yes: same as stale feed | The developer watches the issuer; nothing to fix on our side |
| `split or multiplier change <name>` | The feed multiplier changed (split or corporate action) | No, if the replay check passes | The developer confirms the value did not jump |
| `price deviation <name>` | Chainlink and the second source differ by more than the band | Yes: buys on that name pause until they agree | The developer checks both sources |

## Governor and hedger

| Alert | Means | Users affected? | Who acts |
|---|---|---|---|
| `hedger out of band <name>` | The Governor's net exposure on that name drifted outside its limit and the hedge has not closed it yet | No, unless it grows | The developer checks the venue and the order log |
| `hedger venue down <venue>` | The hedge venue did not answer | No now; risk grows if long | The developer; owner told if over 30 min |
| `hedge order rejected` | The venue refused an order | No | The developer reads the reason |
| `cap used > 80% <name>` | Open value on that market is near its cap | Buys may be refused soon | The operator decides; caps rise only through the timelock |
| `exit reserve low` | The exit reserve is within 20% of its floor | Not yet; sells still work above the floor | The operator and the developer at once; guardian can pause buys |
| `exit reserve at floor` | Sells above the floor now queue | Yes: some sells wait | The operator and guardian at once |
| `Governor equity down > 5% (24h)` | The Governor lost value in a day | No | The operator reviews |
| `stress report breach` | The nightly risk-sim shows a loss above 15% of equity in a scenario | No | The operator lowers caps through the timelock |

## Daily toll and volatility

| Alert | Means | Users affected? | Who acts |
|---|---|---|---|
| `vol post rejected <name>` | The new sigma went over its step or rate limit, so the old value stays | No: the old toll stays in force | The developer checks the engine input |
| `vol post stale <name>` | No new sigma for longer than allowed | No, toll stays on the last value | The developer restarts the engine |
| `crank late` | The normalisation factor update missed its slot | No: value is still computed from the last factor | The developer checks the crank job |
| `crank failed (3 tries)` | The crank gave up for now | No, unless it lasts hours | The developer |

## Backers and liquidations

| Alert | Means | Users affected? | Who acts |
|---|---|---|---|
| `backer liquidation batch sent` | A sealed batch closed backer vaults below maintenance | Backers affected; holders never | Nobody |
| `backer liquidation failed` | The batch reverted | Backers at risk if it repeats | The developer; liquidator retries |
| `backer health low (N vaults)` | Many vaults are near maintenance (drop or weekend uplift) | Backers only | Nobody; watch |
| `bad debt > 0` | A liquidation left a shortfall; the insurance fund pays first | No, unless the fund runs out | The operator and the developer at once |
| `liquidator out of gas` | The liquidator wallet is low | Backers at risk | The operator tops up (small, from the ops wallet) |

## Indexer, API, chain

| Alert | Means | Users affected? | Who acts |
|---|---|---|---|
| `indexer behind (N blocks)` | The indexer lags the chain | Site data is late; trading is not | The developer |
| `reorg handled (depth N)` | The indexer rolled back after a chain reorg | No | Nobody |
| `RPC fallback in use` | The main RPC failed; the backup is serving | No | The developer if over 1 h |
| `API 5xx > 1%` | The API is failing some calls | Yes: site or SDK errors | The developer |
| `gas wallet low <name>` | A service wallet is running low on gas | Not yet | The operator tops up |
| `contract paused by guardian` | Guardian paused something (buys on one market, minting) | Yes, as announced | The operator explains in the group; only the timelock unpauses |
| `timelock action queued` | A parameter change is waiting its 48h | No | The operator checks it is expected |
