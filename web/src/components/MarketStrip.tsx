import type {MarketChip, BuyGate} from '../lib/market';

const word = {open: 'Open', closed: 'Closed', paused: 'Paused'} as const;

export function MarketStrip({chips}: {chips: MarketChip[]}) {
  return (
    <ul aria-label="Market status" className="market-strip" style={{display: 'flex', gap: 8, listStyle: 'none', padding: 0, flexWrap: 'wrap'}}>
      {chips.map((c) => <li key={c.name} data-chip={c.state}>{c.name} {word[c.state]}</li>)}
    </ul>
  );
}

/** The buy button plus the closed-market note. Off whenever the gate says so. */
export function BuyButton({gate, onBuy}: {gate: BuyGate; onBuy?: () => void}) {
  return (
    <div>
      <button type="button" disabled={gate.disabled} onClick={onBuy}>{gate.label}</button>
      {gate.note && <p role="note" data-gate="note">{gate.note}</p>}
    </div>
  );
}
