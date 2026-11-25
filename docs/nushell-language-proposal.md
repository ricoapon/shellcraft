# Nushell style pipelines for Shellcraft

**First slices implemented**

Shellcraft now supports typed pipelines, imported pipeline commands, bounded integer ranges,
value-producing conditionals, and the `where`, `each`, `get`, and `select` operations. The design
below records the starting point and follow-up options for richer types and modules.

Make typed pipelines the main way to compose Shellcraft commands. Shellcraft already has the right
foundation for structured data. Commands return values, records have checked fields, and `type`
declarations already let players reuse a record shape in custom commands. The missing piece is a
language contract that lets each command declare what it receives from the pipe, what arguments
configure it, and what value it sends onward.

First, make a pipeline that carries a string into the existing JSON decoder and its resulting record
into a player-defined command. Use Shellcraft’s existing command registry and command vocabulary.
Add generic list and record operations once the pipeline, type, and output rules are in place.

## Where pre-pipeline Shellcraft and Nushell differ

| Area            | Shellcraft before pipelines                                                                                                                                                                  | Nushell design worth adopting                                                                                                                                                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Composition     | A producer's value feeds a nested positional call, as in `trim (join ", " $labels)`. The parser has no pipeline node.                                                                        | Pipeline input is distinct from arguments. Each stage can declare its input and output types. [Nushell pipelines](https://www.nushell.sh/book/pipelines.html)                                                                                                                                                                |
| Custom commands | `def` takes typed positional parameters and a return type. Non-void commands require explicit returns. Native signatures can overload, and script definitions have one positional signature. | Custom commands participate in the same pipeline syntax as native commands. Their bodies can read `$in`, return a final value, and show pipeline types in help. [Nushell custom commands](https://www.nushell.sh/book/custom_commands.html#custom-commands-and-pipelines)                                                    |
| Structured data | Records infer field types, aliases name shapes, and lists of records already render as tables. Dot access requires a record and square-bracket indexing requires a list.                     | Table rows, columns, and nested fields are addressable with cell paths. Extraction and column projection yield different shapes. [Navigating structured data](https://www.nushell.sh/book/navigating_structured_data.html)                                                                                                   |
| Decoding        | `from-json<T>` already parses and validates structured input. The caller supplies a schema and the decoder returns its declared fields.                                                      | `from json` lets users inspect parsed data without declaring a schema first. Nu also has a storable `null` value and wider types for mixed data. [Nushell from json](https://www.nushell.sh/commands/docs/from_json.html) · [Nushell type signatures](https://www.nushell.sh/lang-guide/chapters/types/type_signatures.html) |
| Transformations | Players can write loops and build lists with `append`. A `def` cannot capture a local binding as a callback.                                                                                 | Closures let reusable operations filter, map, and reduce structured data. [Nushell closures](https://www.nushell.sh/lang-guide/chapters/types/basic_types/closure.html)                                                                                                                                                      |

## 1. Make pipeline input part of the command signature

Represent a pipeline in the existing Chevrotain grammar and AST as an initial expression followed by
stages with their own source spans. Give a call signature an explicit pipeline input alongside its
parameters and result. Resolve the call against the preceding stage’s type and its own arguments.
Evaluate each stage once, in order, passing the complete value to the next stage. A `list<Entry>` is
one input and element-wise evaluation comes from an explicit operation such as `each`.

Distinguish absent input, a `void` result, and a storable `null` if nullable data is added. Reject
an unsupported input or a pipe after a void result during checking, before any stage runs. Keep
positional call forms usable by defining separate signatures where needed. For example,
`trim "  Ada  "` and `"  Ada  " | trim` can select two signatures on the same command and share its
implementation. In a later pass, an expression stage like `| $in.score` could explicitly read or
transform the incoming value.
[Nushell pipeline input](https://www.nushell.sh/book/pipelines.html#pipeline-input-and-the-special-in-variable)

Store the selected signature and its inferred types on the checked call. The current checker uses
one shared generic slot and handles selected list cases, while the interpreter dispatches by name
and forwards only an explicit type argument. Once a filter needs both a row type and a result type,
generalize inference to scoped type variables that can bind through the pipe and the arguments.
Validate native results against the selected contract at the host boundary so a handler that
promises a numeric field cannot pass a string to a checked downstream stage. Charge validation and
evaluation to the existing execution budget. [Checker](../packages/language/src/checker.ts#L299) ·
[Interpreter call evaluation](../packages/language/src/interpreter.ts#L332) ·
[Host signature](../packages/language/src/types.ts#L83)

Start with eager, bounded values. Consider Nushell-style streaming when a workload needs incremental
results. Keep availability checks at invocation against the live command registry so a program can
still run across mission changes. Generate help and signature hints from the same declaration for
both native commands and `def`. Suggest commands after `|` from the preceding type and use checked
row types for field completion, including when the stage is incomplete.
[Nushell pipelines](https://www.nushell.sh/book/pipelines.html) ·
[Registry execution](../src/commands/registry.ts#L54) ·
[Language completion](../packages/language/src/completion.ts#L50) ·
[Current custom command help](../src/core/shell.ts#L77)

## 2. Give custom commands a typed input and a value-producing body

A player can already write `type Entry = {name: string, score: number}` and reuse `Entry` in a
parameter or result. Both Shellcraft and Nushell use structural compatibility for these shapes. A
command that requires `{name: string}` can accept a record that also has `score`. Extend that same
type syntax to pipeline inputs. Keep the alias name in help and diagnostics and use its resolved
shape for checking. On the TypeScript side, declare a host shape once with the existing `record` and
`list` builders, then reuse the descriptor in signatures and validation. A typed handler helper that
derives argument and result types from those descriptors would remove the need for casts in new
native commands. [Shellcraft type helpers](../packages/language/src/types.ts#L1) ·
[Host-supplied types](../src/core/language.ts#L5) ·
[Nushell type aliases](https://www.nushell.sh/commands/docs/type.html) ·
[Nushell structural type rules](https://www.nushell.sh/lang-guide/chapters/types/type_signatures.html#which-values-a-type-accepts)

Use the final expression as the result of a new pipeline-style `def`, and allow explicit `return`
for early exits. Give `$in` a checked type inside a command with a declared input. Display only the
final, uncaptured pipeline result automatically. Keep explicit output as a separate effect. Today a
statement in a custom command can emit a value even when the caller captures the return value. In a
runtime probe, `def f [] -> number { 2; return 1 }; let x = (f); $x` emitted both `2` and `1`. Give
the new body form its own result rules so that existing `def ... -> T` scripts retain their output
behavior during migration.
[Current interpreter block evaluation](../packages/language/src/interpreter.ts#L165) ·
[Nushell custom command results](https://www.nushell.sh/book/custom_commands.html)

The game already supports `use items.sc` at the prompt and in saved scripts. It imports the
library's `type` and `def` declarations into the caller's scope. Relative paths start at the
importing file's folder or at the workspace root for terminal input. Extend this same `use` syntax
to import pipeline-ready commands and their types. A later step for larger libraries is explicit
`export type` and `export def` with selective imports. Module-local definitions would let different
libraries reuse helper names and let authors publish a schema together with its transforms.
[In-game script libraries](site/game/scripts.md) ·
[Current import loading](../packages/language/src/interpreter.ts#L49) ·
[Nushell module exports](https://www.nushell.sh/book/modules/creating_modules.html)

Nushell also lets scripts declare named flags, optional and rest parameters, and multiword commands.
Shellcraft’s native signatures already describe some of these call shapes through literal prefixes
and positional metadata, while `def` accepts fixed positional parameters. When custom commands need
richer parameters, define their names, argument syntax, and completion separately. Today a
completion hint also grants permission to use a bare word as a string. A field path, for example,
should be parsed as a path because the signature expects one.
[Shellcraft signature metadata](../packages/language/src/types.ts#L73) ·
[Nushell custom commands](https://www.nushell.sh/book/custom_commands.html)

## 3. Make record shapes practical to read and validate

- **Use one field and index model.** Keep existing `$row.name` and `$rows[0]` access. Add quoted
  keys for real data such as `"display-name"`. Reuse the same path traversal and type rules for
  direct access and any generic extraction command. A literal field path should yield a known field
  type. A dynamic key needs a checked lookup whose type reflects what can be determined from the
  input. [Shellcraft field and index checks](../packages/language/src/checker.ts#L248) ·
  [Nushell cell paths](https://www.nushell.sh/book/navigating_structured_data.html)
- **Infer collection shapes consistently.** Use `list<RecordShape>` as the table model and build on
  the existing renderer. Today list inference adopts the first element’s shape. Moving a row with an
  extra field to the first position can make a previously valid list fail checking. Infer a common
  guaranteed row shape independently of order and retain extra fields in the values. Use the
  expected row type when one is declared and preserve it when a filter returns zero rows. Decide how
  to handle incompatible element types explicitly and reserve wider unions for a concrete use case.
  [Current list inference](../packages/language/src/checker.ts#L225) ·
  [Current table formatting](../packages/language/src/format.ts#L3) ·
  [Nushell tables](https://www.nushell.sh/book/types_of_data.html#tables)
- **Improve typed JSON first.** Support `$text | from-json<list<Entry>>` using the existing
  validator. Report the failing path and types, for example `[1].score expected number, got string`.
  Document that the current typed decoder projects the declared fields. If a later validation
  operation promises to preserve extra fields, give that operation a distinct contract and validate
  and budget the full value it retains.
  [Current decoder](../packages/language/src/commands/values/from-json.ts#L18) ·
  [Current record validation](../packages/language/src/types.ts#L48)
- **Add safe inspection when unknown input warrants it.** For schema-free JSON, use a bounded data
  type that can represent heterogeneous arrays, arbitrary keys, and `null`. Provide a checked path
  to a typed value so dynamic data does not silently satisfy every command signature. Define
  optional fields and nullable values separately so callers can tell a missing field from a present
  JSON `null` when it matters. Add optional lookup or fallback only once its result has a type.
  [Nushell data types](https://www.nushell.sh/book/types_of_data.html) ·
  [Nushell optional extraction](https://www.nushell.sh/commands/docs/get.html)

## 4. Add a small set of generic transformations

| Priority  | Primitive  | Proposed contract                                                                                                                   |
| --------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| First     | `where`    | Take `list<T>` and a predicate on `T`. Keep the matching elements in order and return `list<T>`.                                    |
| First     | `each`     | Take `list<T>` and a transform from `T` to `U`. Return one `U` per input in order, with no implicit flattening.                     |
| First     | `get`      | Extract a field or index. A field path applied to a list of records can yield a typed column, such as `list<string>`.               |
| Next      | `select`   | Project named columns and keep the row structure. `select name` yields `list<{name: string}>`; `get name` yields the column values. |
| As needed | `reduce`   | Start with an explicit accumulator value. Check the reducer’s input and output types. An empty list returns the initial value.      |
| As needed | `describe` | Show the type and shape of a value interactively, especially when exploring decoded data.                                           |

For `where` and `each`, start with explicit closures like `{|row| $row.score >= 5}`. Infer the
parameter type from the input list, allow immutable lexical captures, and use the same execution
budget for every callback invocation. Keep callbacks interpreter-owned and expose only the
invocation capability needed by the standard operations. Nushell’s shorthand row conditions and
fully first-class closures can follow a concrete use case.
[Nushell where](https://www.nushell.sh/commands/docs/where.html) ·
[Nushell each](https://www.nushell.sh/commands/docs/each.html) ·
[Nushell select](https://www.nushell.sh/commands/docs/select.html) ·
[Nushell reduce](https://www.nushell.sh/commands/docs/reduce.html) ·
[Nushell describe](https://www.nushell.sh/commands/docs/describe.html)

Add value-producing `if` when commands and closures can already return a block’s final expression.
Check both branch types and evaluate only the chosen branch. Add `try/catch` when callers need to
recover from a failed decode or lookup. Give recoverable errors a typed record and preserve
propagation for execution limits and internal failures. Pattern matching becomes more valuable with
nullable or union data. Shellcraft already uses `match` for regex extraction, so choose how pattern
syntax coexists with that command before adding it. Use the existing loops for imperative iteration.
[Nushell control flow](https://www.nushell.sh/book/control_flow.html) ·
[Shellcraft regex extraction](../packages/language/src/commands/values/match.ts)

## 5. Add bounded integer ranges

Add `1..5` for an inclusive range and `0..<5` for an exclusive end. To start, evaluate both as
`list<number>`. Shellcraft’s `for` already takes a typed list, so the same range can be assigned to
a variable, passed to a custom command, or piped into a list operation. For example,
`for i in 1..5 { $i }` emits 1 through 5, and `0..<5 | each {|i| $i * 2}` produces
`[0, 2, 4, 6, 8]`. [Shellcraft loop checking](../packages/language/src/checker.ts#L185) ·
[Nushell range reference](https://www.nushell.sh/lang-guide/chapters/types/basic_types/range.html)

Require safe integer bounds, including when they come from variables. Use a step of one toward the
end, counting down for reversed bounds. Equal bounds yield one item for `..` and an empty typed list
for `..<`. Check the existing list limit before allocating and charge generation to the execution
budget. Test parsing around decimal literals, field access, and bare paths containing `..`. A
generic `seq 1 5` could reuse the list generator with a smaller parser change, but `1..5` is the
syntax worth prioritizing for Nushell-style scripts.
[Shellcraft lexer](../packages/language/src/parser.ts#L8) ·
[Shellcraft value limits](../packages/language/src/interpreter.ts#L141) ·
[Nushell seq](https://www.nushell.sh/commands/docs/seq.html)

Consider a dedicated `range` type when lazy iteration, open ends, or larger sequences justify it.
Explicit strides and floating-point ranges can follow independently if scripts need them.
[Nushell range reference](https://www.nushell.sh/lang-guide/chapters/types/basic_types/range.html)

## First implementation milestone

The first slice should make this proposed syntax work end to end:

```text
type Entry = {name: string, score: number}

def qualifies [minimum: number]: Entry -> bool {
  $in.score >= $minimum
}

let accepted = (
  "{\"name\":\"Ada\",\"score\":9}"
  | from-json<Entry>
  | qualifies 5
)
$accepted
# true
```

This slice exercises a typed record crossing a native command and a player-defined stage, the
distinction between pipeline input and a positional argument, and the capture of one final value.
Check that an incompatible stage reports its expected and actual input types before the producer
runs. Check multiline pipelines, including incomplete input after a trailing pipe and a quoted
`"a|b"` that stays a string. Move `Entry` and `qualifies` into a workspace library and check that
the same pipeline works through `use` from the prompt and a saved script. Verify that help exposes
input and result types and completion can infer a pipeline stage without executing it. Run existing
scripts and the multi-mission game test alongside these checks. Preserve player-authored files and
update built-in help, onboarding, guides, and examples together as the new syntax becomes usable.
[Language tests](../packages/language/tests/language.test.ts) ·
[Game language integration tests](../src/game/language.test.ts) · [Browser-free driver](testing.md)

The next slice should make this same record example work with `list<Entry>`, `where`, `each`, and
`get`. Bounded ranges can be added independently and used with the existing loops before those
filters are available. Decide on optional values, schema-free JSON, named flags, multiword custom
names, and module exports after seeing which of those gaps still complicate real scripts.
