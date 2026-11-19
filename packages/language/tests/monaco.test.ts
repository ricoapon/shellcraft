import { expect, it, vi } from 'vitest';
import type * as Monaco from 'monaco-editor';
import { registerShellcraftLanguage } from '../src/monaco.js';

it('embeds editor services without loading Monaco and releases their registrations', async () => {
  const disposers: ReturnType<typeof vi.fn>[] = [];
  const registration = () => {
    const dispose = vi.fn();
    disposers.push(dispose);
    return { dispose };
  };
  const languages = {
    getLanguages: () => [{ id: 'shellcraft' }],
    register: vi.fn(),
    setLanguageConfiguration: vi.fn(registration),
    setMonarchTokensProvider: vi.fn((_id: string, _grammar: Monaco.languages.IMonarchLanguage) =>
      registration(),
    ),
    registerCompletionItemProvider: vi.fn((_id, _provider) => registration()),
    registerHoverProvider: vi.fn(registration),
    registerDefinitionProvider: vi.fn(registration),
    registerSignatureHelpProvider: vi.fn(registration),
    registerRenameProvider: vi.fn(registration),
    CompletionItemKind: { Field: 5 },
    CompletionItemInsertTextRule: { InsertAsSnippet: 4 },
  };
  const monaco = {
    languages,
    Range: class {
      constructor(
        public startLineNumber: number,
        public startColumn: number,
        public endLineNumber: number,
        public endColumn: number,
      ) {}
    },
  } as unknown as typeof Monaco;
  const service = registerShellcraftLanguage(monaco, { types: ['Document'] });
  expect(languages.register).not.toHaveBeenCalled();
  expect(languages.setMonarchTokensProvider.mock.calls[0][1].typeKeywords).toContain('Document');
  const provider = languages.registerCompletionItemProvider.mock
    .calls[0][1] as Monaco.languages.CompletionItemProvider;
  let version = 1;
  const model = {
    getValue: () => '$doc.t',
    getVersionId: () => version,
    getOffsetAt: () => 6,
    getPositionAt: (offset: number) => ({ lineNumber: 1, column: offset + 1 }),
    isDisposed: () => false,
  } as unknown as Monaco.editor.ITextModel;
  const position = { lineNumber: 1, column: 7 } as Monaco.Position;
  const context = {} as Monaco.languages.CompletionContext;
  const token = { isCancellationRequested: false } as Monaco.CancellationToken;
  const inspect = vi.fn(async () => ({
    diagnostics: [],
    symbols: [],
    replaceFrom: 5,
    replaceTo: 6,
    completions: [
      { label: 'title', insertText: 'title', detail: 'string', kind: 'field' as const },
    ],
  }));
  service.setInspector(inspect);
  const result = await provider.provideCompletionItems(model, position, context, token);
  expect(result?.suggestions[0]).toMatchObject({ label: 'title', insertText: 'title', kind: 5 });
  expect(inspect).toHaveBeenCalledWith('$doc.t', 6);
  const stale = provider.provideCompletionItems(model, position, context, token);
  version++;
  expect(await stale).toEqual({ suggestions: [] });
  service.dispose();
  service.dispose();
  expect(disposers.every((dispose) => dispose.mock.calls.length === 1)).toBe(true);
  expect(await provider.provideCompletionItems(model, position, context, token)).toEqual({
    suggestions: [],
  });
});
