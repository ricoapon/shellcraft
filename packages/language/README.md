# Shellcraft language

The `@shellcraft/language` npm workspace contains Shellcraft's Chevrotain parser,
type checker, bounded interpreter, language tools, value commands, and optional
Monaco integration. It has no dependency on the game, React, browser storage, or
the game's virtual filesystem. It is private for now.

## Development

Install dependencies once with `npm ci` at the repository root. The usual root
`dev`, `build`, `test`, and `typecheck` commands include the language package.
Vite uses the package's source entry during development, so edits are watched
without running a separate compiler. Production builds use compiled ESM and
TypeScript declarations, built first through TypeScript project references.

From the repository root, target this package with:

```sh
npm run build --workspace @shellcraft/language
npm run typecheck --workspace @shellcraft/language
npm test --workspace @shellcraft/language
npm run test:watch --workspace @shellcraft/language
```

Run a standalone script, without starting the game:

```sh
npm run language -- packages/language/tests/fixtures/control-flow.sc
```

The console host provides `echo`, the standard value commands, `$args`, and local
declaration-only `.sc` imports relative to the importing source. It has no game
commands. Only the runner reads actual source files; interpreted code has no
access to JavaScript, Node globals, or npm imports. Use the game driver for game
commands and virtual filesystem behavior.

## Embedding

```ts
import { LanguageSession, type LanguageHost } from '@shellcraft/language';

const session = new LanguageSession(host satisfies LanguageHost);
await session.execute(source, { source: 'example.sc', mode: 'script' });
```

The host supplies command signatures and invocation, emitted-value display, and
source reads. Optional `types` declares host-provided named types. Imports require
`resolveImport(specifier, source)`, which resolves and authorizes the requested
source before it is read. Without that capability, imports are disabled.

Shellcraft's game adapter supplies `File` and restricts imports to `/home`.
Neither policy is built into the interpreter. Execution state belongs to the
session and survives changes in the environment supplied by its host.

`languageTools` performs read-only analysis and completion. Its context supplies
path listings and named completion providers. A signature can request a provider
with `{ kind: 'provider', name: 'mission' }`; only the game knows how to supply
those mission values. Path scopes are host-defined identifiers. Tools never
invoke commands to produce suggestions.

`valueCommands` exports pure string/list/JSON/regex command definitions with the
same metadata and typed signatures as host commands. Their execution needs only
arguments and an optional type argument. The game adapts them into its existing
registry, which remains responsible for availability, help, and invocation.

## Monaco

```ts
import * as monaco from 'monaco-editor';
import { registerShellcraftLanguage } from '@shellcraft/language/monaco';

const language = registerShellcraftLanguage(monaco);
language.setInspector(async (source, offset) => inspect(source, offset));
// Call language.dispose() when unloading the integration.
```

The optional entry point registers highlighting, completion, hover, definitions,
signature help, and variable rename. Monaco is supplied by the application; the
main runtime entry does not load it. The application owns editor creation,
workers, themes, keyboard bindings, diagnostics presentation, and source models.
Pass `{ types: ['File'] }` as the second registration argument to highlight
host-provided type names. Shellcraft derives this list from its host type definitions.

## Tests

`tests/language.test.ts` covers syntax, types, execution limits, scopes, imports,
and regex. `tests/scripts.test.ts` runs a complete `.sc` fixture and checks host
types and completion independently of any game environment. `tests/monaco.test.ts`
checks editor service embedding, stale completion responses, and registration cleanup
without loading Monaco. Add reusable
declarations under `tests/fixtures/lib/` and script cases under `tests/fixtures/`.
Game-specific completion and mission integration tests remain under `src/game`.

The language specification remains in `docs/language-spec.md` at the repository
root. No language syntax or save format changes are required by the extraction.
