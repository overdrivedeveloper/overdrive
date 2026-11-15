import type {ReactNode} from 'react';
import {ReserveGauge} from '../components/ReserveGauge';
import {PageShell} from './PageShell';

export function GovernorView({reserveUsd, floorUsd, strip}: {reserveUsd: string | null | undefined; floorUsd: string | null | undefined; strip?: ReactNode}) {
  return (
    <PageShell strip={strip} title="The Governor" intro="The Governor keeps the exit reserve that pays sellers. This page shows how full it is.">
      <ReserveGauge reserveUsd={reserveUsd} floorUsd={floorUsd} />
    </PageShell>
  );
}
