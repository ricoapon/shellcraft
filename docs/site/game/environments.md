# Files & networking

## Current host and personal workspace

Filesystem commands such as `ls`, `cd`, `cat`, `write`, and `rm` operate on your
current host. Paths are absolute from `/`, or relative to its working directory.

Your personal code workspace is separate. `edit`, `vim`, `run`, and `use` refer to
personal files under `/home`, even while you are connected to a level host.
Home is not a vertex in any level network.

```sc
mkdir /home/notes
write /home/notes/example.txt "A workspace note."
let files = (ls /home/notes)
for file in $files {
  echo $file.path
}
```

This example runs at home. Inside a level, evidence is read-only. Scripts in your
personal notebook remain available, but ordinary filesystem commands inspect the
current level host.

## File records

`ls` returns immediate children, sorted by name, including dotfiles. A file path
returns a one-element list. Each record contains `name`, `path`, and `type`.
See the [generated File definition](/commands/#game-provided-types).

`cat` reads one path. There is no wildcard expansion. To visit several files,
iterate the records returned by `ls` and pass each `$file.path` explicitly.

## Follow connections

Networking opens after the early file missions. `neighbors` discovers connected
host IDs. `ssh` connects to a discovered neighbor; `exit` returns to the previous
connection inside the level. Use `mission leave` to return home.

Completion suggests only discovered neighbors. Asking for suggestions never
discovers or connects to a host.
