# The terminal & editor

## Terminal shortcuts

| Key         | Action                                                   |
| ----------- | -------------------------------------------------------- |
| Enter       | Submit complete source                                   |
| Shift+Enter | Insert a line                                            |
| Tab         | Complete one match or extend the shared prefix           |
| Tab twice   | List ambiguous matches when there is no shared extension |
| Up / Down   | Browse submitted commands                                |

Completion runs only when requested. A unique match adds a space, while a directory
keeps its trailing `/`. Suggestions work at the caret, including quoted paths.
Down past the newest history entry restores your unfinished draft.

History is temporary. Reloading or entering, resetting, or leaving a mission clears
it. It is never stored in a save.

## Edit a script

`edit /home/experiment.sc` opens normal editing. `vim /home/experiment.sc` opts into
Vim bindings. The editor replaces the terminal and follows the environment’s
green or purple accent.

| Normal editing | Action              |
| -------------- | ------------------- |
| Ctrl+S         | Save and exit       |
| Ctrl+Q         | Discard and exit    |
| Ctrl+Enter     | Save, exit, and run |

Vim uses `:w`, `:q`, `:q!`, `:wq`, `:x`, and `:run`. The editor provides diagnostics,
completion, hover, signatures, variable rename, and definition links.

## Saves and backups

Files, progress, stars, and drafts are saved in browser IndexedDB. Interpreter
bindings, terminal output, and command history are not saved.

`save` shows help. `save export` creates a backup; `save import` restores one.
`save reset` asks for confirmation before permanently replacing your workspace
and progression. Export a backup before resetting. See [save](/commands/save).
