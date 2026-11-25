import type { Command } from './command';
import { string } from '@shellcraft/language';
export const hostname: Command = {
  name: 'hostname',
  category: 'Networking',
  usage: 'hostname',
  description: 'Show the current host ID.',
  signatures: [{ parameters: [], result: string }],
  execute: (_args, system) => ({ value: system.session.host() }),
};
