import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('@xterm/xterm', () => ({ Terminal: class {} }));
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class {} }));

import { App } from './App';
import { WorldMap } from './WorldMap';

it('starts with a framed terminal surface and no application chrome', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('terminal-window');
  expect(html).toContain('<h1>Shellcraft</h1>');
  expect(html.indexOf('map-panel')).toBeLessThan(html.indexOf('workspace-body'));
  expect(html).not.toContain('<button');
  expect(html).not.toContain('<nav');
  expect(html).not.toContain('<footer');
  expect(html).not.toContain('Mission board');
  expect(html).not.toContain('token-balance');
  expect(html).not.toContain('statusbar');
});

it('renders one player at the given square in the fixed map', () => {
  const html = renderToStaticMarkup(
    <WorldMap tiles={['###', '#.#', '###']} player={{ x: 1, y: 1 }} />,
  );
  expect(html).toContain('Player at column 2, row 2');
  expect(html.match(/class="world-player"/g)).toHaveLength(1);
});
