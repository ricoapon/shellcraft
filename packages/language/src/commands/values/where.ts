import type { ValueCommand } from '../command.js';
import { bool, generic, list } from '../../types.js';
import type { Value } from '../../types.js';

export const where: ValueCommand = {
  name: 'where',
  category: 'Lists',
  description: 'Keep the list items that match a predicate.',
  usage: '<list> | where {|item| condition}',
  signatures: [
    {
      input: list(generic),
      parameters: [],
      callback: { parameter: generic, result: bool },
      result: list(generic),
    },
  ],
  examples: [
    {
      description: 'Keep rows with a minimum score',
      source: '[{score: 9}, {score: 3}] | where {|row| $row.score >= 5}',
      expected: [[{ score: 9 }]],
    },
  ],
  async execute(_args, _type, context) {
    if (!Array.isArray(context?.input) || !context.callback)
      throw new Error('where requires a list and an inline callback.');
    const result: Value[] = [];
    for (const item of context.input) if (await context.callback(item)) result.push(item);
    return { value: result };
  },
};
