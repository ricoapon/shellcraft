import { withPipeline, type ValueCommand } from '../command.js';
import { list, string } from '../../types.js';
const splitCommand: ValueCommand = {
  name: 'split',
  category: 'Strings',
  examples: [
    {
      description: 'Separate words',
      source: 'split "," "red,green,blue"',
      expected: [['red', 'green', 'blue']],
    },
  ],
  usage: 'split <separator> <text>',
  description: 'Split text into strings.',
  signatures: [
    {
      parameterDocs: [
        { name: 'separator', description: 'Nonempty literal separator.' },
        { name: 'text', description: 'Text to split; empty parts are kept.' },
      ],
      parameters: [string, string],
      result: list(string),
    },
  ],
  execute: ([separator, text]) => {
    if (separator === '') throw new Error('Separator must not be empty.');
    return { value: (text as string).split(separator as string) };
  },
};
export const split = withPipeline(splitCommand, 1);
