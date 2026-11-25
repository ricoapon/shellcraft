# The language inside Shellcraft

Shellcraft adds a filesystem, a network, and a series of investigations to the
language. The same program can use ordinary value operations and commands that
interact with the game world.

## Three layers, one program

| Layer            | Examples                      | Reference                    |
| ---------------- | ----------------------------- | ---------------------------- |
| Language         | `let`, `if`, `for`, `def`     | [Language guide](/language/) |
| Standard library | `contains`, `match`, `append` | [Value commands](/library/)  |
| Game host        | `ls`, `cat`, `ssh`, `mission` | [Game commands](/commands/)  |

## Begin an investigation

```sc
mission start files-1
ls /notes
```

Read the briefing and evidence. Commands return typed values, so a listing is a
list of `File` records, not a table you have to parse. The game provides the
[`File` type](/commands/#game-provided-types).

Use `mission hint` when stuck. Hints do not reduce stars. One star means you solved
the investigation; the optional second star means a script solves fresh cases.
Neither automation stars nor hints block ordinary progression.

## Learn the environment

- [Files & networking](./environments): current host, workspace, and discovery.
- [The terminal & editor](./workstation): completion, history, editing, and saves.
- [Scripts & automation](./scripts): fresh scopes and mission-spanning programs.

The command reference includes all game commands. Some commands become available
only in particular environments; built-in `help` shows what is available now.
