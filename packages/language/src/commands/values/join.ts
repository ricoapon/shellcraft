import type { ValueCommand } from '../command.js';
import { list, string } from '../../types.js';
export const join: ValueCommand = {
  name: 'join',
  usage: 'join <separator> <strings>',
  description: 'Join strings.',
  signatures: [{ parameters: [string, list(string)], result: string }],
  execute: ([separator, values]) => ({ value: (values as string[]).join(separator as string) }),
};
