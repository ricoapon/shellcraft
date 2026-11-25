# A quick tour

Start with a value, give it a name, and pass it to a command.

## Values before text

```sc
let greeting = "hello world"
contains $greeting "world"
```

The last call returns `true`. An uncaptured result is displayed. Parentheses capture
a command’s result so you can store it or pass it to another command.

```sc
"small tools travel far" | split " " | count
```

## Work with each value

```sc
let notes = ["archive", "network", "workspace"]
for note in $notes {
  echo $note
}
```

Lists preserve order. A loop variable is a value, not a line of terminal output.

```sc
1..3 | each {|step| $step * 2}
```

The range produces three numbers. `each` applies the closure once per number
and returns the list `[2, 4, 6]`.

## Name your own operation

```sc
def has-release [text: string] -> bool {
  return (contains $text "release=")
}

if (has-release "release=r42") {
  echo "Found a release"
}
```

Function parameters and return types are explicit. Local values can infer their
types. Syntax and type errors are checked before any command runs.

::: tip Remember the `$`
Declare with `let text = "hello"`, then read with `$text`. Ordinary text requires
double quotes. Single-quoted strings are not supported.
:::

## Carry it into the game

At the prompt, `edit experiment.sc` opens a script. Save it, then use
`run experiment.sc`. The same language can move the player with `walk`.
See [Explore the square](/game/).
