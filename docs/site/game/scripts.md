# Walking scripts

Save source with `edit route.sc`, then run it from the terminal with `run route.sc`.
Both commands look up the name in your personal script workspace. Use `ls` to see
your files. The script starts with fresh variables and functions at your current
map position.

```sc
for direction in ["up", "right", "down", "left"] {
  walk $direction
}
```

This walks a loop if the four tiles are clear. A blocked move stops the program.
Steps already taken leave you at the last reachable tile.

Script arguments populate `$args` as `list<string>`. Pass them into functions
explicitly when needed. Functions do not capture `$args`.

Personal libraries contain functions, type aliases, and optional imports.
Use `use lib/helpers.sc` to import a library. Relative imports resolve from the
importing file. At the terminal they resolve from the root of your script workspace.
