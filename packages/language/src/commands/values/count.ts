import { withPipeline, type ValueCommand } from '../command.js';
import { generic, list, number, string } from '../../types.js';
import type { Value } from '../../types.js';
const countCommand: ValueCommand = {
  name: 'count',
  category: 'Strings & lists',
  examples: [
    { description: 'Count list elements', source: 'count ["a", "b", "c"]', expected: [3] },
  ],
  usage: 'count <text|list>',
  description: 'Count characters or elements.',
  signatures: [
    {
      parameterDocs: [{ name: 'text', description: 'Text to count in Unicode code points.' }],
      parameters: [string],
      result: number,
    },
    {
      parameterDocs: [{ name: 'values', description: 'List whose elements are counted.' }],
      parameters: [list(generic)],
      result: number,
    },
  ],
  execute: ([value]) => ({
    value: typeof value === 'string' ? Array.from(value).length : (value as Value[]).length,
  }),
};
export const count = withPipeline(countCommand, 0);
