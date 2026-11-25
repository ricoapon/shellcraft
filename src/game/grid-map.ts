export interface GridPosition {
  x: number;
  y: number;
}

export interface GridView {
  tiles: readonly string[];
  player: GridPosition;
}

const steps = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
} as const;

export const walkDirections = Object.keys(steps) as (keyof typeof steps)[];

/** Layouts use # for walls, . for floor, and one @ for the player start. */
export class GridMap {
  private readonly tiles: readonly string[];
  private player: GridPosition;

  constructor(layout: readonly string[], player?: GridPosition) {
    const width = layout[0]?.length;
    if (!width || layout.some((row) => row.length !== width || /[^#.@]/.test(row))) {
      throw new Error('A map must be a rectangle of floor, wall, and spawn tiles.');
    }
    const starts = layout.flatMap((row, y) =>
      [...row].flatMap((tile, x) => (tile === '@' ? [{ x, y }] : [])),
    );
    if (starts.length !== 1) throw new Error('A map needs exactly one player start.');
    this.tiles = layout.map((row) => row.replace('@', '.'));
    const initial = player ?? starts[0];
    if (
      !Number.isInteger(initial.x) ||
      !Number.isInteger(initial.y) ||
      this.tiles[initial.y]?.[initial.x] !== '.'
    ) {
      throw new Error('The player position must be on the map floor.');
    }
    this.player = { ...initial };
  }

  walk(direction: string) {
    if (!Object.hasOwn(steps, direction)) {
      throw new Error('Choose a direction: ' + walkDirections.join(', ') + '.');
    }
    const step = steps[direction as keyof typeof steps];
    const next = { x: this.player.x + step.x, y: this.player.y + step.y };
    const tile = this.tiles[next.y]?.[next.x];
    if (tile === undefined) throw new Error('You reached the edge of the map.');
    if (tile === '#') throw new Error('A wall blocks the way.');
    this.player = next;
  }

  view(): GridView {
    return { tiles: [...this.tiles], player: { ...this.player } };
  }
}
