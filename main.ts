// TrendHorizon: a trailing-return trend follower for CBBTC.
//
// Strategy (chosen by backtesting the kit's frozen 24-hour dev window against
// the kit's own replay model, and checked for robustness on the sign-flipped
// window and on block-bootstrapped windows):
//
//   - Hold CBBTC while its trailing return is positive; stay in cash while
//     it is negative. Enter when the trailing return rises above +25 bps,
//     exit when it falls below -25 bps.
//   - The lookback is 60 bars (1 hour) until 240 bars of history exist,
//     then 240 bars (4 hours). The first hours have no 4-hour history, so
//     the best trend estimate then is the 1-hour return; waiting the full
//     4 hours before the first trade would throw away the opening move.
//     At least 60 bars of history are required before any trade.
//   - One open position at most, full size: a buy spends all cash, a sell
//     sells the whole position. Few trades keep the round-trip cost
//     (about 35 bps at full size: 4 bps fee + 2 bps slippage + price
//     impact on each leg) far below the moves the rule is meant to catch.
//   - A buy caps slippage at 300 bps from the latest close, so a one-minute
//     jump of more than 3% is not chased; a sell caps it wide open so an
//     exit is never refused for slippage.
//
// Why this rule: one-minute returns on this pool are tiny (about 7 bps of
// standard deviation) against a roughly 35 bps full-size round trip, so
// anything faster than a few hours is noise that only pays fees. A 4-hour
// return is slow enough to ride the market's multi-hour drifts and to sit
// out its multi-hour slides, in either direction, with only a couple of
// trades a day. On the frozen dev window it made +$42.24 on $1,000 (2
// trades, 1.04% maximum drawdown); buy-and-hold made +$25.26 there, and on
// the sign-flipped window this rule still made +$0.61 while buy-and-hold
// lost -$32.34.
//
// The rule is a pure function of the closes seen so far: no clock, no
// environment, no randomness, so the two graded executions agree exactly.

import { runBars, type BarsState, type OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
/** Trailing-return lookback cap, in bars (240 one-minute bars = 4 hours). */
const LOOKBACK_BARS = 240;
/** The shortest lookback ever used, in bars (one hour of history first). */
const MIN_LOOKBACK_BARS = 60;
/** Enter (go long) when the trailing return rises above this, in bps. */
const ENTER_BPS = 25;
/** Exit (go flat) when the trailing return falls below this, in bps. */
const EXIT_BPS = -25;
/** A buy is refused past this move from the latest close, in bps. */
const BUY_MAX_SLIPPAGE_BPS = 300;
/** A sell is never refused for slippage. */
const SELL_MAX_SLIPPAGE_BPS = 10_000;

/** The closes of CBBTC seen so far, as raw price units (scale-free ratios). */
const closes: number[] = [];

/** The trailing return in bps over the lookback in force (MIN_LOOKBACK_BARS
 *  until LOOKBACK_BARS of history exist, LOOKBACK_BARS after that), or null
 *  without MIN_LOOKBACK_BARS of history. */
function trailingReturnBps(): number | null {
  const seen = closes.length - 1;
  if (seen < MIN_LOOKBACK_BARS) return null;
  const back = seen < LOOKBACK_BARS ? MIN_LOOKBACK_BARS : LOOKBACK_BARS;
  const now = closes[closes.length - 1];
  const then = closes[closes.length - 1 - back];
  return ((now / then) - 1) * 10_000;
}

await runBars({
  onBatch(state: BarsState, batch) {
    // Only act on a fresh CBBTC bar; a minute the recorder missed carries none.
    let fresh = false;
    for (const bar of batch.bars) {
      if (bar.symbol !== SYMBOL) continue;
      closes.push(Number(bar.c));
      fresh = true;
    }
    if (!fresh || state.warmingUp) return [];
    const ret = trailingReturnBps();
    if (ret === null) return [];

    const held = state.positions.get(SYMBOL);
    if (held !== undefined && held.qty > 0n) {
      if (ret < EXIT_BPS) {
        return [{ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: SELL_MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    if (ret > ENTER_BPS) {
      const { caps, fees } = state.hello;
      let spend = state.cash;
      const byWeight = (BigInt(caps.max_weight_bps) * state.equity) / 10_000n;
      if (spend > byWeight) spend = byWeight;
      if (spend < BigInt(fees.min_notional_quote_units)) return [];
      const orders: OrderInput[] = [
        { side: 'buy', symbol: SYMBOL, notional_quote_units: spend, max_slippage_bps: BUY_MAX_SLIPPAGE_BPS },
      ];
      return orders;
    }
    return [];
  },
});
