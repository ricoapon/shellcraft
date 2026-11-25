# Scripts & automation

## From an experiment to a file

Save source in a personal `.sc` file, then use `run /home/experiment.sc`. A script
starts with fresh variables and functions. Its declarations do not become terminal
declarations.

Script arguments populate `$args` as `list<string>`. Pass them into functions
explicitly when needed; functions do not capture `$args`.

```text
run /home/experiment.sc "example argument"
```

## Reuse a library

A personal library contains functions and type aliases, with optional imports.
It cannot contain executable top-level statements. Import it with
`use /home/lib/helpers.sc`. Relative imports resolve from the importing file;
terminal-relative imports resolve under `/home`.

Game imports cannot escape `/home`. Your code notebook travels into levels;
it is not the current host’s filesystem.

## Keep a program running across environments

An ordinary program may start a mission, inspect evidence, leave, and start another
mission while retaining its own variables and functions. Its execution budget is
also retained. Changing environments does not create a new interpreter.

Navigation and completed effects remain applied when the script finishes or fails,
just as they do when you type commands manually.

## Verify on fresh cases

After solving a mission, use `mission submit --script /home/solver.sc` from the
terminal to verify automation. Each case has an isolated game environment and a
snapshot of your source files. The script must submit its result without help.

Verification scripts cannot start, reset, or leave the assigned mission. These
restrictions apply to verification; ordinary programs can manage missions.
An optional seed runs a single practice case. See [mission](/commands/mission).
