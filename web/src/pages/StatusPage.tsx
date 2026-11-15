import type {ReactNode} from 'react';
import {PageShell} from './PageShell';
import type {StatusState} from '../lib/status';

export function StatusView({state, strip}: {state: StatusState | null; strip?: ReactNode}) {
  return (
    <PageShell strip={strip} title="Status" intro="The same health state the API reports at /v1/health.">
      {state === null
        ? <p role="status" data-state="loading">Checking</p>
        : <section role="status" data-state={state.kind}><h2>{state.headline}</h2><p>{state.detail}</p></section>}
    </PageShell>
  );
}
