import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { builtinCommands } from '../src/commands';
import { GameEngine } from '../src/game/engine';
import { commandPage, referenceData, signatureText } from '../scripts/docs/reference';
import { generic, LanguageSession, valueCommands } from '@shellcraft/language';
import type { LanguageHost, Value } from '@shellcraft/language';

it('generates a separate page for every registered command with complete argument metadata', () => {
  const { pages, navigation } = referenceData();
  const standard = new Set(valueCommands.map((command) => command.name));
  for (const command of builtinCommands) {
    const section = standard.has(command.name) ? 'library' : 'commands';
    expect(pages[`${section}/${command.name}.md`]).toContain(command.description);
    expect(command.category, command.name).toBeTruthy();
    for (const signature of command.signatures) {
      expect(
        signature.parameterDocs?.length ?? 0,
        `${command.name} ${(signature.prefix ?? []).join(' ')}`,
      ).toBe(signature.parameters.length);
      expect(
        signature.parameterDocs?.every((parameter) => parameter.name && parameter.description) ??
          true,
      ).toBe(true);
    }
  }
  expect(Object.keys(pages)).toHaveLength(builtinCommands.length + 2);
  expect(navigation.library.flatMap((group) => group.items).map((item) => item.text)).toContain(
    'match',
  );
  expect(
    navigation.commands.flatMap((group) => group.items).map((item) => item.text),
  ).not.toContain('match');
  expect(pages['commands/index.md']).toContain('walk');
  const match = valueCommands.find((command) => command.name === 'match')!;
  expect(signatureText(match, match.signatures[0])).toContain('[group: number]');
  const save = builtinCommands.find((command) => command.name === 'save')!;
  expect(commandPage(save, 'commands')).toContain('Terminal only');
  expect(pages['commands/walk.md']).toContain('walk <direction: string>');
});

describe('generated command examples', () => {
  for (const command of builtinCommands) {
    for (const example of command.examples ?? []) {
      it(`${command.name}: ${example.description}`, async () => {
        const game = new GameEngine();
        try {
          if (example.setup) expect((await game.execute(example.setup)).error).toBeUndefined();
          const result = await game.execute(example.source);
          expect(result.error).toBeUndefined();
          if (example.expected) expect(result.values).toEqual(example.expected);
        } finally {
          game.dispose();
        }
      });
    }
  }
});

const directory = new URL('../docs/site/', import.meta.url);
for (const section of ['language', 'game']) {
  for (const file of readdirSync(new URL(section + '/', directory)).filter((file) =>
    file.endsWith('.md'),
  )) {
    const path = new URL(`${section}/${file}`, directory);
    const markdown = readFileSync(path, 'utf8');
    const programs = [...markdown.matchAll(/^```sc\r?\n([\s\S]*?)^```/gm)];
    if (!programs.length) continue;
    describe(`${section}/${file}`, () => {
      for (const [index, program] of programs.entries()) {
        it(`runs example ${index + 1} without errors`, async () => {
          if (section === 'game') {
            const game = new GameEngine();
            try {
              expect((await game.execute(program[1])).error).toBeUndefined();
            } finally {
              game.dispose();
            }
          } else {
            const commands = new Map(valueCommands.map((command) => [command.name, command]));
            const host: LanguageHost = {
              commands: () => [
                ...valueCommands,
                {
                  name: 'echo',
                  signatures: [{ parameters: [generic], result: generic }],
                  autoDisplay: false,
                },
              ],
              invoke: async (name, args, type, context) =>
                name === 'echo'
                  ? args[0]
                  : (await commands.get(name)!.execute(args, type, context)).value,
              display: (_value: Value) => {},
              read: () => {
                throw new Error('Imports require a host.');
              },
            };
            await new LanguageSession(host).execute(program[1], {
              source: fileURLToPath(path),
              mode: 'script',
            });
          }
        });
      }
    });
  }
}
