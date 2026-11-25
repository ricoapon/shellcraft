import type { ValueCommand } from '../command.js';
import { generic, list } from '../../types.js';
import type { Type, Value } from '../../types.js';

const mapped: Type = { kind: 'variable', name: 'U' };
export const each: ValueCommand = {
  name: 'each',
  category: 'Lists',
  description: 'Transform every item in a list.',
  usage: '<list> | each {|item| expression}',
  signatures: [
    {
      input: list(generic),
      parameters: [],
      callback: { parameter: generic, result: mapped },
      result: list(mapped),
    },
  ],
  examples: [
    {
      description: 'Double a range of numbers',
      source: '1..3 | each {|item| $item * 2}',
      expected: [[2, 4, 6]],
    },
  ],
  async execute(_args, _type, context) {
    if (!Array.isArray(context?.input) || !context.callback)
      throw new Error('each requires a list and an inline callback.');
    const result: Value[] = [];
    for (const item of context.input) result.push(await context.callback(item));
    return { value: result };
  },
};
