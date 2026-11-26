import 'fake-indexeddb/auto';
import { afterAll, expect, it, vi } from 'vitest';
import Dexie from 'dexie';
import type { GameRequest, GameResponse, RequestType } from './protocol';
import { CampaignStorage } from './save';
import { askLocalAi } from '../commands/ai/client';

vi.mock('../commands/ai/client', () => ({ askLocalAi: vi.fn() }));

const responses: GameResponse[] = [];
const worker = {
  onmessage: undefined as undefined | ((event: { data: GameRequest | { cancel: number } }) => void),
  postMessage: (response: GameResponse) => responses.push(response),
};
vi.stubGlobal('self', worker);
let id = 0;
async function request(type: RequestType, payload?: unknown) {
  const next = ++id;
  worker.onmessage!({ data: { id: next, type, payload } });
  const isReply = (r: GameResponse) => r.id === next && r.chunk === undefined;
  await vi.waitFor(() => expect(responses.some(isReply)).toBe(true));
  return responses.find(isReply)!;
}
afterAll(async () => {
  vi.unstubAllGlobals();
  await Dexie.delete('shellcraft');
});
it('updates the map without clearing terminal history and restores only durable state on reload', async () => {
  await import('./worker');
  const boot = await request('init');
  expect(boot.entries?.[0].output.join()).toContain('Welcome to Shellcraft');
  await request('command', 'echo "temporary-history"');
  const moved = await request('command', 'walk right');
  expect(moved.reply?.clearScreen).toBeUndefined();
  expect(moved.entries).toBeUndefined();
  expect(moved.view?.map?.player).toEqual({ x: 5, y: 4 });
  await request('command', 'echo "another-private-command"');
  const exported = await request('export');
  expect(exported.save).not.toHaveProperty('shell');
  expect(JSON.stringify(exported.save)).not.toContain('another-private-command');
  const reload = await request('init');
  expect(reload.entries?.length).toBe(1);
  expect(reload.entries?.[0].output.join()).toContain('Welcome to Shellcraft');
  expect(reload.view?.map?.player).toEqual(moved.view?.map?.player);
  expect(JSON.stringify(reload.entries)).not.toContain('another-private-command');
  expect((await request('import', { bad: true })).ok).toBe(false);
  expect((await request('command', 'walk left')).ok).toBe(true);
}, 15000);
it('streams a running command, cancels it, and accepts the next command', async () => {
  await import('./worker');
  await request('init');
  vi.mocked(askLocalAi).mockImplementationOnce(async (_prompt, signal, write) => {
    write('Partial answer');
    await new Promise<void>((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
  });

  const answer = request('command', 'ai "How do I loop?"');
  const commandId = id;
  await vi.waitFor(() =>
    expect(responses).toContainEqual({
      id: commandId,
      ok: true,
      chunk: 'Partial answer',
    }),
  );
  worker.onmessage!({ data: { cancel: commandId } });
  expect((await answer).reply?.output).toEqual(['Partial answer', '^C']);
  expect((await request('command', 'echo "ready"')).reply?.output).toEqual(['ready']);
}, 15000);
it('resets durable and live state together, preserving the old game if persistence fails', async () => {
  await import('./worker');
  await request('init');
  await request('command', 'edit /home/personal.txt');
  await request('closeEditor', { action: 'save', text: 'my file' });
  await request('command', 'walk left');
  await request('command', 'edit /home/draft.sc');
  await request('editorDraft', 'echo "unsaved"');
  const before = (await request('export')).save!;
  expect(before.position).toEqual({ x: 3, y: 4 });
  const action = await request('command', 'save reset');
  expect(action.reply?.action).toBe('reset');
  expect((await request('export')).save).toEqual(before);
  const failure = vi
    .spyOn(CampaignStorage.prototype, 'save')
    .mockRejectedValueOnce(new Error('disk full'));
  try {
    expect((await request('reset')).error).toContain('existing game is preserved');
    expect((await request('export')).save).toEqual(before);
  } finally {
    failure.mockRestore();
  }
  const reset = await request('reset');
  expect(reset.ok).toBe(true);
  expect(reset.view?.host).toBe('home');
  expect(reset.view?.mission).toBeUndefined();
  expect(reset.view?.map?.player).toEqual({ x: 4, y: 4 });
  expect(reset.view?.settings.editor).toBeUndefined();
  expect(reset.entries?.[0].output.join()).toContain('Welcome to Shellcraft');
  const fresh = (await request('export')).save!;
  expect(fresh.progress.completed).toEqual([]);
  expect(fresh.progress.stars).toEqual({});
  expect(JSON.stringify(fresh)).not.toContain('my file');
  expect(fresh.world.home.filter((entry) => entry.type === 'file')).toEqual([]);
  await request('init');
  expect((await request('export')).save).toEqual(fresh);
}, 15000);
