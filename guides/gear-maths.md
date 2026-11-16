# Gear maths, with numbers

A gear is a fully paid token whose value follows a market price raised to a power `p`. Cruise has `p = 1.5` and Sport has `p = 2`.
Race, Eco and Reverse: Coming soon. Holders are never liquidated. The cost of holding is a daily toll, taken by adjusting the token value.
Every number in the two tables below is checked against the code on every build (`.github/scripts/doc-numbers.test.sh`). Redo any of them by hand.

## How far a gear moves

If the market moves by `m` (0.10 is 10 percent), the gear moves by `(1 + m)^p - 1`, before the daily toll and trading costs.

| Gear | Power | Market move (percent) | Gear move (percent) |
|---|---|---|---|
| Sport | 2 | 10 | 21.0 |
| Sport | 2 | -10 | -19.0 |
| Sport | 2 | 50 | 125.0 |
| Sport | 2 | -50 | -75.0 |
| Cruise | 1.5 | 10 | 15.4 |
| Cruise | 1.5 | -10 | -14.6 |

By hand: Sport at +10 is 1.1 x 1.1 - 1 = 0.21, which is +21 percent. Sport at -10 is 0.9 x 0.9 - 1 = -0.19, which is -19 percent.
Losses are larger than the market's, so a gear can fall toward zero if its market falls far enough. It never goes below zero.

## What it costs to hold

The daily toll as a share of token value is `1/2 x p x (p - 1) x sigma^2 / 365`, where `sigma` is the market's yearly volatility
(0.6 is 60 percent). Usage adds a small extra term that is not in these figures.

| Gear | Power | Volatility (percent a year) | Daily toll (percent) |
|---|---|---|---|
| Sport | 2 | 60 | 0.099 |
| Sport | 2 | 30 | 0.025 |
| Sport | 2 | 80 | 0.175 |
| Cruise | 1.5 | 60 | 0.037 |
| Cruise | 1.5 | 30 | 0.009 |

By hand: Sport at 60 percent is 1/2 x 2 x 1 x 0.36 / 365 = 0.000986, which is 0.099 percent a day.
A quieter market costs less, because the toll grows with the square of the volatility: half the volatility is a quarter of the toll.
