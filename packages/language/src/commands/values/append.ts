import { withPipeline, type ValueCommand } from '../command.js';
import { generic, list } from '../../types.js';
import type { Value } from '../../types.js';
const appendCommand: ValueCommand = {
  name: 'append',
  category: 'Lists',
  examples: [{ description: 'Build a new list', source: 'append [1, 2] 3', expected: [[1, 2, 3]] }],
  usage: 'append <list> <value>',
  description: 'Return an extended list.',
  signatures: [
    {
      parameterDocs: [
        { name: 'values', description: 'Original list; it is not modified.' },
        { name: 'value', description: 'Element to append, of the same type.' },
      ],
      parameters: [list(generic), generic],
      result: list(generic),
    },
  ],
  execute: ([values, value]) => {
    if ((values as Value[]).length >= 10_000) throw new Error('List size limit exceeded.');
    return { value: [...(values as Value[]), value] };
  },
};
export const append = withPipeline(appendCommand, 0);
