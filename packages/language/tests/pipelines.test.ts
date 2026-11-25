import { expect, it } from 'vitest';
import { LanguageSession } from '../src/interpreter.js';
import { isIncomplete } from '../src/syntax.js';
import { languageTools } from '../src/tools.js';
import { valueCommands } from '../src/commands/values/index.js';
import { nothing, string } from '../src/types.js';
import type { LanguageHost, Value } from '../src/types.js';

function fixture() {
  const output: Value[] = [];
  const calls: string[] = [];
  const commands = new Map(valueCommands.map((command) => [command.name, command]));
  const library = `type Entry = {score: number}
def qualifies [minimum: number]: Entry -> bool {
  123
  if $minimum < 0 { return false }
  $in.score >= $minimum
}`;
  const host: LanguageHost = {
    commands: () => [
      ...valueCommands,
      { name: 'source', signatures: [{ parameters: [], result: string }] },
      { name: 'effect', signatures: [{ parameters: [], result: nothing }] },
      { name: 'broken', signatures: [{ parameters: [], result: string }] },
    ],
    async invoke(name, args, type, context) {
      calls.push(name);
      if (name === 'source') return '  hello  ';
      if (name === 'effect') return;
      if (name === 'broken') return 123;
      return (await commands.get(name)!.execute(args, type, context)).value;
    },
    resolveImport: (name) => name,
    read: () => library,
    display: (value) => output.push(value),
  };
  const session = new LanguageSession(host);
  return { session, host, output, calls };
}

it('pipes structured input into imported custom commands and captures a single value', async () => {
  const { session, output, calls } = fixture();
  await session.execute(
    `use entry.sc
let result = (
  "{\\"score\\":9}"
  | from-json<Entry> |
    qualifies 5
)
$result
source | trim | contains "ell"
"a|b" | count`,
    { mode: 'script' },
  );
  expect(output).toEqual([true, true, 3]);
  expect(calls).toEqual(['from-json', 'source', 'trim', 'contains', 'count']);
  expect(isIncomplete('source |')).toBe(true);
});

it('rejects incompatible or void stages before effects and checks native results', async () => {
  const { session, calls } = fixture();
  await expect(session.execute('effect; 42 | trim')).rejects.toThrow(
    /Expected string pipeline input/,
  );
  await expect(session.execute('effect | trim')).rejects.toThrow(/Cannot pipe a void result/);
  await expect(session.execute('trim')).rejects.toThrow(/Invalid arguments/);
  expect(calls).toEqual([]);
  await expect(session.execute('broken | trim')).rejects.toThrow(/outside its declared type/);
  expect(calls).toEqual(['broken']);
});

it('handles ascending, descending, and empty ranges within existing limits', async () => {
  const { session, output } = fixture();
  await session.execute(`let end = 3
for i in -1..<$end { $i }
3..1
0..<0 | count
1.0..2.0
use folder/../entry.sc`);
  expect(output).toEqual([-1, 0, 1, 2, [3, 2, 1], 0, [1, 2]]);
  await expect(session.execute('1.25..4')).rejects.toThrow(/safe integers/);
  await expect(session.execute('0..10000')).rejects.toThrow(/list size limit/);
  await expect(session.execute('0..10', { steps: 5 })).rejects.toThrow(/Execution limit/);
});

it('filters, maps, and projects typed rows, including empty outputs', async () => {
  const { session, output } = fixture();
  await session.execute(`let minimum = 4
let rows = [{name: "Ada", score: 9, extra: true}, {name: "Bo", score: 3}]
$rows | where {|row| $row.score >= $minimum}
      | each {|row| if $row.score > 5 { {name: $row.name} } else { {name: "other"} }}
      | get name
$rows | where {|row| $row.score < 0} | select name | get name
let quoted = {"display.name": "Ada"}
$quoted["display.name"]`);
  expect(output).toEqual([['Ada'], [], 'Ada']);
  await expect(session.execute('$rows | where {|row| $row.score}')).rejects.toThrow(
    /Expected bool/,
  );
  await expect(session.execute('$rows | get unknown')).rejects.toThrow(/Unknown record field/);
  await expect(
    session.execute('mut limit = 1; $rows | each {|row| $row.score + $limit}'),
  ).rejects.toThrow(/Unknown variable/);
});

it('reports nested JSON type failures with the pipeline stage location', async () => {
  const { session } = fixture();
  await expect(
    session.execute(
      `"[{\\"score\\":3},{\\"score\\":\\"low\\"}]"
  | from-json<list<{score: number}>>`,
      { source: 'decode.sc' },
    ),
  ).rejects.toThrow(/decode\.sc:2:5: Expected number at \[1\]\.score, got string/);
});

it('completes only compatible stages and suggests fields in incomplete callbacks', () => {
  const { session, host, calls } = fixture();
  const inspect = (source: string) =>
    languageTools(source, 'editor.sc', source.length, false, {
      host,
      analyze: (text, path, _terminal, recoverTypes) =>
        session.analyze(text, path, 'script', recoverTypes),
      declarations: session.declarations,
      commands: valueCommands,
      paths: () => [],
    });
  const afterPipe = inspect('"hi" |').completions.map((item) => item.label);
  expect(afterPipe).toContain('trim');
  expect(afterPipe).not.toContain('each');
  expect(inspect('use entry.sc\n{score: 9} | qua').completions.map((item) => item.label)).toEqual([
    'qualifies',
  ]);
  expect(
    inspect('[{score: 5}] | where {|row| $row.').completions.map((item) => item.label),
  ).toEqual(['score']);
  expect(calls).toEqual([]);
});
