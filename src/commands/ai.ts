import { nothing, string } from '@shellcraft/language';
import { stringArguments, type Command } from './command';
import { askLocalAi } from './ai/client';

export const ai: Command = {
  name: 'ai',
  category: 'Terminal',
  usage: 'ai <prompt>',
  description: 'Ask a local AI about Shellcraft.',
  details:
    'Pass one string. Put a literal question in double quotes. The first run shows model download progress in a WebGPU browser. Answers stream into the terminal. Press Ctrl+C to stop.',
  example: 'ai "How do I loop over a list in Shellcraft?"',
  signatures: [
    {
      parameters: [string],
      parameterDocs: [{ name: 'prompt', description: 'A question about Shellcraft.' }],
      result: nothing,
      terminalOnly: true,
    },
  ],
  async execute(args, system) {
    const [prompt] = stringArguments(args);
    if (!prompt?.trim()) throw new Error('Usage: ' + ai.usage);
    if (prompt.length > 2_000) throw new Error('AI prompts are limited to 2,000 characters.');
    await askLocalAi(prompt, system.terminal.signal, system.terminal.write);
    return {};
  },
};
