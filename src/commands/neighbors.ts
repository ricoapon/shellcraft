import { stringArguments, type Command } from './command';
import { list, string } from '@shellcraft/language';
export const neighbors: Command = {
  name: 'neighbors',
  category: 'Networking',
  usage: 'neighbors [host]',
  description: 'Discover connected hosts.',
  signatures: [
    {
      parameterDocs: [
        { name: 'host', description: 'Host to inspect; defaults to the current host.' },
      ],
      completion: [{ kind: 'provider', name: 'host' }],
      parameters: [string],
      minimum: 0,
      result: list(string),
    },
  ],
  unlocked: (system) => system.mission.current()?.kind === 'network',
  execute: (args, system) => ({
    value: [...system.network.neighbors(stringArguments(args)[0])].sort(),
  }),
};
