# Shared language migration

Each numbered stage is a separate commit. Work directly on master.

1. **Execution contract.** Commit the language specification and this migration plan. Keep mission/progression state independent from interpreter lifetime; permit campaign management from programs. Navigation behaves identically in shell submissions and scripts.
2. **Language core.** Add source-located parsing, static types/inference, imports, functions, control flow, a bounded interpreter, and focused tests. Keep the existing application running during this stage.
3. **Shared execution.** Give commands typed signatures and structured results. Route terminal input and saved programs through one compiler/interpreter and renderer. Isolate verification cases, not ordinary navigation. Remove the JavaScript bridge.
4. **Workstation integration.** Add multiline shell input and Shellcraft highlighting, diagnostics, and completion in the editor, using the shared language metadata. Preserve keyboard/Vim flows and player files.
5. **Content and verification.** Rewrite hints, guides, skeletons, test solvers, and project documentation. Remove obsolete dependencies and examples. Run language, game, persistence, UI, and build checks.

6. **Browser-free testing.** Add a real-engine command/script driver with JSON-lines sessions, explicit test saves, structured errors, and shared diagnostics. Browser storage is never used.

7. **Shared contextual completion.** Add lexer-based caret completion and explicit argument metadata to the command signatures. Reuse replacement ranges and quoting in terminal suggestions and Monaco. Keep host discovery read-only and preserve multiline and Vim shortcuts.

## Required invariants

- Commands use the shared registry and `CommandSystem`; no interpreter dependency on `GameEngine` or mutable world internals.
- Commands return values; one renderer handles uncaptured results in either execution mode.
- Parse/type errors are detected before the submission/file changes game state.
- Interactive bindings persist only in memory. Script bindings start fresh; neither bindings nor terminal history enter saves.
- A running script survives mission start/leave/reset, retaining its own variables/functions and execution budget. Verification receives an independent game and interpreter.
- Existing player files are preserved. Only skeletons and small examples are installed.

## Validation

Exercise overloads, malformed source, imports, recursion, scope, return types, runtime limits, and prototype-safe records. Compare pasted programs with scripts, test structured display/capture, and run a multi-mission program through the actual command interface. Keep a full campaign solver only in test fixtures.

## Completed verification

- Chevrotain and RE2JS replace the handwritten parser/regex implementation; QuickJS and the old shell parser are removed.
- Shell input, .sc programs, command metadata, and value rendering share one execution path.
- Tests exercise every level on five fresh cases and an uninterrupted whole-campaign program, without adding the future master unlock.
- The production-browser smoke check covers keyboard shell input, multiline blocks, mission transitions, and Monaco save/exit/run, with no page errors.
- The browser-free driver covers persistent requests, script scope, diagnostics, structured errors, and explicit test-save persistence.
- Contextual-completion validation: 106 tests pass; typecheck, formatting, and production build pass. The browser-free driver successfully starts files-1 and lists its evidence. Initial browser checks covered terminal popup interaction, quoted directory paths, caret edits preserving later source, Shift+Enter, Monaco nested path completion and save/run, and Vim discard/exit, without page errors. Terminal completion subsequently changed to explicit Bash-style Tab completion: unique matches and shared prefixes are inserted; double Tab prints ambiguous matches without a popup. Browser checks confirm quiet typing, shared-prefix insertion, rapid double Tab, manual disambiguation, caret/suffix preservation, and multiline draft restoration without page errors. The production build reports Monaco chunk-size warnings.
- Language workspace extraction: @shellcraft/language owns the interpreter, generic tools, value commands, and optional Monaco services. Game-provided types, import policy, and completion providers preserve existing behavior. All 119 tests pass, including 14 independent package tests; typechecking, formatting, production build, the standalone script fixture, and the existing game driver pass. Browser checks confirm terminal Tab completion, File field suggestions, and Monaco save/run within a mission. Vite still reports Monaco chunk-size warnings.
