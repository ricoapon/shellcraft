import type { Command } from './command';
import { generic } from '@shellcraft/language';
export const echo: Command = {
  name: 'echo',
  category: 'Terminal',
  usage: 'echo <value>',
  description: 'Display a value.',
  details:
    'Print the value and return it unchanged. Printing also happens when the result is assigned or passed to another command.',
  autoDisplay: false,
  signatures: [
    {
      parameterDocs: [
        { name: 'value', description: 'Any typed value; printed and returned unchanged.' },
      ],
      parameters: [generic],
      result: generic,
    },
  ],
  execute(args, system) {
    system.display(args[0]);
    return { value: args[0] };
  },
};
