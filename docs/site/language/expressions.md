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
| Comparison                | `<`, `<=`, `>`, `>=`        |
| Equality                  | `==`, `!=`                  |
| Boolean                   | `and`, then `or`            |

`+` adds numbers or concatenates strings. Equality compares same-type values
structurally. Conditions require booleans; there is no truthiness. `and` and `or`
short-circuit. Comparison and equality operators cannot be chained without grouping.

## Shell shorthand has boundaries

Ordinary strings require quotes. Hosts may mark an argument as a path or identifier,
allowing calls such as `cat /notes/access.txt` or `mission start files-1`.
That does not turn arbitrary bare words into strings.

User-defined function arguments follow the same typing rules; quote literal text
when calling them. There are no pipes, glob expansion, or method calls.
