import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { formatValue, generic, LanguageSession, valueCommands } from '../dist/index.js';

// A console host for language experiments. The game supplies its own host and registry.
const [file, ...args] = process.argv.slice(2);
if (!file) {
  console.error('Usage: npm run language -- <script.sc> [args...]');
  process.exitCode = 1;
} else {
  const display = (value) => console.log(formatValue(value));
  const commands = new Map(
    [
      ...valueCommands,
      {
        name: 'echo',
        autoDisplay: false,
        signatures: [{ parameters: [generic], result: generic }],
        execute: ([value]) => {
          display(value);
          return { value };
        },
      },
    ].map((command) => [command.name, command]),
  );
  const host = {
    commands: () => [...commands.values()],
    invoke: async (name, values, type, context) => {
      const command = commands.get(name);
      if (!command) throw new Error('Unknown command: ' + name);
      return (await command.execute(values, type, context)).value;
    },
    display,
    resolveImport: (specifier, source) => {
      const target = new URL(specifier, source);
      if (target.protocol !== 'file:') throw new Error('Only local source imports are supported.');
      return target.href;
    },
    read: (source) => readFileSync(new URL(source), 'utf8'),
  };
  try {
    const source = pathToFileURL(resolve(file)).href;
    await new LanguageSession(host).execute(host.read(source), { source, mode: 'script', args });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
