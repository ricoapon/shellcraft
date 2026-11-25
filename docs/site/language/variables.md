# Variables & scope

Use `let` for a value that keeps its binding. Use `mut` when you need to reassign it.
Both require an initializer.

```sc
let name = "archive"
mut visits = 0
$visits = $visits + 1
echo $name
echo $visits
```

Declarations omit `$`; references and reassignment use it. A mutable binding keeps
its original type. You cannot assign a string to a variable inferred as a number.

## Collections stay immutable

`append` returns a new list. Assign that result to keep the change:

```sc
mut names: list<string> = []
for name in ["archive", "notes"] {
  $names = (append $names $name)
}
echo $names
```

## Scope is local

A block has its own scope. Loop variables are fresh for each iteration. A local
binding cannot be read after its block ends. Redeclaring or shadowing a visible
binding inside one program is an error.

Functions read their parameters and local variables. They do not capture globals.
Pass the value explicitly when a function needs it.

## Terminal and script lifetimes

The terminal retains top-level declarations between submissions. A later submission
can replace a top-level binding or function. A script starts with a fresh scope;
it cannot read terminal variables, and its declarations do not leak back.

Interpreter state is temporary. Saves preserve player files and progress, not
variables or function registrations. A single running program keeps its state
when it changes missions or connections.
