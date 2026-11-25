# Read the map

| Symbol | Meaning             |
| ------ | ------------------- |
| `@`    | Your current square |
| `.`    | Walkable ground     |
| `#`    | Wall                |

The map stays above the terminal. A successful `walk` moves `@` by one tile.
Walls and map edges stop movement, and a blocked command leaves you where you
are. Your position is saved when you move.

Your scripts and libraries live under `/home`. Open a file with `edit` or `vim`,
run it with `run`, or import declarations with `use`.
