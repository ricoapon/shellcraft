import { stringArguments, textSignature, type Command } from './command';
export const edit: Command = {
  name: 'edit',
  category: 'Workspace',
  usage: 'edit <workspace-path>',
  description: 'Edit a workspace file.',
  details:
    'Use a name in your script workspace. Ctrl+S saves/exits; Ctrl+Q discards/exits; Ctrl+Enter saves/exits/runs.',
  example: 'edit solve.sc',
  signatures: [
    {
      parameterDocs: [{ name: 'path', description: 'Path in the personal workspace.' }],
      ...textSignature(1, 1, true),
      completion: [{ kind: 'path', scope: 'workspace' }],
    },
  ],
  execute(args, system) {
    system.editor.open(stringArguments(args)[0], false);
    return {};
  },
};
