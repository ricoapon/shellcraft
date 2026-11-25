import { CommandRegistry } from '../commands/registry';
import { commandHelp } from '../commands/command';
import { ai, readAiPrompt } from '../commands/ai';
import type { Command, CommandInfo, CommandResult } from '../commands/command';
import type { CommandSystem } from '../commands/system';
import { definitionUsage, LanguageSession } from '@shellcraft/language';
import { formatValue } from '@shellcraft/language';
import type { LanguageHost, Value } from '@shellcraft/language';
import { gameTypes, resolveGameImport } from './language';
export interface TranscriptEntry {
  readonly host?: string;
  readonly input: string;
  readonly output: readonly string[];
  readonly workingDirectory?: string;
}
export interface ShellState {
  readonly entries: readonly TranscriptEntry[];
}
export const MAX_ENTRIES = 200,
  MAX_INPUT_LENGTH = 250_000,
  MAX_OUTPUT_LENGTH = 80_000;
/** A REPL and script runner over one language, registry, host interface, and renderer. */
export class Shell {
  readonly language: LanguageSession;
  private readonly registry: CommandRegistry;
  private lines: string[] = [];
  private values: Value[] = [];
  private length = 0;
  private effects: CommandResult = {};
  constructor(
    commands: readonly Command[],
    system: CommandSystem,
    read: (path: string) => string = () => {
      throw new Error('Source loading is unavailable.');
    },
  ) {
    this.registry = new CommandRegistry(commands, {
      ...system,
      display: (value) => this.display(value),
      commands: { list: () => this.available() },
    });
    const host: LanguageHost = {
      types: gameTypes,
      resolveImport: resolveGameImport,
      commands: () => {
        const visible = new Set(this.registry.available().map((command) => command.name));
        return this.registry.definitions().map((command) => ({
          name: command.name,
          signatures: command.signatures,
          autoDisplay: command.autoDisplay,
          help: visible.has(command.name) ? commandHelp(command) : undefined,
        }));
      },
      read,
      display: (value: Value) => this.display(value),
      invoke: async (name, args, type, context) => {
        const result = await this.registry.execute(name, args, type, context);
        if (result.clearScreen) this.effects.clearScreen = true;
        if (result.action) this.effects.action = result.action;
        if (result.aiPrompt !== undefined) this.effects.aiPrompt = result.aiPrompt;
        for (const line of result.output ?? []) this.print(line);
        return result.value;
      },
    };
    this.language = new LanguageSession(host);
  }
  available(): readonly CommandInfo[] {
    return [
      ...this.registry.available(),
      ...[...this.language.declarations.functions.values()].map((fn) => ({
        name: fn.name,
        description: 'Player-defined command.',
        usage: definitionUsage(fn),
      })),
    ];
  }
  private print(text: string) {
    if (this.lines.length >= 500 || this.length + text.length > MAX_OUTPUT_LENGTH)
      throw new Error('Output limit reached. Print a summary.');
    this.lines.push(text);
    this.length += text.length;
  }
  private display(value: Value) {
    this.print(formatValue(value));
    this.values.push(value);
  }
  async submit(input: string): Promise<CommandResult> {
    this.lines = [];
    this.values = [];
    this.length = 0;
    this.effects = {};
    try {
      if (input.length > MAX_INPUT_LENGTH) throw new Error('Input exceeds 250 KB.');
      const prompt = this.registry.has(ai.name) ? readAiPrompt(input) : undefined;
      await this.language.execute(prompt === undefined ? input : `ai ${JSON.stringify(prompt)}`);
    } catch (error) {
      this.effects.error = error instanceof Error ? error.message : String(error);
      this.lines.push(this.effects.error);
    }
    return { ...this.effects, output: this.lines, values: this.values };
  }
  async run(path: string, args: string[] = []): Promise<void> {
    if (!path.endsWith('.sc'))
      throw new Error(
        'Run a .sc Shellcraft source file. Existing JavaScript files are preserved but cannot execute.',
      );
    const child = new LanguageSession(this.language.host);
    await child.execute(this.language.host.read(path), { source: path, mode: 'script', args });
  }
  async execute(state: ShellState, input: string, workingDirectory?: string): Promise<ShellState> {
    if (!input.trim()) return state;
    const result = await this.submit(input);
    return {
      entries: result.clearScreen
        ? []
        : [
            ...state.entries,
            {
              input,
              output: result.output?.length ? [result.output.join('\n')] : [],
              ...(workingDirectory === undefined ? {} : { workingDirectory }),
            },
          ].slice(-MAX_ENTRIES),
    };
  }
}
