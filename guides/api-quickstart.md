# API quickstart

Every command below is run on every build against a mock of the read API (`.github/scripts/doc-run.sh`), so each example matches the
shape the API returns. Set `API` to the base URL of the API you use. Prices and tolls are read only; nothing here sends a transaction.

```bash
export API=http://localhost:8080
```

## 1. Check the API is up

```bash
curl -s "$API/health"
# expect: "ok":true
```

## 2. See how fresh the data is

`indexer.lagBlocks` is how many blocks the indexer is behind the chain. `stale` is true when the data should not be trusted.

```bash
curl -s "$API/v1/status"
# expect: "stale":false
# expect: "lagBlocks"
```

## 3. Read the published toll formula

The toll is the cost of holding a gear. The API publishes the formula and its constants.

```bash
curl -s "$API/v1/tolls/formula"
# expect: "formula"
# expect: "constants"
```

## 4. Read the daily toll of each gear

`tollPerDayBps` is the daily toll in basis points of token value (100 bps is 1 percent). When `holdersReceive` is true the toll is paid to holders.

```bash
curl -s "$API/v1/tolls"
# expect: "symbol":"TSLA-SPORT"
# expect: "holdersReceive":false
```

Check one by hand: at 60 percent a year, a power 2 gear pays 1/2 x 2 x 1 x 0.6 x 0.6 / 365, about 0.099 percent per day, which is 9.86 bps.
