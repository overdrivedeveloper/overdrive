import {reserveGauge} from '../lib/reserve';

/** The exit reserve as a share of its floor. Below the floor the gauge takes the warning class. */
export function ReserveGauge({reserveUsd, floorUsd}: {reserveUsd: string | null | undefined; floorUsd: string | null | undefined}) {
  const g = reserveGauge(reserveUsd, floorUsd);
  if (g.ratio === null) return <p role="status" data-gauge="unavailable">The exit reserve level is not available right now.</p>;
  return (
    <section className={g.below ? 'reserve-gauge reserve-warning' : 'reserve-gauge'} data-gauge={g.below ? 'below-floor' : 'ok'}>
      <meter min={0} max={2} low={1} value={Math.min(2, g.ratio)} aria-label="Exit reserve against its floor" />
      <p>Exit reserve is {g.pctOfFloor!.toFixed(0)}% of its floor ({g.ratio.toFixed(2)}x).</p>
      {g.below && <p role="alert">The exit reserve is below its floor. Sells may be queued until it recovers.</p>}
    </section>
  );
}
