import type { GridView } from '../game/grid-map';

export function WorldMap({ tiles, player }: GridView) {
  return (
    <div
      className="world-grid"
      role="img"
      aria-label={`Player at column ${player.x + 1}, row ${player.y + 1}`}
      style={{ gridTemplateColumns: `repeat(${tiles[0].length}, var(--tile-size))` }}
    >
      {tiles.flatMap((row, y) =>
        [...row].map((tile, x) => {
          const here = x === player.x && y === player.y;
          return (
            <span
              key={`${x},${y}`}
              className={here ? 'world-player' : tile === '#' ? 'world-wall' : 'world-floor'}
              aria-hidden="true"
            >
              {here ? '@' : tile === '#' ? '#' : '.'}
            </span>
          );
        }),
      )}
    </div>
  );
}
