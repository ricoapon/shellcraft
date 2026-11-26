# Shellcraft

Explore a map with a terminal, then turn familiar walks into programs.

## Run

Use Node.js 24 LTS or newer.

```sh
npm ci
npm run dev
```

The map stays above the terminal. Try `walk up`, `walk down`, `walk left`, or `walk right`. The initial world is a small square with walkable ground and walls.

## One language, shell and scripts

The `$` prompt and saved `.sc` files use the same statically typed language. Ordinary text requires double quotes; single-quoted strings are rejected. Variables use `$name`. Declared paths and command identifiers keep shell shorthand, so `edit route.sc` and `walk up` work without quotes:

```text
for direction in ["up", "right", "down", "left"] {
  walk $direction
}
```

Commands return structured values. Uncaptured values are rendered; assignment and nested calls preserve their types. Variables infer types; functions require typed signatures. String/list operations are ordinary commands, not methods. There are no pipes or JavaScript execution.

Use `ls` to see your files, `edit route.sc` to open a script, and `run route.sc` to run it. The same personal script workspace is available from anywhere on the map. Use `use lib.sc` to import a declaration-only library. Interactive variables/functions persist in memory; each script gets a fresh scope. Walking from a script updates the same map as walking from the prompt.

The editor provides highlighting, completion, diagnostics, hover, signatures, variable rename and definition links. Normal editing uses Ctrl+S to save/exit, Ctrl+Q to discard, Ctrl+Enter to save/exit/run. Vim uses :w, :q, :q!, :wq/:x and :run. The terminal supports multiline input and syntax highlighting. Invalid command arguments show the error and command help together. Completion runs only when you press Tab: a unique match is inserted with a trailing space (directories keep / so you can continue the path), and ambiguous matches extend to their longest shared prefix. If the input cannot be extended, press Tab twice to print the possible matches, then type more to choose one. No terminal popup appears. Up/Down browse submitted commands; Down past the newest command restores your unfinished input and caret. History is temporary and clears on reload. Enter submits the source. Terminal and editor completion share commands, subcommands, variables, types, fields, and argument suggestions, including quoted paths at the caret. Tab completes directions after `walk`. The editor commands complete personal workspace paths, and `use` resolves module paths relative to the source file.

See [language specification](docs/language-spec.md) and `guide` for syntax and small examples.

## Local AI prototype

Type `ai "How do I loop over a list in Shellcraft?"` in the browser terminal.
WebLLM runs the 4-bit Qwen2.5-Coder 0.5B Instruct model in a Web Worker. The
first request downloads roughly 290 MB of model files plus the inference
runtime. WebLLM caches model files in the browser. Use HTTPS or localhost with
WebGPU and 16-bit shader support. Prompts and inference stay on the device.

By default, WebLLM downloads the [model files](https://huggingface.co/mlc-ai/Qwen2.5-Coder-0.5B-Instruct-q4f16_1-MLC/tree/main)
from Hugging Face and the [compiled WebGPU Wasm module](https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models/v0_2_87/base/Qwen2-0.5B-Instruct-q4f16_1_cs1k-webgpu.wasm)
from GitHub. To serve an approved copy from the game's own origin, set
`VITE_AI_SELF_HOSTED=1` before starting Vite or building the site. Put the
model repository files under `public/ai-model/resolve/main/`, preserving
their names, and save the matching Wasm module as `public/ai-model/model.wasm`.
Vite serves that directory in development and copies it into the production
build. The prototype runs in the browser without an Ollama installation.

Each question gets the language quick tour and up to two relevant excerpts
from the Shellcraft docs, selected by keyword. Treat the streamed answer as
text you can inspect. Press Ctrl+C to stop loading or generation and keep
any output already displayed.

## Workspace and persistence

The `edit`, `vim`, `run`, and `use` commands access your personal `/home` notebook.

IndexedDB saves files, your map position, and editor drafts. Terminal output, history, and interpreter bindings are never saved. Use one tab per origin and `save export/import` for backups. `save` shows save help. `save reset` asks for confirmation, then permanently removes workspace files, progress, and drafts, and starts you at the center of the square with an empty workspace. Export a backup first. Other startup and migration operations preserve existing player files, including legacy JavaScript.

## Implementation

- `packages/language/`: independent `@shellcraft/language` workspace with the grammar, type checker, interpreter, generic tools, value commands, and optional Monaco integration.
- `src/commands/`: game commands, one registry, and the `CommandSystem` backend boundary.
- `src/core/language.ts`: workspace import policy and game-provided types.
- `src/core/`: virtual filesystem, navigation, and persistent-in-memory REPL.
- `src/content/square.ts`: the initial ASCII map. Use `#` for walls, `.` for floor, and one `@` for the spawn.
- `src/game/`: map movement, worker, and saves.
- `src/ui/`: xterm and Monaco/Vim workstation.
- `tests/fixtures/`: complete solvers, never installed in player workspaces.

`match <pattern> <text> [group]` returns a list of strings. Omit group (or use 0) for whole matches; use 1 for the first capture group. For example, `match "release=(r[0-9]+)" "release=r42" 1` returns `["r42"]`.

Regex matching uses **[RE2JS](https://github.com/le0pard/re2js)** with [RE2 syntax](https://github.com/google/re2/wiki/Syntax). Package versions are locked in package-lock.json. The game has no application server; player programs cannot access real files, networks, browser/Node globals, or npm packages.

## Browser-free testing

Run `npm --silent run game -- --json -c "walk up" -c "walk right"` for structured responses from the real game without a browser. Use `--jsonl` for a persistent AI/tool session, `--script` for local source, and `--state` only when an explicit test save is wanted. See [testing guide](docs/testing.md).

## Language package

The language is a private npm workspace in this repository. Root `npm ci`, `npm run dev`, `npm run build`, `npm test`, and `npm run typecheck` still handle the whole project. Development watches language source directly; production builds compile the package before the game.

Use `npm test --workspace @shellcraft/language` for independent language tests, or `npm run language -- packages/language/tests/fixtures/control-flow.sc` to run a local script without a game session. See the [language package guide](packages/language/README.md) for its host interface, Monaco entry point, and script fixtures.

## Checks

```sh
npm test
npm run typecheck
npm run build
npm run format:check
```

## GitHub Pages deployment

In the repository's Settings > Pages, select **GitHub Actions** as the build source once. Pushes to main then run .github/workflows/build-and-deploy-to-gh-pages.yml: npm ci, formatting, the full test suite, and the production build (including TypeScript checks). Only a successful build is uploaded from dist and deployed. It uses Node.js 24 and GitHub's Pages artifact/deployment actions; no personal access token or gh-pages branch is needed.

The workflow reads the configured Pages base path, so project assets work under /shellcraft/ and custom-domain sites can use /. For a local project-path build, set VITE_BASE_PATH=/shellcraft/ before npm run build; ordinary local builds use /.

Published build IDs look like **42-e675464**: workflow run number and the first seven characters of the Git commit. Reruns keep the same version, without tags or package-version changes. Type `version` in the game to display the loaded bundle's version string. The same version is published at version.json beside index.html and recorded in the workflow summary. An already-open tab reports the bundle it loaded; reload to pick up a later deployment. Local builds without CI metadata report development. Build identity is independent of player save versions.
