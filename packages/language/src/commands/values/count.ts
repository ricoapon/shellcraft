import type { ValueCommand } from '../command.js';
import { generic, list, number, string } from '../../types.js';
import type { Value } from '../../types.js';
export const count: ValueCommand = {
  name: 'count',
  usage: 'count <text|list>',
  description: 'Count characters or elements.',
  signatures: [
    { parameters: [string], result: number },
    { parameters: [list(generic)], result: number },
  ],
  execute: ([value]) => ({
    value: typeof value === 'string' ? Array.from(value).length : (value as Value[]).length,
  }),
};
