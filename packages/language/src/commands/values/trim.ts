import type { ValueCommand } from '../command.js';
import { string } from '../../types.js';
export const trim: ValueCommand = {
  name: 'trim',
  usage: 'trim <text>',
  description: 'Remove surrounding whitespace.',
  signatures: [{ parameters: [string], result: string }],
  execute: ([text]) => ({ value: (text as string).trim() }),
};
