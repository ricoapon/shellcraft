import type { CommandSystem } from './system';
import type { NativeCallContext, NativeCommand, Type, Value } from '@shellcraft/language';
import { nothing, string } from '@shellcraft/language';
import type { CommandInfo } from '@shellcraft/language';
export { commandHelp } from '@shellcraft/language';
export type { CommandInfo } from '@shellcraft/language';
export interface CommandResult {
  error?: string;
  values?: Value[];
  value?: Value;
  output?: readonly string[];
  clearScreen?: true;
  action?: 'export' | 'import' | 'reset';
  aiPrompt?: string;
}
export interface Command extends Omit<CommandInfo, 'signatures'>, NativeCommand {
  unlocked?(system: CommandSystem): boolean;
  execute(
    args: readonly Value[],
    system: CommandSystem,
    typeArgument?: Type,
    context?: NativeCallContext,
  ): CommandResult | Promise<CommandResult>;
}
export const textSignature = (minimum = 0, maximum = minimum, terminalOnly = false) => ({
  parameters: Array.from({ length: maximum }, () => string),
  minimum,
  result: nothing,
  terminalOnly,
});
export function stringArguments(args: readonly Value[]): string[] {
  if (args.some((v) => typeof v !== 'string')) throw new Error('Expected string arguments.');
  return args as string[];
}
export function requireArguments(
  args: readonly unknown[],
  minimum: number,
  usage: string,
  maximum = minimum,
): void {
  if (args.length < minimum || args.length > maximum) throw new Error('Usage: ' + usage);
}
