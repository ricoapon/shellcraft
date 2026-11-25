import { withPipeline, type ValueCommand } from '../command.js';
import { generic, string, validateValue } from '../../types.js';
const fromJsonCommand: ValueCommand = {
  name: 'from-json',
  category: 'JSON',
  examples: [
    {
      description: 'Parse a typed record',
      source: 'type Note = {title: string}\nfrom-json<Note> "{\\"title\\":\\"archive\\"}"',
      expected: [{ title: 'archive' }],
    },
  ],
  usage: 'from-json<Type> <text>',
  description: 'Parse typed JSON.',
  signatures: [
    {
      parameterDocs: [
        {
          name: 'text',
          description: 'JSON text to validate against the supplied type argument.',
        },
      ],
      parameters: [string],
      result: generic,
      typeParameter: true,
    },
  ],
  execute: ([text], type) => ({ value: validateValue(JSON.parse(text as string), type!) }),
};
export const fromJson = withPipeline(fromJsonCommand, 0);
