import { typeName } from '../types.js';
import type { NativeCallContext, NativeCommand, Type, Value } from '../types.js';

export interface CommandInfo {
  readonly name: string;
  readonly description?: string;
  readonly details?: string;
  readonly usage?: string;
  readonly example?: string;
  readonly category?: string;
  readonly examples?: readonly CommandExample[];
  readonly signatures?: NativeCommand['signatures'];
}

export interface CommandExample {
  readonly description: string;
  readonly source: string;
  /** Optional setup, executed in an isolated host before the example. */
  readonly setup?: string;
  /** Raw emitted values, checked by the documentation tests when supplied. */
  readonly expected?: readonly Value[];
}

/** A pure command uses the same metadata and signatures as host commands. */
export interface ValueCommand extends Omit<CommandInfo, 'signatures'>, NativeCommand {
  execute(
    args: readonly Value[],
    typeArgument?: Type,
    context?: NativeCallContext,
  ): { value: Value } | Promise<{ value: Value }>;
}

/** Add a pipeline form of an existing positional value operation. */
export function withPipeline(command: ValueCommand, position: number): ValueCommand {
  return {
    ...command,
    signatures: [
      ...command.signatures,
      ...command.signatures.map((signature) => ({
        ...signature,
        input: signature.parameters[position],
        parameters: signature.parameters.filter((_, i) => i !== position),
        parameterDocs: signature.parameterDocs?.filter((_, i) => i !== position),
        completion: signature.completion?.filter((_, i) => i !== position),
        minimum: signature.minimum === undefined ? undefined : signature.minimum - 1,
      })),
    ],
    execute(args, type, context) {
      const values = [...args];
      if (context?.signature.input) values.splice(position, 0, context.input!);
      return command.execute(values, type, context);
    },
  };
}

export function commandHelp(command: CommandInfo): string[] {
  return [
    'Usage: ' + (command.usage ?? command.name),
    ...(command.signatures ?? []).flatMap((signature) => {
      if (!signature.input) return [];
      const args = signature.parameters.map((_, i) => {
        const name = signature.parameterDocs?.[i]?.name ?? `arg${i + 1}`;
        return i < (signature.minimum ?? signature.parameters.length) ? `<${name}>` : `[${name}]`;
      });
      if (signature.rest) args.push(`[${signature.restName ?? 'args'}...]`);
      if (signature.callback) args.push(`{|item| ...}`);
      return [
        [
          'Pipeline:',
          typeName(signature.input),
          '|',
          command.name + (signature.typeParameter ? '<Type>' : ''),
          ...(signature.prefix ?? []),
          ...args,
          '->',
          typeName(signature.result),
        ].join(' '),
      ];
    }),
    ...(command.description ? [command.description] : []),
    ...(command.details ? [command.details] : []),
    ...(command.example ? ['Example: ' + command.example] : []),
    ...(!command.example && command.examples?.[0]
      ? ['Example: ' + command.examples[0].source]
      : []),
  ];
}
