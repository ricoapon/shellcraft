import { defineConfig } from 'vitepress';
import { loadEnv } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const env = { ...loadEnv('production', root, 'VITE_'), ...process.env };
const gameBase = env.VITE_BASE_PATH || '/';
const navigation = JSON.parse(
  readFileSync(new URL('../.generated/navigation.json', import.meta.url), 'utf8'),
);
const language = [
  { text: 'Overview', link: '/language/' },
  { text: 'Quick tour', link: '/language/quick-tour' },
  { text: 'Values & types', link: '/language/values' },
  { text: 'Variables & scope', link: '/language/variables' },
  { text: 'Calls & expressions', link: '/language/expressions' },
  { text: 'Conditions & loops', link: '/language/control-flow' },
  { text: 'Functions & imports', link: '/language/functions' },
  { text: 'Text & regular expressions', link: '/language/text' },
  { text: 'Errors & limits', link: '/language/errors' },
];
const game = [
  { text: 'Shellcraft environments', link: '/game/' },
  { text: 'Files & networking', link: '/game/environments' },
  { text: 'The terminal & editor', link: '/game/workstation' },
  { text: 'Scripts & automation', link: '/game/scripts' },
];

export default defineConfig({
  title: 'Shellcraft',
  description:
    'A small language. A world to investigate. Learn the language and the commands that bring it to life.',
  base: gameBase.replace(/\/$/, '') + '/docs/',
  outDir: '../../dist/docs',
  appearance: 'dark',
  cleanUrls: true,
  lastUpdated: false,
  head: [['meta', { name: 'theme-color', content: '#101816' }]],
  themeConfig: {
    siteTitle: 'Shellcraft / docs',
    search: { provider: 'local' },
    nav: [
      { text: 'Language', link: '/language/' },
      { text: 'Library', link: '/library/' },
      { text: 'Game', link: '/game/' },
      { text: 'Commands', link: '/commands/' },
    ],
    sidebar: {
      '/language/': [
        { text: 'THE LANGUAGE', items: language },
        {
          text: 'Explore next',
          items: [
            { text: 'Standard library', link: '/library/' },
            { text: 'Using it in Shellcraft', link: '/game/' },
          ],
        },
      ],
      '/library/': [
        { text: 'STANDARD LIBRARY', items: [{ text: 'All value commands', link: '/library/' }] },
        ...navigation.library,
        { text: 'Learn', items: [{ text: 'Text & regular expressions', link: '/language/text' }] },
      ],
      '/game/': [
        { text: 'IN THE GAME', items: game },
        {
          text: 'Reference',
          items: [
            { text: 'Game commands', link: '/commands/' },
            { text: 'Standard library', link: '/library/' },
          ],
        },
      ],
      '/commands/': [
        {
          text: 'GAME COMMANDS',
          items: [{ text: 'All game commands & types', link: '/commands/' }],
        },
        ...navigation.commands,
      ],
    },
    outline: { level: [2, 3], label: 'On this page' },
    footer: {
      message: 'Learn the language. Investigate the world.',
      copyright: `Shellcraft · ${env.VITE_BUILD_VERSION || 'development'}`,
    },
  },
  markdown: {
    languages: [
      {
        name: 'shellcraft',
        aliases: ['sc'],
        scopeName: 'source.shellcraft',
        patterns: [
          { name: 'comment.line.number-sign', match: '#.*$' },
          {
            name: 'string.quoted.double',
            begin: '"',
            end: '"',
            patterns: [{ name: 'constant.character.escape', match: '\\\\.' }],
          },
          { name: 'invalid.illegal', match: "'[^']*'" },
          { name: 'variable.other', match: '\\$[A-Za-z_]\\w*(?:\\.[A-Za-z_]\\w*)*' },
          {
            name: 'keyword.control',
            match:
              '\\b(let|mut|if|else|for|in|while|def|type|use|return|break|continue|and|or|not)\\b',
          },
          { name: 'constant.language', match: '\\b(true|false)\\b' },
          { name: 'constant.numeric', match: '-?\\b[0-9]+(?:\\.[0-9]+)?\\b' },
          {
            name: 'entity.name.type',
            match: '\\b(string|number|bool|void|list|[A-Z][A-Za-z0-9_]*)\\b',
          },
        ],
      },
    ],
  },
});
