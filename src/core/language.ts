import { record, string } from '@shellcraft/language';
import { resolvePath } from './path';

/** Types and import policy supplied by the game, rather than the interpreter. */
export const gameTypes = { File: record({ name: string, path: string, type: string }) };

export function resolveGameImport(specifier: string, source: string): string {
  const target = resolvePath(
    specifier,
    source.startsWith('/') ? source.slice(0, source.lastIndexOf('/')) : '/home',
  );
  if (!target.startsWith('/home/')) throw new Error('Imports must stay under /home.');
  return target;
}
