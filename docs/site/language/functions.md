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

## Import declarations

Use `use` with a literal module path. For example, in the game:

```text
use /home/lib/notes.sc
```

A library contains only `use`, `type`, and `def` declarations. Imports load once
per execution; cycles and duplicate names are errors. Functions cannot replace
built-in commands.

The host resolves and authorizes imports. In Shellcraft, imports stay in your
personal `/home` workspace; relative paths resolve from the importing source file.
The standalone console runner resolves local file imports. See
[Scripts & automation](/game/scripts) for the game’s execution rules.
