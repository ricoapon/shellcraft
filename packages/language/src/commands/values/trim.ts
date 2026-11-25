import { withPipeline, type ValueCommand } from '../command.js';
import { string } from '../../types.js';
const trimCommand: ValueCommand = {
  name: 'trim',
  category: 'Strings',
  examples: [
    {
      description: 'Remove surrounding whitespace',
      source: 'trim "  hello  "',
      expected: ['hello'],
    },
  ],
  usage: 'trim <text>',
  description: 'Remove surrounding whitespace.',
  signatures: [
    {
      parameterDocs: [
        { name: 'text', description: 'Text whose surrounding whitespace is removed.' },
      ],
      parameters: [string],
      result: string,
    },
  ],
  execute: ([text]) => ({ value: (text as string).trim() }),
};
export const trim = withPipeline(trimCommand, 0);
