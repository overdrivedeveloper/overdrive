import {useEffect, useState, type ReactNode} from 'react';
import {service} from '../hooks/useTradeQuote';
import {parseHealth, type StatusState} from '../lib/status';
import {CalcPage} from './CalcPage';
import {LiveStrip} from './LiveStrip';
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

/** Small info pages, by path. App.tsx renders these without the landing chrome. */
export const PAGE_ROUTES: Record<string, () => ReactNode> = {
  '/status': () => <StatusRoute />,
  '/calc': () => <CalcPage strip={<LiveStrip />} />,
};
