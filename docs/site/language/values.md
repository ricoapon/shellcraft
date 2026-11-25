# Values & types

Every expression has a static type. Values are never implicitly converted from
strings to numbers or from lists to terminal text.

| Type         | Example                  | Meaning                               |
| ------------ | ------------------------ | ------------------------------------- |
| `string`     | `"hello"`                | Unicode text                          |
| `number`     | `42`, `-1.5`             | Finite double-precision number        |
| `bool`       | `true`, `false`          | Boolean                               |
| `list<T>`    | `[1, 2, 3]`              | Ordered values of one element type    |
| `{field: T}` | `{name: "note"}`         | Record with statically known fields   |
| `void`       | A command with no result | Cannot be stored or passed as a value |

## Strings

Text requires **double quotes**. Supported escapes are `\n`, `\r`, `\t`, `\"`, and
`\\`. There is no interpolation or implicit word splitting. Single quotes and
literal newlines inside a string are rejected.

```sc
let heading = "Archive\nRelease notes"
echo $heading
```

## Lists and records

```sc
let notes = [{name: "archive", active: true}, {name: "draft", active: false}]
echo $notes[0].name
```

Indexing starts at zero. A missing record field is a type error; an index outside
the list is a runtime error. Lists and records are immutable values.

`get` extracts a field or column. `select` keeps the row structure and projects
the requested fields. Quote keys when they contain punctuation or spaces. Use
bracket access such as `$row["display.name"]` to read a literal key containing
a dot.

```sc
let rows = [{name: "archive", active: true}, {name: "draft", active: false}]
$rows | get name
$rows | select name
```

## Annotations and aliases

```sc
type Note = {title: string, tags: list<string>}
let note: Note = {title: "archive", tags: ["release"]}
mut titles: list<string> = []
$titles = (append $titles $note.title)
echo $titles
```

Empty lists need an expected element type, supplied by an annotation, argument,
or function result. Records are structurally typed: required fields must match;
additional fields are allowed.
When a list has rows with different fields, its inferred element type includes
the fields that all rows have with compatible types.

There are no null values, classes, methods, implicit conversions, or `any`.
The game’s [`File` type](/commands/#game-provided-types) is supplied by its host.
