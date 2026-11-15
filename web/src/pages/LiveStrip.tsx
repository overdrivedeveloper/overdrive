import {useEffect, useState} from 'react';
import {service} from '../hooks/useTradeQuote';
import {marketChips, type MarketChip} from '../lib/market';
import {MarketStrip} from '../components/MarketStrip';

/** The header strip on the info pages: one chip per market from the live market list. Renders nothing until it has data. */
export function LiveStrip() {
  const [chips, setChips] = useState<MarketChip[]>([]);
  useEffect(() => {
    const ctl = new AbortController();
    service.marketList(ctl.signal).then((s) => setChips(marketChips(s.data ?? [])), () => setChips([]));
    return () => ctl.abort();
  }, []);
  return chips.length ? <MarketStrip chips={chips} /> : null;
}
