import type { ValueCommand } from '../command.js';
import { generic, list } from '../../types.js';
import type { Value } from '../../types.js';
export const append: ValueCommand = {
  name: 'append',
  usage: 'append <list> <value>',
  description: 'Return an extended list.',
  signatures: [{ parameters: [list(generic), generic], result: list(generic) }],
  execute: ([values, value]) => {
    if ((values as Value[]).length >= 10_000) throw new Error('List size limit exceeded.');
    return { value: [...(values as Value[]), value] };
  },
};
