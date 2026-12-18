// The $OVRD token box on the home page: nothing before the address is in the deployment record, then the full
// address, a Blockscout link and a copy button.
import {describe, expect, test} from 'bun:test';
import {renderToString} from 'react-dom/server';
import {EXPLORER, TokenBox, tokenAddress} from '../src/components/TokenBox';

const DUMMY = '0x1111111111111111111111111111111111111111';
const box = (address: unknown) => renderToString(<TokenBox address={address} />);

describe('TokenBox', () => {
  test('no address renders nothing', () => {
    expect(box(undefined)).toBe('');
    expect(box(null)).toBe('');
    expect(box('')).toBe('');
  });
  test('an invalid value renders nothing', () => {
    for (const v of ['0x123', 'not an address', DUMMY + '1', DUMMY.slice(2), '0x' + 'g'.repeat(40), 42, {}])
      expect(box(v)).toBe('');
    expect(tokenAddress(' ' + DUMMY)).toBeNull();
  });
  test('a valid address shows the address, the explorer link and the copy button', () => {
    const html = box(DUMMY);
    expect(html).toContain(DUMMY);
    expect(EXPLORER).toBe('https://robinhoodchain.blockscout.com/address/');
    expect(html).toContain(`href="https://robinhoodchain.blockscout.com/address/${DUMMY}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toMatch(/rel="[^"]*noopener/);
    expect(html).toContain('View on explorer');
    expect(html).toMatch(/<button[^>]*type="button"[^>]*aria-label="Copy \$OVRD token address"[^>]*>Copy<\/button>/);
  });
});
