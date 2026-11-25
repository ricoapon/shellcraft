import { withPipeline, type ValueCommand } from '../command.js';
import { list, number, string } from '../../types.js';
import { matchText } from '../../regex.js';
const matchCommand: ValueCommand = {
  name: 'match',
  category: 'Strings',
  examples: [
    {
      description: 'Extract a capture group',
      source: 'match "release=(r[0-9]+)" "release=r42" 1',
      expected: [['r42']],
    },
    {
      description: 'Get all complete matches',
      source: 'match "[0-9]+" "a12 b34"',
      expected: [['12', '34']],
    },
  ],
  usage: 'match <pattern> <text> [group]',
  description: 'Find regex matches.',
  details:
    'Uses RE2JS with RE2 syntax: https://github.com/google/re2/wiki/Syntax . Returns a list in match order. Omit group or use 0 for full matches; 1, 2, etc. select capture groups. No matches returns []; an unmatched optional group returns an empty string. Group must be an existing non-negative integer. No lookaround or backreferences.',
  example: 'match "release=(r[0-9]+)" "release=r42" 1',
  signatures: [
    {
      parameterDocs: [
        {
          name: 'pattern',
          description: 'RE2 regular expression. Double backslashes inside string literals.',
        },
        { name: 'text', description: 'Text to search for non-overlapping matches.' },
        {
          name: 'group',
          description: 'Capture group to return; defaults to 0 for the full match.',
        },
      ],
      parameters: [string, string, number],
      minimum: 2,
      result: list(string),
    },
  ],
  execute: ([pattern, text, group]) => ({
    value: matchText(pattern as string, text as string, group as number | undefined),
  }),
};
export const match = withPipeline(matchCommand, 1);
