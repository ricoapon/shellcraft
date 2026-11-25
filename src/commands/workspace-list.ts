import { list, string } from '@shellcraft/language';
import { stringArguments, type Command } from './command';

export const workspaceList: Command = {
  name: 'ls',
  category: 'Workspace',
  usage: 'ls [folder]',
  description: 'List files and folders in your script workspace.',
  details:
    'Names are sorted. A trailing / marks a folder. Omit the folder to list the workspace root.',
  example: 'ls',
  signatures: [
    {
      parameterDocs: [{ name: 'folder', description: 'Folder in your script workspace.' }],
      completion: [{ kind: 'path', scope: 'workspace', entries: 'directory' }],
      parameters: [string],
      minimum: 0,
      result: list(string),
    },
  ],
  execute(args, system) {
    const [folder = '.'] = stringArguments(args);
    const entries = system.scripts.list(folder);
    return { value: entries.map((entry) => entry.name + (entry.type === 'directory' ? '/' : '')) };
  },
};
