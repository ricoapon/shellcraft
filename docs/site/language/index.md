# One language, from prompt to program

Shellcraft is a small, statically typed shell language for working with structured
values. The terminal and saved `.sc` scripts use the same syntax and command calls.
An experiment at the prompt can grow into a reusable program without being rewritten.

```sc
let note = "release=r42"
let releases = (match "release=(r[0-9]+)" $note 1)
for release in $releases {
  echo $release
}
```

Commands return values: strings, numbers, booleans, lists, and records. Capturing a
result preserves its structure. Loops iterate lists; fields access records. You do
not need to parse a terminal’s printed table to use the underlying data.

## Start here

| Explore                              | Learn                                             |
| ------------------------------------ | ------------------------------------------------- |
| [Quick tour](./quick-tour)           | A complete introduction in a few small programs   |
| [Values & types](./values)           | Strings, lists, records, annotations, and aliases |
| [Variables & scope](./variables)     | `let`, `mut`, reassignment, and lifetimes         |
| [Calls & expressions](./expressions) | Capture results, nest calls, and use operators    |
| [Conditions & loops](./control-flow) | Make decisions and repeat work                    |
| [Functions & imports](./functions)   | Build and reuse your own commands                 |
| [Text & regular expressions](./text) | Find and extract information                      |
| [Errors & limits](./errors)          | Understand diagnostics and bounded execution      |

## Language, library, and host

The **language** defines syntax, types, and execution. The [standard library](/library/)
adds pure value operations such as `contains`, `append`, and `match`.

A **host** supplies commands with effects. In the game, these include `ls`, `cat`,
`ssh`, and `mission`. The game also supplies the `File` type and workspace import
rules. These additions are documented separately under [Game](/game/) and
[Game commands](/commands/).

Examples use `echo` to print values; both the game and standalone console host
provide it. Programs cannot call JavaScript, browser globals, or npm packages.
