import { expect, it, vi } from 'vitest';
import { askLocalAi } from '../commands/ai/client';
import { GameEngine } from './engine';

vi.mock('../commands/ai/client', () => ({ askLocalAi: vi.fn() }));

it('uses normal command arguments and streams output in command order', async () => {
  const ask = vi.mocked(askLocalAi);
  ask.mockImplementation(async (_prompt, _signal, write) => {
    write('A ');
    write('reply.\n');
  });
  const game = new GameEngine();
  const prompt = 'What does "hello" mean?\nWould $greeting work here?';
  const chunks: string[] = [];
  const terminal = {
    signal: new AbortController().signal,
    write: (text: string) => chunks.push(text),
  };

  expect((await game.execute('ai "How do I loop over a list?"')).output).toEqual(['A reply.']);
  expect((await game.execute('let question = "What is a list?"; ai $question')).output).toEqual([
    'A reply.',
  ]);
  const result = await game.execute(
    'echo "before"; ai ' + JSON.stringify(prompt) + '; echo "after"',
    terminal,
  );
  expect(ask.mock.calls.map(([question]) => question)).toEqual([
    'How do I loop over a list?',
    'What is a list?',
    prompt,
  ]);
  expect(result.output).toEqual(['before', 'A reply.', 'after']);
  expect(chunks).toEqual(['before\n', 'A ', 'reply.\n', 'after\n']);
  expect((await game.execute('ai prompt')).error).toContain('Use double quotes');
  expect((await game.execute('ai "first" "second"')).error).toContain('Usage: ai <prompt>');
  expect((await game.execute('ai " "')).error).toContain('Usage: ai <prompt>');
  expect((await game.execute('ai')).output.join()).toContain('Usage: ai <prompt>');
  expect((await game.execute('help ai')).output.join()).toContain('Ctrl+C');
  expect((await game.execute('echo "still working"')).output).toEqual(['still working']);
});
