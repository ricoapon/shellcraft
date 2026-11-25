import { commandHelp, stringArguments, type Command } from './command';
import { list, nothing, string } from '@shellcraft/language';
export const save: Command = {
  name: 'save',
  category: 'Workspace',
  usage: 'save [export|import|reset]',
  description: 'Manage your save.',
  details:
    'Without arguments, show this help. Export a backup, import a save, or restart in the square. Reset asks for confirmation and permanently removes your saved position, workspace files, progress, and drafts. Export a backup first.',
  example: 'save export',
  signatures: [
    { parameters: [], result: list(string), terminalOnly: true },
    ...['export', 'import', 'reset'].map((prefix) => ({
      prefix: [prefix],
      parameters: [],
      result: nothing,
      terminalOnly: true,
    })),
  ],
  execute(args) {
    const [action] = stringArguments(args);
    if (!action) return { value: commandHelp(save) };
    if ((action !== 'export' && action !== 'import' && action !== 'reset') || args.length !== 1)
      throw new Error(commandHelp(save).join('\n'));
    return { action };
  },
};
