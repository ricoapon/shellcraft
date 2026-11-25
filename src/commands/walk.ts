import { nothing, string } from '@shellcraft/language';
import { walkDirections } from '../game/grid-map';
import { commandHelp, stringArguments, type Command } from './command';

export const walk: Command = {
  name: 'walk',
  category: 'World',
  usage: `walk <${walkDirections.join('|')}>`,
  description: 'Move one tile.',
  details: 'Walls and map edges block movement.',
  examples: [{ description: 'Take a step up', source: 'walk up', expected: [] }],
  signatures: [
    {
      parameterDocs: [{ name: 'direction', description: 'The direction to move on the map.' }],
      completion: [{ kind: 'choices', values: walkDirections }],
      parameters: [string],
      result: nothing,
    },
  ],
  execute(args, system) {
    const [direction] = stringArguments(args);
    if (!walkDirections.some((candidate) => candidate === direction)) {
      throw new Error(commandHelp(walk).join('\n'));
    }
    system.navigation.walk(direction);
    return {};
  },
};
