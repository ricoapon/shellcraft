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
let words = (split " " "small tools travel far")
echo (count $words)
```

## Work with each value

```sc
let notes = ["archive", "network", "workspace"]
for note in $notes {
  echo $note
}
```

Lists preserve order. A loop variable is a value, not a line of terminal output.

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

At the prompt, `edit /home/experiment.sc` opens a script. Save it, then use
`run /home/experiment.sc`. The same language can inspect game files and connections;
see [Shellcraft environments](/game/).
