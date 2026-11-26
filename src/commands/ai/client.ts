import type { AiEvent } from './worker';

let modelWorker: Worker | undefined;

export function askLocalAi(
  prompt: string,
  signal: AbortSignal,
  write: (text: string) => void,
): Promise<void> {
  signal.throwIfAborted();
  if (typeof Worker === 'undefined') throw new Error('Local AI is available in the browser.');
  if (!modelWorker) {
    write('Loading local AI (first use downloads model files). Press Ctrl+C to stop.\n');
    modelWorker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  }
  const worker = modelWorker;
  return new Promise((resolve, reject) => {
    function finish(error?: unknown) {
      signal.removeEventListener('abort', abort);
      worker.onmessage = null;
      worker.onerror = null;
      if (error !== undefined) {
        worker.terminate();
        modelWorker = undefined;
        reject(error);
      } else resolve();
    }

    function abort() {
      finish(signal.reason);
    }

    signal.addEventListener('abort', abort, { once: true });
    worker.onerror = (event) =>
      finish(new Error(event.message || 'Local AI worker failed to load.'));
    worker.onmessage = ({ data }: MessageEvent<AiEvent>) => {
      if (data.kind === 'text') {
        try {
          write(data.text);
        } catch (error) {
          finish(error);
        }
      } else if (data.kind === 'error') finish(new Error(data.message));
      else finish();
    };
    worker.postMessage(prompt);
  });
}
