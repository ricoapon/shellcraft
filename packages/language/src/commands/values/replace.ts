import { withPipeline, type ValueCommand } from '../command.js';
import { string } from '../../types.js';
const replaceCommand: ValueCommand = {
  name: 'replace',
  category: 'Strings',
  examples: [
    {
      description: 'Replace literal text',
      source: 'replace "old" "new" "old notes, old files"',
      expected: ['new notes, new files'],
    },
  ],
  usage: 'replace <old> <new> <text>',
  description: 'Replace literal occurrences.',
  signatures: [
    {
      parameterDocs: [
        { name: 'old', description: 'Nonempty literal search text.' },
        { name: 'new', description: 'Replacement text.' },
        { name: 'text', description: 'Text to search.' },
      ],
      parameters: [string, string, string],
      result: string,
    },
  ],
  execute: ([old, replacement, text]) => {
    if (old === '') throw new Error('Search text must not be empty.');
    const source = text as string,
      needle = old as string,
      next = replacement as string;
    const count = source.split(needle).length - 1;
    if (source.length + count * (next.length - needle.length) > 250_000)
      throw new Error('Value size limit exceeded.');
    return { value: source.split(needle).join(next) };
  },
};
export const replace = withPipeline(replaceCommand, 2);
