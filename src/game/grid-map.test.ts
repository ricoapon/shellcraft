import { expect, it } from 'vitest';
import { GridMap } from './grid-map';
import { GameEngine } from './engine';
import { validateGameSave } from './save';

it('loads rectangular maps with a spawn and rejects moves through walls or off an edge', () => {
  const map = new GridMap(['@.#', '...']);
  expect(() => map.walk('up')).toThrow('edge');
  map.walk('right');
  expect(() => map.walk('right')).toThrow('wall');
  expect(map.view()).toEqual({ tiles: ['..#', '...'], player: { x: 1, y: 0 } });
  for (const layout of [[], ['@.', '.'], ['..'], ['@@'], ['@x']]) {
    expect(() => new GridMap(layout)).toThrow();
  }
});

it('walks through the same command in the terminal and scripts and restores the position', async () => {
  const game = new GameEngine();
  const start = game.view().map!.player;
  expect((await game.execute('walk up')).error).toBeUndefined();
  game.world.home.filesystem.writeFile('/home/walking.sc', 'for step in [1, 2] { walk right }');
  expect((await game.execute('run /home/walking.sc')).error).toBeUndefined();
  const position = { x: start.x + 2, y: start.y - 1 };
  expect(game.view().map!.player).toEqual(position);
  expect(new GameEngine(validateGameSave(game.snapshot())).view().map!.player).toEqual(position);
  expect(() => validateGameSave({ ...game.snapshot(), position: { x: 0, y: 0 } })).toThrow(
    'damaged Shellcraft save',
  );
  expect((await game.execute('walk diagonal')).error).toContain('Usage: walk');
  expect(game.view().map!.player).toEqual(position);
  expect(
    game.languageTools('walk u', '<terminal>', 6, true).completions.map((c) => c.label),
  ).toContain('up');
});

it('keeps older workspace files available while booting into the square', async () => {
  const original = new GameEngine(undefined, 'campaign');
  await original.execute('write /home/kept.sc "echo 42"');
  await original.execute('mission start files-1');
  const game = new GameEngine(validateGameSave(original.snapshot()));
  expect(game.view().map!.player).toEqual(new GameEngine().view().map!.player);
  expect(game.view().mission).toBeUndefined();
  expect((await game.execute('run /home/kept.sc')).values).toEqual([42]);
  const help = (await game.execute('help')).output.join('\n');
  expect(help).toContain('walk');
  for (const name of ['cd', 'pwd', 'cat', 'ssh', 'mission', 'action']) {
    expect((await game.execute(name)).error).toContain('Unknown command');
  }
});

it('opens and runs scripts by name from anywhere on the map', async () => {
  const game = new GameEngine();
  expect((await game.execute('ls')).values).toEqual([[]]);
  expect((await game.execute('edit route.sc')).error).toBeUndefined();
  expect(game.settings.editor?.path).toBe('/home/route.sc');
  expect(game.settings.editor?.draft).toBe('');
  await game.closeEditor('save', 'walk right');

  await game.execute('walk up');
  expect((await game.execute('ls')).values?.[0]).toContain('route.sc');
  expect(
    game.languageTools('run rou', '<terminal>', 7, true).completions.map((c) => c.label),
  ).toContain('route.sc');
  expect((await game.execute('run route.sc')).error).toBeUndefined();
  expect(game.view().map?.player).toEqual({ x: 5, y: 3 });

  expect((await game.execute('vim route.sc')).error).toBeUndefined();
  expect(game.settings.editor?.saved).toBe('walk right');
  await game.closeEditor('discard');
  game.world.home.filesystem.writeFile('/home/helpers.sc', 'def answer [] -> number { return 42 }');
  expect((await game.execute('use helpers.sc; echo (answer)')).values).toEqual([42]);
});

it('browses existing folders without changing where script names resolve', async () => {
  const game = new GameEngine();
  game.world.home.filesystem.mkdir('/home/lib');
  game.world.home.filesystem.writeFile('/home/lib/helpers.sc', 'echo 42');
  expect((await game.execute('ls')).values?.[0]).toContain('lib/');
  expect(
    game.languageTools('ls li', '<terminal>', 5, true).completions.map((c) => c.label),
  ).toEqual(['lib/']);
  expect((await game.execute('ls lib')).values).toEqual([['helpers.sc']]);
  expect((await game.execute('ls /')).error).toContain('inside your script workspace');
  expect((await game.execute('ls lib extra')).error).toContain('Usage: ls');
  expect((await game.execute('run lib/helpers.sc')).values).toEqual([42]);
});
