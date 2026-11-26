# The terminal & editor

## Terminal shortcuts

| Key         | Action                                                   |
| ----------- | -------------------------------------------------------- |
| Enter       | Submit complete source                                   |
| Shift+Enter | Insert a line                                            |
| Tab         | Complete one match or extend the shared prefix           |
| Tab twice   | List ambiguous matches when there is no shared extension |
| Up / Down   | Browse submitted commands                                |
| Ctrl+C      | Interrupt a running command                              |

Completion runs only when requested. A unique match adds a space, while a directory
keeps its trailing `/`. Suggestions work at the caret, including quoted paths.
Down past the newest history entry restores your unfinished draft.

Reloading clears terminal history. It is never stored in a save.

## Ask about Shellcraft

Type `ai "How do I loop over a list in Shellcraft?"` at the terminal prompt.
The first request downloads a local model in browsers with WebGPU and
16-bit shader support. The terminal shows download progress and when the model
is ready. The answer appears as it is generated. Ctrl+C stops
the download or generation and keeps any text already displayed. See [ai](/commands/ai).

## Edit a script

`edit experiment.sc` opens normal editing. `vim experiment.sc` opts into Vim
bindings. The editor replaces the terminal below the map. These names refer to
your personal script workspace from anywhere in the world. Use `ls` to list saved
files and `ls lib` to browse an existing folder. To open a file from a folder, use
its full workspace name, such as `edit lib/helper.sc`. New workspaces start empty,
and new scripts open blank.

| Normal editing | Action              |
| -------------- | ------------------- |
| Ctrl+S         | Save and exit       |
| Ctrl+Q         | Discard and exit    |
| Ctrl+Enter     | Save, exit, and run |

Vim uses `:w`, `:q`, `:q!`, `:wq`, `:x`, and `:run`. The editor provides diagnostics,
completion, hover, signatures, variable rename, and definition links.

## Saves and backups

Your map position, files, and drafts are saved in browser IndexedDB. Interpreter
bindings, terminal output, and command history are not saved.

`save` shows help. `save export` creates a backup; `save import` restores one.
`save reset` asks for confirmation before permanently replacing your workspace
and map position. Export a backup before resetting. See [save](/commands/save).
