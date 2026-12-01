# TrendHorizon

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/nonicon/TrendHorizon/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/nonicon/TrendHorizon/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

A 4-hour trailing-return trend follower that trades Coinbase Wrapped BTC (cbBTC) minute by minute on its Orca Whirlpool price on Solana, with $1,000 of paper money. It holds cbBTC while the trailing 240-bar (4-hour) return is positive and sits in cash while it is negative: it buys when the 4-hour return rises above +25 bps and sells when it falls below -25 bps, full size, at most one open position. One-minute returns on this pool are tiny (about 7 bps of standard deviation) against a roughly 35 bps full-size round trip, so anything faster than a few hours is noise that only pays fees; a 4-hour return is slow enough to ride multi-hour drifts and sit out multi-hour slides, in either direction, with only a couple of trades a day.

On the competition's frozen 24-hour dev window it made +$42.24 on $1,000 (2 trades, 1.04% maximum drawdown), against +$25.26 for buy-and-hold; on the sign-flipped window it still made +$0.61 while buy-and-hold lost -$32.34. The rule is a pure function of the closes seen so far — no clock, no environment, no randomness — so repeated runs agree exactly.

## Run it

```sh
node main.ts
```

The bot speaks agent-fun/bars-replay/v1: newline-delimited JSON on stdin and stdout. It runs under Node 22 with no dependencies beyond the standard library; `vendor/makefun-bars.ts` is the kit's protocol shim, copied unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=nonicon&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>
