import {useEffect, useRef, useState, type CSSProperties} from 'react';

/** Blockscout explorer for Robinhood Chain (4663). */
export const EXPLORER = 'https://robinhoodchain.blockscout.com/address/';

/** The $OVRD address if `v` is a 0x 40-hex address, else null. */
export function tokenAddress(v: unknown): `0x${string}` | null {
  return typeof v === 'string' && /^0x[0-9a-fA-F]{40}$/.test(v) ? (v as `0x${string}`) : null;
}

/** Shows the $OVRD contract address once it is in the deployment record; renders nothing before that. */
export function TokenBox({address}: {address: unknown}) {
  const addr = tokenAddress(address);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  if (!addr) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(addr);
    } catch {
      return;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      data-token-box
      data-reveal="fade"
      style={{'--d': '900ms'} as CSSProperties}
      className="mx-auto mt-5 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-2xl border border-line bg-white/75 px-4 py-2.5 text-left backdrop-blur-sm sm:flex-nowrap sm:rounded-full sm:py-2"
    >
      <span className="font-mono text-label whitespace-nowrap text-stone uppercase">$OVRD token</span>
      <code className="min-w-0 font-mono text-[0.72rem] break-all text-ink sm:break-normal sm:whitespace-nowrap">{addr}</code>
      <span className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? 'Address copied' : 'Copy $OVRD token address'}
          className="rounded-full border border-line bg-fog px-3 py-1 font-mono text-label text-slate uppercase transition-colors hover:border-stone hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
        <a
          href={`${EXPLORER}${addr}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-label whitespace-nowrap text-slate uppercase underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          View on explorer ↗
        </a>
      </span>
      <span className="sr-only" role="status" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </div>
  );
}
