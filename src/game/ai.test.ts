import { expect, it } from 'vitest';
import { GameEngine } from './engine';

it('routes raw prose through the registered ai command without interpreting snippets', async () => {
  const game = new GameEngine();
  const prompt = 'What does "hello" mean?\nWould $greeting work here?';

  expect(await game.execute('ai ' + prompt)).toMatchObject({ aiPrompt: prompt, output: [] });
  expect((await game.execute('ai')).output.join()).toContain('Usage: ai <prompt>');
  expect((await game.execute('help ai')).output.join()).toContain('Ctrl+C');
  expect((await game.execute('echo "still working"')).output).toEqual(['still working']);
});
