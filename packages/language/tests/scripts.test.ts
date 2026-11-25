import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  generic,
  LanguageSession,
  languageTools,
  list,
  record,
  string,
  valueCommands,
} from '../src/index.js';
import type { LanguageHost, Value } from '../src/index.js';

it('runs a complete script with standard commands and host-resolved libraries', async () => {
  const output: Value[] = [];
  const commands = new Map(valueCommands.map((command) => [command.name, command]));
  const host: LanguageHost = {
    commands: () => [
      ...commands.values(),
      {
        name: 'echo',
        signatures: [{ parameters: [generic], result: generic }],
        autoDisplay: false,
      },
    ],
    invoke: async (name, args, type, context) => {
      if (name === 'echo') {
        output.push(args[0]);
        return args[0];
      }
      return (await commands.get(name)!.execute(args, type, context)).value;
    },
    display: (value) => output.push(value),
    read: (path) => readFileSync(new URL(path), 'utf8'),
    resolveImport: (specifier, source) => new URL(specifier, source).href,
  };
  const source = new URL('./fixtures/control-flow.sc', import.meta.url).href;
  await new LanguageSession(host).execute(host.read(source), { source, mode: 'script' });
  expect(output).toEqual([10, 120, 'sample', 2, ['example-42'], { label: 'parsed', values: [7] }]);
});

it('checks host types and completes supplied values without executing host commands', async () => {
  let invoked = false;
  const host: LanguageHost = {
    types: { Document: record({ title: string }) },
    commands: () => [
      {
        name: 'open',
        signatures: [
          {
            parameters: [string],
            result: list(string),
            completion: [{ kind: 'provider', name: 'document' }],
          },
        ],
      },
    ],
    invoke: async () => {
      invoked = true;
      return [];
    },
    display: () => {},
    read: () => {
      throw new Error('Source loading unavailable.');
    },
  };
  const session = new LanguageSession(host);
  session.analyze('let item: Document = {title: "example"}', 'example.sc', 'script');
  expect(() => session.analyze('let item: File = {}')).toThrow(/Unknown type/);
  expect(() => session.analyze('type Document = string')).toThrow(/Duplicate type/);
  expect(() => session.analyze('let item: Document = {title: 1}')).toThrow();
  const inspect = (source: string) =>
    languageTools(source, 'example.sc', source.length, false, {
      host,
      declarations: session.declarations,
      analyze: (source, path) => session.analyze(source, path, 'script'),
      commands: host.commands(),
      paths: () => [],
      values: (name) =>
        name === 'document' ? [{ value: 'manual', detail: 'document title' }] : [],
    });
  expect(inspect('let item: Doc').completions.map((item) => item.label)).toEqual(['Document']);
  expect(inspect('open man').completions.map((item) => item.label)).toEqual(['manual']);
  expect(
    inspect('let item: Document = {title: "example"}\nopen $item.').completions.map(
      (item) => item.label,
    ),
  ).toEqual(['title']);
  expect(invoked).toBe(false);
});
