import { CommandRegistry } from '../commands/registry';
import { commandHelp } from '../commands/command';
import type { Command, CommandInfo, CommandResult } from '../commands/command';
import type { CommandSystem, CommandTerminal } from '../commands/system';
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
  private partial = '';
  private terminal?: CommandTerminal;
  constructor(
    commands: readonly Command[],
    system: CommandSystem,
    read: (path: string) => string = () => {
      throw new Error('Source loading is unavailable.');
    },
  ) {
    const getSignal = () => this.terminal?.signal ?? system.terminal.signal;
    this.registry = new CommandRegistry(commands, {
      ...system,
      terminal: {
        get signal() {
          return getSignal();
        },
        write: (text) => this.write(text),
      },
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
        this.terminal?.signal.throwIfAborted();
        const result = await this.registry.execute(name, args, type, context);
        if (result.clearScreen) this.effects.clearScreen = true;
        if (result.action) this.effects.action = result.action;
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
    this.finishLine();
    if (this.lines.length >= 500 || this.length + text.length > MAX_OUTPUT_LENGTH)
      throw new Error('Output limit reached. Print a summary.');
    this.lines.push(text);
    this.length += text.length;
    this.terminal?.write(text + '\n');
  }
  private write(text: string) {
    if (this.length + this.partial.length + text.length > MAX_OUTPUT_LENGTH)
      throw new Error('Output limit reached. Print a summary.');
    this.partial += text;
    this.terminal?.write(text);
  }
  private finishLine() {
    if (!this.partial) return;
    this.lines.push(this.partial.endsWith('\n') ? this.partial.slice(0, -1) : this.partial);
    this.length += this.partial.length;
    if (!this.partial.endsWith('\n')) this.terminal?.write('\n');
    this.partial = '';
  }
  private display(value: Value) {
    this.print(formatValue(value));
    this.values.push(value);
  }
  async submit(input: string, terminal?: CommandTerminal): Promise<CommandResult> {
    this.lines = [];
    this.values = [];
    this.length = 0;
    this.effects = {};
    this.terminal = terminal;
    try {
      terminal?.signal.throwIfAborted();
      if (input.length > MAX_INPUT_LENGTH) throw new Error('Input exceeds 250 KB.');
      await this.language.execute(input);
    } catch (error) {
      this.effects.error = terminal?.signal.aborted
        ? '^C'
        : error instanceof Error
          ? error.message
          : String(error);
      this.finishLine();
      this.lines.push(this.effects.error);
      terminal?.write(this.effects.error + '\n');
    } finally {
      this.finishLine();
      this.terminal = undefined;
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
