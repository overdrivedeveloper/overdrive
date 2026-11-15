import {useState, type ReactNode} from 'react';
import {GEAR_POWERS, dailyTollPct, fmtPct, gearMovePct, type GearName} from '../lib/calc';
import {PageShell} from './PageShell';

const gears = Object.keys(GEAR_POWERS) as GearName[];

export function CalcView({strip, gear, sigmaPct, movePct, onGear, onSigma, onMove}: {strip?: ReactNode; gear: GearName; sigmaPct: number; movePct: number; onGear?: (g: GearName) => void; onSigma?: (v: number) => void; onMove?: (v: number) => void}) {
  const p = GEAR_POWERS[gear];
  const toll = dailyTollPct(p, sigmaPct);
  const move = gearMovePct(p, movePct);
  return (
    <PageShell strip={strip} title="Calculators" intro="Work out the daily toll for a gear, and how a gear moves when the market moves. Figures are before trading costs and can be checked by hand.">
      <p data-soon>Race, Eco and Reverse: Coming soon.</p>
      <label>Gear <select value={gear} onChange={(e) => onGear?.(e.target.value as GearName)}>{gears.map((g) => <option key={g} value={g}>{g} (power {GEAR_POWERS[g]})</option>)}</select></label>
      <section aria-label="Daily toll">
        <h2>Daily toll</h2>
        <label>Market volatility, percent a year <input type="number" value={sigmaPct} onChange={(e) => onSigma?.(Number(e.target.value))} /></label>
        <p data-calc="toll">{toll < 0 ? `Holders receive ${Math.abs(toll).toFixed(3)}% per day` : `${toll.toFixed(3)}% per day`}</p>
        <p>Formula: 1/2 x p x (p - 1) x sigma^2 / 365, with p the gear power.</p>
      </section>
      <section aria-label="Gear move">
        <h2>Gear move</h2>
        <label>Market move, percent <input type="number" value={movePct} onChange={(e) => onMove?.(Number(e.target.value))} /></label>
        <p data-calc="move">{move === null ? 'Not defined for this move' : `${gear} moves ${fmtPct(move, 1)}`}</p>
        <p>Formula: (1 + market move) to the power p, minus 1. Before daily toll and costs.</p>
      </section>
    </PageShell>
  );
}

export function CalcPage({strip}: {strip?: ReactNode}) {
  const [gear, setGear] = useState<GearName>('Sport');
  const [sigma, setSigma] = useState(60);
  const [move, setMove] = useState(10);
  return <CalcView strip={strip} gear={gear} sigmaPct={sigma} movePct={move} onGear={setGear} onSigma={setSigma} onMove={setMove} />;
}
