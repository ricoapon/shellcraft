# Functions & imports

Define a command with `def`. Parameters use square brackets and require types.
Declare a result after `->`.

```sc
def contains-release [text: string] -> bool {
  return (contains $text "release=")
}

echo (contains-release "release=r42")
```

Functions are top-level declarations. They can call each other, including functions
defined later in the file, and can recurse. They cannot capture top-level variables
or `$args`; pass required values as arguments.

## Return a result

A non-void function must return the declared type on every path. The checker does
not assume a loop will execute. A `-> void` function may use bare `return` or reach
its end. Bare `return` can also stop a top-level script.

```sc
def absolute [value: number] -> number {
  if $value < 0 { return (-$value) }
  return $value
}

echo (absolute -4)
```

Parameters are positional and required. User functions do not support optional
arguments, overloads, generics, or function values.

## Define a pipeline stage

Put the pipeline input type after the parameter list. The command reads its typed
input as `$in` and returns its final expression. Use `return` to exit early.

```sc
type Entry = {name: string, score: number}

def qualifies [minimum: number]: Entry -> bool {
  $in.score >= $minimum
}

{name: "Ada", score: 9} | qualifies 5
```

Use `def name []: void -> number { 42 }` for a command that produces a value
without taking pipeline input. The earlier `def name [] -> number { return 42 }`
form uses explicit returns.

## Import declarations

Use `use` with a literal module path. For example, in the game:

```text
use lib/notes.sc
```

A library contains only `use`, `type`, and `def` declarations. Imports load once
per execution; cycles and duplicate names are errors. Functions cannot replace
built-in commands. Save a pipeline command and its types in a library to use it
from either a saved script or the terminal.

The host resolves and authorizes imports. In Shellcraft, imports stay in your
personal script workspace. Relative paths resolve from the importing source file.
The standalone console runner resolves local file imports. See
[Scripts & automation](/game/scripts) for the game’s execution rules.
