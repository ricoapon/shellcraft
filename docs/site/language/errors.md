# Errors & limits

## Read the location first

Diagnostics include the source path, line, and column:

```text
/home/example.sc:2:1: Unknown variable: $missing
```

The exact message depends on the error. In the editor, diagnostics and completion
use the same parser and type checker as execution.

## Checked before execution

The entire submission or script is parsed and type-checked before it runs. A type
error later in the source prevents earlier commands from making changes.

Runtime failures are different: an invalid list index, division by zero, or a host
operation that fails stops the running program. Effects already completed remain
applied. Runtime errors are not a transaction rollback.

## Common mistakes

| Mistake                                   | Use instead                                      |
| ----------------------------------------- | ------------------------------------------------ |
| `contains content PASSWORD`               | `contains $content "PASSWORD"`                   |
| `let text = 'hello'`                      | `let text = "hello"`                             |
| `cat *`                                   | List files with `ls`, then read individual paths |
| `$text.split("=")`                        | `split "=" $text`                                |
| Using a terminal variable inside a script | Pass an argument or declare it in the script     |
| Indexing an empty match list              | Check `(count $matches) > 0` first               |

## Bounded programs

Executions have step, time, recursion, allocation, and value-size budgets. Imports
also have size and depth limits. Exceeding a budget raises an error.

These limits keep experiments responsive. Process evidence incrementally, keep
only the values you need, and print summaries instead of entire directories of
file content. After a failed terminal submission, you can correct it and continue.
