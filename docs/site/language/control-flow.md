# Conditions & loops

## Make a decision

`if` requires a boolean. Add `else if` and `else` when needed.

```sc
let count = 3
if $count == 0 {
  echo "empty"
} else if $count < 5 {
  echo "small"
} else {
  echo "large"
}
```

Use both branches to choose a value. The selected branch returns its final
expression, and both branches must produce compatible types.

```sc
let count = 3
let size = if $count < 5 { "small" } else { "large" }
$size
```

## Visit a list

```sc
for name in ["archive", "draft", "release"] {
  if $name == "draft" { continue }
  echo $name
}
```

`for` evaluates its list once and visits each element in order. The loop variable
is an immutable binding, local to that iteration.

Use a range to count through integers. `1..3` includes 3, while `1..<3` ends
before 3. A range evaluates to a bounded list of numbers.

```sc
for step in 1..3 {
  $step
}
```

## Repeat while a condition holds

```sc
mut index = 0
while $index < 3 {
  echo $index
  $index = $index + 1
}
```

`while` checks its condition before every iteration. `break` exits the nearest
loop; `continue` starts its next iteration. Both require an enclosing loop.

Programs have an execution budget. An accidental endless loop stops with an
[execution-limit error](./errors), rather than running indefinitely.
