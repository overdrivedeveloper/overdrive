// The footer social icons are real links to the project's GitHub, Telegram and X, opened in a new tab.
import {describe, expect, test} from 'bun:test';
import {renderToString} from 'react-dom/server';
import {Socials} from '../src/components/Socials';

const html = renderToString(<Socials />);

describe('Socials', () => {
  test('three links with the right addresses and labels', () => {
    expect(html).toContain('href="https://github.com/overdrivedeveloper/overdrive"');
    expect(html).toContain('href="https://t.me/overdriveonhood"');
    expect(html).toContain('href="https://x.com/UseOverdrive"');
    for (const name of ['GitHub', 'Telegram', 'X']) expect(html).toContain(`aria-label="${name}"`);
    expect(html.match(/<a /g)?.length).toBe(3);
  });
  test('each opens in a new tab without passing the opener', () => {
    expect(html.match(/target="_blank"/g)?.length).toBe(3);
    expect(html.match(/rel="noopener noreferrer"/g)?.length).toBe(3);
  });
  test('no buttons and no "Coming soon" placeholder are left', () => {
    expect(html).not.toContain('<button');
    expect(html).not.toContain('Coming soon');
  });
});
