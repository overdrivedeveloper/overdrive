import type {ReactNode} from 'react';
import {TollChart} from '../components/TollChart';
import {GEAR_LIMITS, type TollDay} from '../lib/tollChart';
import {PageShell} from './PageShell';

export function GearsView({gear, series, strip}: {gear: string; series: TollDay[]; strip?: ReactNode}) {
  return (
    <PageShell strip={strip} title="Gears" intro={`Toll history for ${gear}, and what to know before you hold a gear.`}>
      <section aria-label="Toll history"><h2>Toll history</h2><TollChart series={series} /></section>
      <section aria-label="Honest limits"><h2>Honest limits</h2><ul data-limits>{GEAR_LIMITS.map((l) => <li key={l}>{l}</li>)}</ul></section>
    </PageShell>
  );
}
