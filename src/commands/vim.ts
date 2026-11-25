import { stringArguments, textSignature, type Command } from './command';
export const vim: Command = {
  name: 'vim',
  category: 'Workspace',
  usage: 'vim <workspace-path>',
  description: 'Edit a file with Vim bindings.',
  details: ':w saves, :q quits, :q! discards, :wq/:x saves/quits, :run saves/quits/runs.',
  example: 'vim solve.sc',
  signatures: [
    {
      parameterDocs: [{ name: 'path', description: 'Path in the personal workspace.' }],
      ...textSignature(1, 1, true),
      completion: [{ kind: 'path', scope: 'workspace' }],
    },
  ],
  execute(args, system) {
    system.editor.open(stringArguments(args)[0], true);
    return {};
  },
};
