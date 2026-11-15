import {useEffect, useState, type ReactNode} from 'react';
import {service} from '../hooks/useTradeQuote';
import {parseHealth, type StatusState} from '../lib/status';
import type {PAGE_PATHS} from './paths';
import {CalcPage} from './CalcPage';
import {LiveStrip} from './LiveStrip';
import {GearsView} from './GearsPage';
import {tollSeries, type TollDay} from '../lib/tollChart';
import {GovernorView} from './GovernorPage';
import {FaqView, GlossaryView} from './GlossaryPage';
import {StatusView} from './StatusPage';

function StatusRoute() {
  const [state, setState] = useState<StatusState | null>(null);
  useEffect(() => {
    const ctl = new AbortController();
    service.health(ctl.signal).then((b) => setState(parseHealth(b)), () => setState(parseHealth(null)));
    return () => ctl.abort();
  }, []);
  return <StatusView state={state} strip={<LiveStrip />} />;
}

function GearsRoute() {
  const gear = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search).get('gear') ?? 'TSLA-SPORT';
  const [series, setSeries] = useState<TollDay[]>([]);
  useEffect(() => {
    const ctl = new AbortController();
    service.gearHistory(gear, '30d', ctl.signal).then((h) => setSeries(tollSeries(h?.points ?? [])), () => setSeries([]));
    return () => ctl.abort();
  }, [gear]);
  return <GearsView gear={gear} series={series} strip={<LiveStrip />} />;
}

function GovernorRoute() {
  const [gov, setGov] = useState<{reserve: string; floor: string} | null>(null);
  useEffect(() => {
    const ctl = new AbortController();
    service.governorSnapshot(ctl.signal).then((s) => setGov(s.data ? {reserve: s.data.exitReserveUsd, floor: s.data.exitReserveFloorUsd} : null), () => setGov(null));
    return () => ctl.abort();
  }, []);
  return <GovernorView reserveUsd={gov?.reserve} floorUsd={gov?.floor} strip={<LiveStrip />} />;
}

/** Small info pages, by path. App.tsx renders these without the landing chrome. */
export const PAGE_ROUTES: Record<(typeof PAGE_PATHS)[number], () => ReactNode> = {
  '/status': () => <StatusRoute />,
  '/gears': () => <GearsRoute />,
  '/governor': () => <GovernorRoute />,
  '/glossary': () => <GlossaryView strip={<LiveStrip />} />,
  '/faq': () => <FaqView strip={<LiveStrip />} />,
  '/calc': () => <CalcPage strip={<LiveStrip />} />,
};
