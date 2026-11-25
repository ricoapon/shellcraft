import { withPipeline, type ValueCommand } from '../command.js';
import { bool, equal, generic, list, string } from '../../types.js';
import type { Value } from '../../types.js';
const containsCommand: ValueCommand = {
  name: 'contains',
  category: 'Strings & lists',
  examples: [
    { description: 'Search text', source: 'contains "hello world" "world"', expected: [true] },
    { description: 'Test list membership', source: 'contains [1, 2, 3] 2', expected: [true] },
  ],
  usage: 'contains <text|list> <part|element>',
  description: 'Test substring or list membership.',
  details: 'Use $name for variables and double quotes for text. Bare words are not text values.',
  example: 'contains $content "PASSWORD"',
  signatures: [
    {
      parameterDocs: [
        { name: 'text', description: 'Text to search.' },
        { name: 'part', description: 'Case-sensitive substring.' },
      ],
      parameters: [string, string],
      result: bool,
    },
    {
      parameterDocs: [
        { name: 'values', description: 'List to search.' },
        { name: 'element', description: 'Element to compare structurally.' },
      ],
      parameters: [list(generic), generic],
      result: bool,
    },
  ],
  execute: ([value, part]) => ({
    value:
      typeof value === 'string'
        ? value.includes(part as string)
        : (value as Value[]).some((v) => equal(v, part)),
  }),
};
export const contains = withPipeline(containsCommand, 0);
