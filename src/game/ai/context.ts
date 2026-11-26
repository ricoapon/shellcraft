import { commandHelp, valueCommands } from '@shellcraft/language';
import quickTour from '../../../docs/site/language/quick-tour.md?raw';

const documents = import.meta.glob<string>(
  [
    '../../../docs/site/language/*.md',
    '../../../docs/site/game/scripts.md',
    '!../../../docs/site/**/index.md',
    '!../../../docs/site/language/quick-tour.md',
  ],
  { eager: true, query: '?raw', import: 'default' },
);

const stopWords = new Set([
  'about',
  'and',
  'can',
  'how',
  'shellcraft',
  'the',
  'use',
  'what',
  'with',
]);
const words = (text: string) => new Set(text.toLowerCase().match(/[a-z][a-z0-9]*/g) ?? []);
const topics = [
  ...Object.entries(documents).map(([path, text]) => ({
    name: path.split('/').at(-1),
    text,
  })),
  ...valueCommands.map((command) => ({
    name: command.name,
    text: commandHelp(command).join('\n'),
  })),
].map(({ name, text }) => ({
  text,
  heading: words(name + ' ' + text.split('\n', 1)[0]),
  body: words(text),
}));

export function shellcraftContext(prompt: string): string {
  const terms = [...words(prompt)].filter((word) => word.length >= 3 && !stopWords.has(word));
  const relevant = topics
    .map(({ text, heading, body }) => ({
      text,
      score: terms.reduce(
        (score, word) => score + (heading.has(word) ? 4 : body.has(word) ? 1 : 0),
        0,
      ),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const excerpts = [quickTour];
  let remaining = 5_000 - quickTour.length;
  for (const { text } of relevant) {
    if (text.length > remaining) continue;
    excerpts.push(text);
    remaining -= text.length;
  }

  return [
    'You are the Shellcraft game language assistant. Answer questions about Shellcraft only.',
    'Use only the syntax and commands supported by the reference below. Shellcraft is its own language.',
    'Give a short answer with a small example if useful. Say when the reference does not cover a question.',
    ...excerpts,
  ].join('\n\n');
}
