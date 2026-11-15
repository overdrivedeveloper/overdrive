import {chartPoints, type TollDay} from '../lib/tollChart';

export function TollChart({series}: {series: TollDay[]}) {
  if (series.length === 0) return <p role="status" data-chart="empty">No toll history yet for this gear. It appears after the first daily toll is recorded.</p>;
  const last = series[series.length - 1]!;
  return (
    <figure data-chart="ready">
      <svg viewBox="0 0 320 96" role="img" aria-label={`Daily toll over ${series.length} days`} width="100%">
        <polyline fill="none" stroke="currentColor" strokeWidth="2" points={chartPoints(series)} />
      </svg>
      <figcaption>Daily toll, percent per day. Latest {last.day}: {last.tollPct.toFixed(3)}% per day.</figcaption>
    </figure>
  );
}
