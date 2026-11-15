import type {ReactNode} from 'react';

/** Plain page frame shared by the small info pages (status, calculators, glossary, FAQ). */
export function PageShell({title, intro, strip, children}: {title: string; intro?: string; strip?: ReactNode; children: ReactNode}) {
  return (
    <main className="info-page" style={{maxWidth: 760, margin: '0 auto', padding: '96px 24px', color: '#e8eef2', background: '#06090c', minHeight: '100vh'}}>
      <p><a href="/" style={{color: 'inherit'}}>Overdrive</a></p>
      {strip}
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
      {children}
    </main>
  );
}
