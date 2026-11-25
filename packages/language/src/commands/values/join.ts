import { withPipeline, type ValueCommand } from '../command.js';
import { list, string } from '../../types.js';
const joinCommand: ValueCommand = {
  name: 'join',
  category: 'Strings',
  examples: [
    {
      description: 'Join a list',
      source: 'join "/" ["notes", "archive.txt"]',
      expected: ['notes/archive.txt'],
    },
  ],
  usage: 'join <separator> <strings>',
  description: 'Join strings.',
  signatures: [
    {
      parameterDocs: [
        { name: 'separator', description: 'Text inserted between elements.' },
        { name: 'values', description: 'Strings to join.' },
      ],
      parameters: [string, list(string)],
      result: string,
    },
  ],
  execute: ([separator, values]) => ({ value: (values as string[]).join(separator as string) }),
};
export const join = withPipeline(joinCommand, 1);
