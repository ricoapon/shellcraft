import type { ValueCommand } from '../command.js';
import { generic, list } from '../../types.js';
import type { Type, Value } from '../../types.js';

function pathParts(path: string | number | undefined): (string | number)[] {
  if (typeof path === 'number' && Number.isSafeInteger(path) && path >= 0) return [path];
  if (typeof path === 'string' && path.length && path.split('.').every(Boolean))
    return path
      .split('.')
      .map((part) =>
        /^\d+$/.test(part) && Number.isSafeInteger(Number(part)) ? Number(part) : part,
      );
  throw new Error('get requires a literal field path or non-negative integer index.');
}

export function fieldType(input: Type, key: string): Type {
  if (input.kind === 'record' && Object.hasOwn(input.fields, key)) return input.fields[key];
  throw new Error('Unknown record field: ' + key + '.');
}

function pathType(input: Type, path: readonly (string | number)[], offset = 0): Type {
  if (offset === path.length) return input;
  const part = path[offset];
  if (input.kind === 'list')
    return typeof part === 'number'
      ? pathType(input.element, path, offset + 1)
      : list(pathType(input.element, path, offset));
  if (typeof part === 'string') return pathType(fieldType(input, part), path, offset + 1);
  throw new Error('A numeric path component requires a list.');
}

function extract(input: Value, path: readonly (string | number)[], offset = 0): Value {
  if (offset === path.length) return input;
  const part = path[offset];
  if (Array.isArray(input)) {
    if (typeof part === 'string') return input.map((item) => extract(item, path, offset));
    if (part >= input.length) throw new Error('List index out of range.');
    return extract(input[part], path, offset + 1);
  }
  return extract((input as Record<string, Value>)[part], path, offset + 1);
}

export const get: ValueCommand = {
  name: 'get',
  category: 'Records & lists',
  description: 'Extract a field, column, or indexed value.',
  usage: '<value> | get <field-path|index>',
  details:
    'Use a literal path such as owner.name or a non-negative index. A field path over a list returns the field from each row.',
  signatures: [
    {
      input: generic,
      parameters: [{ kind: 'variable', name: 'Path' }],
      parameterDocs: [{ name: 'path', description: 'Field path or non-negative list index.' }],
      bareWords: true,
      result: generic,
      resolveResult: (input, [path]) => pathType(input, pathParts(path)),
    },
  ],
  examples: [
    {
      description: 'Extract a column',
      source: '[{name: "Ada"}, {name: "Bo"}] | get name',
      expected: [['Ada', 'Bo']],
    },
  ],
  execute([path], _type, context) {
    if (context?.input === undefined) throw new Error('get requires pipeline input.');
    return { value: extract(context.input, pathParts(path as string | number)) };
  },
};
