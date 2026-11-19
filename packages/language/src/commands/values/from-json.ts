import type { ValueCommand } from '../command.js';
import { generic, string, validateValue } from '../../types.js';
export const fromJson: ValueCommand = {
  name: 'from-json',
  usage: 'from-json<Type> <text>',
  description: 'Parse typed JSON.',
  signatures: [{ parameters: [string], result: generic, typeParameter: true }],
  execute: ([text], type) => ({ value: validateValue(JSON.parse(text as string), type!) }),
};
