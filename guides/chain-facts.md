# Chain facts for the external contracts Overdrive uses

Checked on Robinhood Chain (4663) with `cast codesize` and calls against the public RPC on 2026-11-13. Run `.github/scripts/check-facts.sh` to compare
these addresses with the deployment files in `app/deployments/`.

| Item | Address |
|---|---|
| USDG | 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168 |
| $OVRD token | 0x0f49c62d6b594323f7e61a8578c48d41b5e889e2 |
| Uniswap v4 PoolManager | 0x8366a39cc670b4001a1121b8f6a443a643e40951 |
| Uniswap v4 StateView | 0xf3334192d15450cdd385c8b70e03f9a6bd9e673b |
| Uniswap v4 V4Quoter | 0x8dc178efb8111bb0973dd9d722ebeff267c98f94 |
| Pyth Core | 0x8250f4aF4B972684F7b336503E2D6dFeDeB1487a |
| Permit2 | 0x000000000022D473030F116dDEE9F6B43aC78BA3 |
| EntryPoint v0.7 | 0x0000000071727De22E5E9d8BAf0edAc6f37da032 |
| Uniswap v3 Factory | 0x1f7d7550B1b028f7571E69A784071F0205FD2EfA |
