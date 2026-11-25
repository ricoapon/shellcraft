# Calls & expressions

Commands use positional arguments separated by whitespace. Newlines or semicolons
separate statements.

```sc
contains "hello" "ell"
let parts = (split "," "a,b,c")
echo (join " / " $parts)
```

Parentheses capture a command’s typed result. They also group arithmetic and
boolean expressions. Nested calls evaluate from the inside out; arguments evaluate
left to right.

## Pipe typed values

Use `|` to pass a value into a command. The receiver's input is separate from its
arguments. Help shows which types each command accepts. An input can be a string,
record, list, or any other value the receiving command declares.

```sc
let names = (
  [{name: "Ada", score: 9}, {name: "Bo", score: 3}]
  | where {|row| $row.score >= 5}
  | get name
)
$names
```

Each stage runs once, from left to right. The terminal displays the final
uncaptured result. `each` transforms list elements with an inline closure,
and `where` keeps the elements whose closure returns `true`. The callback's
parameter type comes from the list. A closure can read immutable variables from
its surrounding scope.

## Display and capture

An uncaptured result is displayed. Assignment, arguments, conditions, and `return`
consume values without displaying them. `void` produces no value.

`echo` explicitly prints and returns its argument. Therefore capturing `echo` still
prints, while retaining the value:

```sc
let copy = (echo "hello")
echo (contains $copy "ell")
```

## Operators

| Precedence, highest first | Operators                   |
| ------------------------- | --------------------------- |
| Field / index access      | `$record.field`, `$list[0]` |
| Unary                     | `not`, `-`                  |
| Multiplicative            | `*`, `/`, `%`               |
| Additive                  | `+`, `-`                    |
| Range                     | `..`, `..<`                |
| Comparison                | `<`, `<=`, `>`, `>=`        |
| Equality                  | `==`, `!=`                  |
| Boolean                   | `and`, then `or`            |
| Pipeline                  | `|`                        |

`+` adds numbers or concatenates strings. Equality compares same-type values
structurally. Conditions require booleans; there is no truthiness. `and` and `or`
short-circuit. Comparison and equality operators cannot be chained without grouping.

## Shell shorthand has boundaries

Ordinary strings require quotes. Hosts may mark an argument as a path or identifier,
allowing calls such as `edit route.sc` or `walk up`.
That does not turn arbitrary bare words into strings.

User-defined function arguments follow the same typing rules; quote literal text
when calling them. Commands such as `get` and `select` accept bare field names.
