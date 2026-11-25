import type { ValueCommand } from '../command.js';
import { generic, list, record, string } from '../../types.js';
import type { Value } from '../../types.js';
import { fieldType } from './get.js';

export const select: ValueCommand = {
  name: 'select',
  category: 'Records & lists',
  description: 'Keep only the named fields in a record or in every row.',
  usage: '<record|rows> | select <field> [fields...]',
  signatures: [
    {
      input: generic,
      parameters: [string],
      parameterDocs: [{ name: 'field', description: 'First literal field name to keep.' }],
      rest: string,
      restName: 'fields',
      bareWords: true,
      result: generic,
      resolveResult(input, names) {
        const row = input.kind === 'list' ? input.element : input;
        const projected = record(
          Object.fromEntries(
            names.map((key) => {
              if (typeof key !== 'string') throw new Error('select requires literal field names.');
              return [key, fieldType(row, key)];
            }),
          ),
        );
        return input.kind === 'list' ? list(projected) : projected;
      },
    },
  ],
  examples: [
    {
      description: 'Keep a column and its row structure',
      source: '[{name: "Ada", score: 9}] | select name',
      expected: [[{ name: 'Ada' }]],
    },
  ],
  execute(args, _type, context) {
    if (context?.input === undefined) throw new Error('select requires pipeline input.');
    const { input } = context;
    const project = (row: Value) =>
      Object.fromEntries(
        args.map((arg) => {
          const key = arg as string;
          return [key, (row as Record<string, Value>)[key]];
        }),
      );
    return { value: Array.isArray(input) ? input.map(project) : project(input) };
  },
};
