import { afterEach, expect, it, vi } from 'vitest';
import { askLocalAi } from './client';
import type { AiEvent } from './worker';

class FakeWorker {
  static current: FakeWorker;
  onmessage: ((event: MessageEvent<AiEvent>) => void) | null = null;
  postMessage = vi.fn();
  terminate = vi.fn();

  constructor() {
    FakeWorker.current = this;
  }

  emit(data: AiEvent) {
    this.onmessage?.(new MessageEvent('message', { data }));
  }
}

afterEach(() => vi.unstubAllGlobals());

it('streams text immediately and stops the worker on abort', async () => {
  vi.stubGlobal('Worker', FakeWorker);
  const controller = new AbortController();
  const write = vi.fn();
  const answer = askLocalAi('Show a loop', controller.signal, write);
  const worker = FakeWorker.current;

  expect(worker.postMessage).toHaveBeenCalledWith('Show a loop');
  worker.emit({ kind: 'text', text: 'for ' });
  worker.emit({ kind: 'text', text: 'item' });
  expect(write.mock.calls.slice(-2)).toEqual([['for '], ['item']]);

  controller.abort();
  await expect(answer).rejects.toMatchObject({ name: 'AbortError' });
  expect(worker.terminate).toHaveBeenCalledOnce();
  worker.emit({ kind: 'text', text: 'stale' });
  expect(write).not.toHaveBeenCalledWith('stale');
});
