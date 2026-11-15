import type {ReactNode} from 'react';
import {FAQ, GLOSSARY} from '../lib/glossary';
import {PageShell} from './PageShell';

export function GlossaryView({strip}: {strip?: ReactNode}) {
  return (
    <PageShell strip={strip} title="Glossary" intro="The key terms, in plain words. See also the FAQ.">
      <p><a href="/faq">Read the FAQ</a></p>
      <dl>{GLOSSARY.map((e) => <div key={e.id} id={e.id}><dt>{e.term}</dt><dd>{e.body}</dd></div>)}</dl>
    </PageShell>
  );
}

export function FaqView({strip}: {strip?: ReactNode}) {
  return (
    <PageShell strip={strip} title="FAQ" intro="Short answers. Each links to the glossary entry behind it.">
      {FAQ.map((q) => (
        <article key={q.id} id={q.id}>
          <h2>{q.question}</h2>
          <p>{q.answer}</p>
          <p>{q.see.map((s) => <a key={s} href={`/glossary#${s}`} style={{marginRight: 12}}>{GLOSSARY.find((g) => g.id === s)!.term}</a>)}</p>
        </article>
      ))}
    </PageShell>
  );
}
