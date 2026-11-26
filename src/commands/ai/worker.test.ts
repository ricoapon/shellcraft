import { afterEach, expect, it, vi } from 'vitest';
import type { InitProgressCallback } from '@mlc-ai/web-llm';

vi.mock('./context', () => ({ shellcraftContext: () => 'Shellcraft reference' }));
vi.mock('@mlc-ai/web-llm', () => ({
  prebuiltAppConfig: {
    model_list: [{ model_id: 'Qwen2.5-Coder-0.5B-Instruct-q4f16_1-MLC' }],
  },
  async CreateMLCEngine(
    _id: string,
    { initProgressCallback }: { initProgressCallback: InitProgressCallback },
  ) {
    const reports = [
      { text: 'Start to fetch params', progress: 0 },
      { text: 'Fetching param cache[1/8]', progress: 0.12 },
      { text: 'Fetching param cache[2/8]', progress: 0.18 },
      { text: 'Fetching param cache[3/8]', progress: 0.33 },
      { text: 'Fetching param cache[8/8]', progress: 1 },
      { text: 'Loading model from cache[1/8]', progress: 0.12 },
      { text: 'Loading model from cache[8/8]', progress: 1 },
      { text: 'Finish loading', progress: 1 },
    ];
    for (const report of reports) initProgressCallback({ ...report, timeElapsed: 0 });
    return {
      chat: {
        completions: {
          async *create() {
            yield { choices: [{ delta: { content: 'Use for.' } }] };
          },
        },
      },
    };
  },
}));

afterEach(() => vi.unstubAllGlobals());

it('reports download milestones, loading, and readiness before streaming the answer', async () => {
  const postMessage = vi.fn();
  const addEventListener =
    vi.fn<(name: string, listener: (event: MessageEvent<string>) => Promise<void>) => void>();
  vi.stubGlobal('navigator', { gpu: {} });
  vi.stubGlobal('self', {
    addEventListener,
    postMessage,
    location: { origin: 'http://localhost' },
  });
  await import('./worker');

  const [name, receive] = addEventListener.mock.calls[0]!;
  expect(name).toBe('message');
  await receive(new MessageEvent('message', { data: 'How do I loop?' }));

  expect(postMessage.mock.calls.flat()).toEqual([
    { kind: 'text', text: 'Downloading model weights ... 12%\n' },
    { kind: 'text', text: 'Downloading model weights ... 33%\n' },
    { kind: 'text', text: 'Downloading model weights ... 100%\n' },
    { kind: 'text', text: 'Loading model into WebGPU ...\n' },
    { kind: 'text', text: 'Local AI ready.\n' },
    { kind: 'text', text: 'Use for.' },
    { kind: 'done' },
  ]);
});
