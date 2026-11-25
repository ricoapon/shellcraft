import { nothing, string } from '@shellcraft/language';
import { stringArguments, type Command } from './command';

// The rest of an interactive ai submission is prose, including quotes and newlines.
export function readAiPrompt(input: string): string | undefined {
  const prefix = /^\s*ai(?=\s|$)/.exec(input);
  return prefix ? input.slice(prefix[0].length).trim() : undefined;
}

export const ai: Command = {
  name: 'ai',
  category: 'Terminal',
  usage: 'ai <prompt>',
  description: 'Ask a local AI about Shellcraft.',
  details:
    'Type your question as plain text. The first run shows model download progress in a WebGPU browser. Answers stream into the terminal. Press Ctrl+C to stop.',
  example: 'ai How do I loop over a list in Shellcraft?',
  signatures: [
    {
      parameters: [string],
      parameterDocs: [{ name: 'prompt', description: 'A question about Shellcraft.' }],
      result: nothing,
      terminalOnly: true,
    },
  ],
  execute(args) {
    const [prompt] = stringArguments(args);
    if (!prompt?.trim()) throw new Error('Usage: ' + ai.usage);
    if (prompt.length > 2_000) throw new Error('AI prompts are limited to 2,000 characters.');
    return { aiPrompt: prompt };
  },
};
