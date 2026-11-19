import type { NativeCommand, Type, Value } from '../types.js';

export interface CommandInfo {
  readonly name: string;
  readonly description?: string;
  readonly details?: string;
  readonly usage?: string;
  readonly example?: string;
}

/** A pure command uses the same metadata and signatures as host commands. */
export interface ValueCommand extends CommandInfo, NativeCommand {
  execute(args: readonly Value[], typeArgument?: Type): { value: Value };
}

export function commandHelp(command: CommandInfo): string[] {
  return [
    'Usage: ' + (command.usage ?? command.name),
    ...(command.description ? [command.description] : []),
    ...(command.details ? [command.details] : []),
    ...(command.example ? ['Example: ' + command.example] : []),
  ];
}
