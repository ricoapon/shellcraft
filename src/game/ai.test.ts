import { expect, it } from 'vitest';
import { GameEngine } from './engine';

it('uses normal command arguments and streams output in command order', async () => {
  const prompts: string[] = [];
  const game = new GameEngine(undefined, 'world', {
    async ask(prompt, terminal) {
      prompts.push(prompt);
      terminal.write('A ');
      terminal.write('reply.\n');
    },
  });
  const prompt = 'What does "hello" mean?\nWould $greeting work here?';
  const chunks: string[] = [];
  const terminal = {
    signal: new AbortController().signal,
    write: (text: string) => chunks.push(text),
  };

  expect((await game.execute('ai prompt')).output).toEqual(['A reply.']);
  const result = await game.execute(
    'echo "before"; ai ' + JSON.stringify(prompt) + '; echo "after"',
    terminal,
  );
  expect(prompts).toEqual(['prompt', prompt]);
  expect(result.output).toEqual(['before', 'A reply.', 'after']);
  expect(chunks).toEqual(['before\n', 'A ', 'reply.\n', 'after\n']);
  expect((await game.execute('ai too many')).error).toBeDefined();
  expect((await game.execute('ai')).output.join()).toContain('Usage: ai <prompt>');
  expect((await game.execute('help ai')).output.join()).toContain('Ctrl+C');
  expect((await game.execute('echo "still working"')).output).toEqual(['still working']);
});
