import { withPipeline, type ValueCommand } from '../command.js';
import { number, string } from '../../types.js';
const sliceCommand: ValueCommand = {
  name: 'slice',
  category: 'Strings',
  examples: [
    {
      description: 'Extract a substring',
      source: 'slice 0 5 "hello world"',
      expected: ['hello'],
    },
  ],
  usage: 'slice <start> <end> <text>',
  description: 'Extract a substring.',
  details: 'Unicode code-point indices, start inclusive and end exclusive.',
  signatures: [
    {
      parameterDocs: [
        { name: 'start', description: 'Inclusive Unicode code-point index.' },
        { name: 'end', description: 'Exclusive Unicode code-point index.' },
        { name: 'text', description: 'Text to slice.' },
      ],
      parameters: [number, number, string],
      result: string,
    },
  ],
  execute: ([start, end, text]) => {
    const chars = Array.from(text as string);
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      (start as number) < 0 ||
      (end as number) < (start as number) ||
      (end as number) > chars.length
    )
      throw new Error('Substring bounds out of range.');
    return { value: chars.slice(start as number, end as number).join('') };
  },
};
export const slice = withPipeline(sliceCommand, 2);
