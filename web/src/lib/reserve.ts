// Exit reserve gauge. Ratio = reserve over floor, from the Governor snapshot (decimal USD strings).
export type Gauge = {ratio: number | null; pctOfFloor: number | null; below: boolean; fill: number};

export function reserveGauge(reserveUsd: string | null | undefined, floorUsd: string | null | undefined): Gauge {
  const r = Number(reserveUsd), f = Number(floorUsd);
  if (reserveUsd == null || floorUsd == null || reserveUsd === '' || floorUsd === '' || !Number.isFinite(r) || !Number.isFinite(f) || f <= 0 || r < 0) return {ratio: null, pctOfFloor: null, below: false, fill: 0};
  const ratio = r / f;
  return {ratio, pctOfFloor: ratio * 100, below: ratio < 1, fill: Math.min(1, ratio / 2)};
}
