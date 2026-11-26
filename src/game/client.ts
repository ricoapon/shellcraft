import type { GameResponse, RequestType } from './protocol';
import type { CommandTerminal } from '../commands/system';

export class GameClient {
  private readonly worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  private id = 0;
  private readonly pending = new Map<
    number,
    {
      resolve: (response: GameResponse) => void;
      reject: (error: Error) => void;
      cleanup(): void;
      terminal?: CommandTerminal;
    }
  >();

  constructor(onUpdate: (response: GameResponse) => void) {
    this.worker.onmessage = (event: MessageEvent<GameResponse>) => {
      const response = event.data;
      if (response.chunk !== undefined) {
        this.pending.get(response.id!)?.terminal?.write(response.chunk);
        return;
      }
      onUpdate(response);
      if (response.id !== undefined) {
        const pending = this.pending.get(response.id);
        if (!pending) return;
        pending.cleanup();
        this.pending.delete(response.id);
        if (response.ok) pending.resolve(response);
        else pending.reject(new Error(response.error ?? 'Workstation request failed.'));
      }
    };
    this.worker.onerror = (event) => {
      onUpdate({
        ok: false,
        error: event.message || 'Game worker failed to start. Reload the workstation.',
      });
      for (const pending of this.pending.values()) {
        pending.cleanup();
        pending.reject(new Error('Game worker stopped.'));
      }
      this.pending.clear();
    };
  }

  request(type: RequestType, payload?: unknown, terminal?: CommandTerminal): Promise<GameResponse> {
    terminal?.signal.throwIfAborted();
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const cancel = () => this.worker.postMessage({ cancel: id });
      const timer = terminal
        ? undefined
        : setTimeout(() => {
            this.pending.delete(id);
            reject(
              new Error(
                'Workstation request timed out. Reload the page to recover your last save.',
              ),
            );
          }, 20_000);
      this.pending.set(id, {
        resolve,
        reject,
        terminal,
        cleanup() {
          clearTimeout(timer);
          terminal?.signal.removeEventListener('abort', cancel);
        },
      });
      this.worker.postMessage({ id, type, payload });
      terminal?.signal.addEventListener('abort', cancel, { once: true });
    });
  }

  dispose(): void {
    this.worker.terminate();
    for (const pending of this.pending.values()) {
      pending.cleanup();
      pending.reject(new Error('Workstation closed.'));
    }
    this.pending.clear();
  }
}
