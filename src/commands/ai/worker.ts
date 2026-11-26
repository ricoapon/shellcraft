import type { MLCEngine } from '@mlc-ai/web-llm';

const model = 'Qwen2.5-Coder-0.5B-Instruct-q4f16_1-MLC';
let engine: MLCEngine | undefined;

export type AiEvent =
  { kind: 'text'; text: string } | { kind: 'done' } | { kind: 'error'; message: string };

function post(event: AiEvent) {
  self.postMessage(event);
}

self.addEventListener('message', async (event: MessageEvent<string>) => {
  try {
    if (!('gpu' in navigator) || !navigator.gpu)
      throw new Error(
        'WebGPU is unavailable. Open Shellcraft over HTTPS or localhost in a WebGPU browser.',
      );
    const [{ CreateMLCEngine, prebuiltAppConfig }, { shellcraftContext }] = await Promise.all([
      import('@mlc-ai/web-llm'),
      import('./context'),
    ]);
    if (!engine) {
      const record = prebuiltAppConfig.model_list.find(({ model_id }) => model_id === model);
      if (!record) throw new Error('The local AI model is missing from the WebLLM catalog.');
      const selfHosted = import.meta.env.VITE_AI_SELF_HOSTED === '1';
      const base = new URL(import.meta.env.BASE_URL + 'ai-model/', self.location.origin);
      let downloadMilestone = -1;
      let loadingWeights = false;
      engine = await CreateMLCEngine(model, {
        initProgressCallback({ progress, text }) {
          // WebLLM resets the percentage when it starts loading weights into the GPU.
          if (text.startsWith('Fetching param cache[') && Number.isFinite(progress)) {
            const percent = Math.floor(progress * 100);
            const milestone = Math.floor(percent / 20);
            if (milestone <= downloadMilestone) return;
            downloadMilestone = milestone;
            post({ kind: 'text', text: 'Downloading model weights ... ' + percent + '%\n' });
          } else if (text.startsWith('Loading model from cache[') && !loadingWeights) {
            loadingWeights = true;
            post({ kind: 'text', text: 'Loading model into WebGPU ...\n' });
          }
        },
        appConfig: {
          ...prebuiltAppConfig,
          model_list: [
            selfHosted
              ? {
                  ...record,
                  model: new URL('resolve/main/', base).href,
                  model_lib: new URL('model.wasm', base).href,
                }
              : record,
          ],
        },
      });
      post({ kind: 'text', text: 'Local AI ready.\n' });
    }
    const chunks = await engine.chat.completions.create({
      messages: [
        { role: 'system', content: shellcraftContext(event.data) },
        { role: 'user', content: event.data },
      ],
      stream: true,
      temperature: 0.2,
      max_tokens: 384,
    });
    for await (const chunk of chunks) {
      const text = chunk.choices[0]?.delta.content;
      if (text) post({ kind: 'text', text });
    }
    post({ kind: 'done' });
  } catch (error) {
    post({ kind: 'error', message: error instanceof Error ? error.message : String(error) });
  }
});
