export type Value = string | number | boolean | Value[] | { [key: string]: Value };
export type Type =
  | { kind: 'string' | 'number' | 'bool' | 'void' | 'empty' }
  | { kind: 'list'; element: Type }
  | { kind: 'record'; fields: Record<string, Type> }
  | { kind: 'variable'; name: string };
export const string: Type = { kind: 'string' };
export const number: Type = { kind: 'number' };
export const bool: Type = { kind: 'bool' };
export const nothing: Type = { kind: 'void' };
export const list = (element: Type): Type => ({ kind: 'list', element });
export const record = (fields: Record<string, Type>): Type => ({ kind: 'record', fields });
export const generic: Type = { kind: 'variable', name: 'T' };
export const MAX_LIST_LENGTH = 10_000;

export function typeName(type: Type): string {
  if (type.kind === 'list') return `list<${typeName(type.element)}>`;
  if (type.kind === 'record')
    return `{${Object.entries(type.fields)
      .map(([k, t]) => `${/^[A-Za-z_]\w*$/.test(k) ? k : JSON.stringify(k)}: ${typeName(t)}`)
      .join(', ')}}`;
  if (type.kind === 'variable') return type.name;
  return type.kind;
}
export function compatible(actual: Type, expected: Type): boolean {
  if (actual.kind === 'empty') return expected.kind !== 'void';
  if (expected.kind === 'variable') return actual.kind !== 'void';
  if (actual.kind !== expected.kind) return false;
  if (actual.kind === 'list' && expected.kind === 'list')
    return compatible(actual.element, expected.element);
  if (actual.kind === 'record' && expected.kind === 'record')
    return Object.entries(expected.fields).every(
      ([k, t]) => Object.hasOwn(actual.fields, k) && compatible(actual.fields[k], t),
    );
  return true;
}
export function equal(a: Value, b: Value): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => equal(v, b[i]));
  if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]))
    );
  }
  return false;
}
export function validateValue(value: unknown, type: Type, path = ''): Value {
  if (type.kind === 'list' && Array.isArray(value)) {
    if (value.length > MAX_LIST_LENGTH)
      throw new Error(`${path || 'JSON input'} exceeds the list size limit.`);
    return value.map((v, i) => validateValue(v, type.element, `${path}[${i}]`));
  }
  if (
    type.kind === 'record' &&
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    const out: Record<string, Value> = Object.create(null);
    for (const [key, field] of Object.entries(type.fields)) {
      const fieldPath = /^[A-Za-z_]\w*$/.test(key)
        ? (path ? path + '.' : '') + key
        : path + '[' + JSON.stringify(key) + ']';
      if (!Object.hasOwn(value, key))
        throw new Error(`Missing field: ${fieldPath} (expected ${typeName(field)}).`);
      out[key] = validateValue((value as Record<string, unknown>)[key], field, fieldPath);
    }
    return out;
  }
  if (
    (type.kind === 'string' && typeof value === 'string') ||
    (type.kind === 'bool' && typeof value === 'boolean') ||
    (type.kind === 'number' && typeof value === 'number' && Number.isFinite(value))
  )
    return value as Value;
  const actual =
    value === null
      ? 'null'
      : Array.isArray(value)
        ? 'list'
        : typeof value === 'object'
          ? 'record'
          : typeof value === 'boolean'
            ? 'bool'
            : typeof value === 'number' && !Number.isFinite(value)
              ? 'non-finite number'
              : typeof value;
  throw new Error(`Expected ${typeName(type)} at ${path || 'JSON input'}, got ${actual}.`);
}

/** Check the native contract without projecting away extra record fields. */
export function checkResult(value: Value | undefined, type: Type, tick: () => void): boolean {
  tick();
  if (type.kind === 'void') return value === undefined;
  if (value === undefined || value === null) return false;
  if (type.kind === 'list')
    return Array.isArray(value) && value.every((item) => checkResult(item, type.element, tick));
  if (type.kind === 'record')
    return (
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.entries(type.fields).every(
        ([key, field]) => Object.hasOwn(value, key) && checkResult(value[key], field, tick),
      )
    );
  if (type.kind === 'number') return typeof value === 'number' && Number.isFinite(value);
  if (type.kind === 'bool') return typeof value === 'boolean';
  return type.kind === 'empty' || (type.kind === 'string' && typeof value === 'string');
}

export type CompletionTarget =
  | {
      kind: 'path';
      scope: string;
      entries?: 'file' | 'directory';
      extension?: string;
    }
  | { kind: 'command' }
  | { kind: 'provider'; name: string }
  | { kind: 'choices'; values: readonly string[] };
export interface Signature {
  /** Pipeline input is separate from positional parameters. */
  input?: Type;
  /** An inline callback follows the ordinary positional arguments. */
  callback?: { parameter: Type; result: Type };
  /** Accept unquoted literal strings independently of completing them. */
  bareWords?: boolean;
  /** Derive a result type from statically known path arguments. */
  resolveResult?(input: Type, arguments_: readonly (string | number | undefined)[]): Type;
  /** Player-facing argument documentation, in the same order as parameters. */
  parameterDocs?: readonly { name: string; description: string }[];
  restName?: string;
  /** Declared path/identifier roles allow bare shell arguments and drive completion. */
  completion?: readonly (CompletionTarget | undefined)[];
  parameters: Type[];
  result: Type;
  minimum?: number;
  rest?: Type;
  /** Literal subcommand words, before the typed parameters. */
  prefix?: string[];
  terminalOnly?: boolean;
  typeParameter?: boolean;
}
export interface NativeCallContext {
  signature: Signature;
  input?: Value;
  callback?(value: Value): Promise<Value>;
}
export interface NativeCommand {
  readonly name: string;
  signatures: readonly Signature[];
  /** Registry-derived help, supplied only while the command is visible. */
  help?: readonly string[];
  /** False when a command explicitly displays its result itself. */
  autoDisplay?: boolean;
}
export interface LanguageHost {
  /** Named types supplied by the embedding application. */
  readonly types?: Readonly<Record<string, Type>>;
  commands(): readonly NativeCommand[];
  invoke(
    name: string,
    args: Value[],
    typeArgument?: Type,
    context?: NativeCallContext,
  ): Promise<Value | undefined>;
  read(path: string): string;
  /** Resolve and authorize an import. Without this capability imports are disabled. */
  resolveImport?(specifier: string, source: string): string;
  display(value: Value): void;
}
export interface Location {
  source: string;
  line: number;
  column: number;
  offset: number;
}
export class LanguageError extends Error {
  constructor(
    readonly location: Location,
    message: string,
    readonly incomplete = false,
  ) {
    super(`${location.source}:${location.line}:${location.column}: ${message}`);
    this.name = 'LanguageError';
  }
}
