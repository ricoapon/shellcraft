import { completionsAt } from './completion.js';
import type { CompletionEnvironment, CompletionItem } from './completion.js';
import type { CompletionTarget } from './types.js';
import { Checker } from './checker.js';
import type { CheckedProgram, Symbols } from './checker.js';
import { LanguageError, list, typeName } from './types.js';
import type { LanguageHost, Location, Type } from './types.js';
import type { Statement, TypeNode } from './ast.js';
import { lexicalTokens } from './syntax.js';
export interface ToolSymbol {
  name: string;
  detail: string;
  type?: Type;
  source: string;
  offset: number;
  start: number;
  end: number;
  kind: 'variable' | 'command' | 'type';
}
export interface LanguageTools {
  diagnostics: { message: string; line: number; column: number }[];
  completions: CompletionItem[];
  symbols: ToolSymbol[];
  replaceFrom: number;
  replaceTo: number;
  hover?: string;
  signature?: string;
  references?: { offset: number; length: number }[];
}
export interface ToolContext {
  host: LanguageHost;
  analyze(source: string, path: string, terminal: boolean, recoverTypes?: boolean): CheckedProgram;
  declarations: Symbols;
  commands: readonly { name: string; description?: string; usage?: string }[];
  paths(
    prefix: string,
    target: Extract<CompletionTarget, { kind: 'path' }>,
    sourcePath: string,
  ): readonly { path: string; type: 'file' | 'directory' }[];
  values?: CompletionEnvironment['values'];
}
function completePrefix(partial: string): string {
  const opened: string[] = [];
  const closing: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
  for (const token of lexicalTokens(partial).tokens) {
    if (Object.hasOwn(closing, token.image)) opened.push(token.image);
    if ([')', ']', '}'].includes(token.image)) opened.pop();
  }
  return (
    partial +
    opened
      .reverse()
      .map((c) => closing[c])
      .join('')
  );
}

export function typeSyntax(t: TypeNode): string {
  if (t.element) return 'list<' + typeSyntax(t.element) + '>';
  if (t.fields)
    return (
      '{' +
      Object.entries(t.fields)
        .map(
          ([key, field]) =>
            (/^[A-Za-z_]\w*$/.test(key) ? key : JSON.stringify(key)) + ': ' + typeSyntax(field),
        )
        .join(', ') +
      '}'
    );
  return t.name;
}

export function definitionUsage(s: Extract<Statement, { kind: 'def' }>): string {
  const parameters = s.parameters.map((p) => p.name + ': ' + typeSyntax(p.type)).join(', ');
  const input = s.valueBody ? ': ' + (s.input ? typeSyntax(s.input) : 'void') : '';
  return `${s.name} [${parameters}]${input} -> ${typeSyntax(s.result)}`;
}
export function languageTools(
  source: string,
  path: string,
  offset: number,
  terminal: boolean,
  context: ToolContext,
): LanguageTools {
  offset = Math.max(0, Math.min(source.length, offset));
  const result: LanguageTools = {
    diagnostics: [],
    completions: [],
    symbols: [],
    replaceFrom: offset,
    replaceTo: offset,
  };
  let checked: CheckedProgram | undefined;
  try {
    checked = context.analyze(source, path, terminal);
  } catch (error) {
    if (error instanceof LanguageError)
      result.diagnostics.push({
        message: error.message,
        line: error.location.line,
        column: error.location.column,
      });
    else
      result.diagnostics.push({
        message: error instanceof Error ? error.message : String(error),
        line: 1,
        column: 1,
      });
  }
  // Recover complete preceding statements for completion while the current line is incomplete.
  if (!checked) {
    const partial = source.slice(0, offset).replace(/\.$/, '');
    try {
      checked = context.analyze(completePrefix(partial), path, terminal, true);
    } catch {
      /* Recover an earlier valid submission below. */
    }
    const prefix = source.slice(0, offset),
      breaks = [...prefix.matchAll(/[;\n]/g)].map((m) => m.index!);
    for (const end of checked ? [] : [...breaks.reverse().slice(0, 20), 0]) {
      try {
        checked = context.analyze(source.slice(0, end), path, terminal, true);
        break;
      } catch {
        /* Earlier valid prefix may still provide symbols. */
      }
    }
  }
  const aliases = checked?.symbols.aliases ?? context.declarations.aliases;
  const resolver = new Checker(
    context.host.commands(),
    terminal ? 'terminal' : 'script',
    { bindings: new Map(), functions: new Map(), aliases },
    context.host.types,
  );
  const tokens = lexicalTokens(source).tokens;
  const braces: { start: number; end: number }[] = [],
    stack: number[] = [];
  for (const t of tokens) {
    if (t.image === '{') stack.push(t.startOffset);
    if (t.image === '}') {
      const start = stack.pop();
      if (start !== undefined) braces.push({ start, end: (t.endOffset ?? t.startOffset) + 1 });
    }
  }
  for (const start of stack) braces.push({ start, end: source.length + 1 });
  const blockRange = (body: Statement[], fallback: { start: number; end: number }) => {
    if (!body.length) return fallback;
    return (
      braces
        .filter((b) => b.start < body[0].at.offset && b.end > body[0].at.offset)
        .sort((a, b) => b.start - a.start)[0] ?? fallback
    );
  };
  const make = (
    name: string,
    type: Type | undefined,
    kind: ToolSymbol['kind'],
    at: Location,
    scope: { start: number; end: number },
    detail?: string,
  ) => {
    const text = at.source === path ? source.slice(at.offset) : '';
    const match =
      kind === 'variable'
        ? new RegExp('^(?:let|mut|for)\\s+(' + name + ')').exec(text)
        : new RegExp('^(?:def|type)\\s+(' + name + ')').exec(text);
    const declaration = match ? at.offset + match[0].lastIndexOf(name) : at.offset;
    result.symbols.push({
      name,
      detail: detail ?? (type ? typeName(type) : kind),
      type,
      source: at.source,
      offset: declaration,
      start: scope.start,
      end: scope.end,
      kind,
    });
  };
  const root = { start: 0, end: source.length + 1 };
  for (const [name, type] of Object.entries(context.host.types ?? {}))
    make(name, type, 'type', { source: '<host>', offset: 0, line: 1, column: 1 }, root);
  let inFunction = false;
  const gather = (body: Statement[], scope = root, parameters = false) => {
    for (const s of body) {
      if (s.kind === 'binding') {
        const t = s.annotation ? resolver.resolve(s.annotation) : checked?.types.get(s.value);
        make(s.name, t, 'variable', s.at, scope);
      } else if (s.kind === 'def') {
        make(s.name, undefined, 'command', s.at, root, definitionUsage(s));
        if (s.at.source !== path) continue;
        const range = blockRange(s.body, scope);
        if (offset > range.start && offset < range.end) inFunction = true;
        if (s.input)
          make(
            'in',
            resolver.resolve(s.input),
            'variable',
            { ...s.at, source: '<pipeline input>' },
            range,
          );
        for (const p of s.parameters) {
          const at = { ...s.at, offset: source.indexOf(p.name, s.at.offset + s.name.length + 4) };
          make(p.name, resolver.resolve(p.type), 'variable', at, range);
        }
        gather(s.body, range, true);
      } else if (s.kind === 'for') {
        const range = blockRange(s.body, scope),
          t = checked?.types.get(s.value);
        make(s.name, t?.kind === 'list' ? t.element : undefined, 'variable', s.at, range);
        gather(s.body, range, parameters);
      } else if (s.kind === 'if') {
        gather(s.yes, blockRange(s.yes, scope), parameters);
        gather(s.no, blockRange(s.no, scope), parameters);
      } else if (s.kind === 'while') gather(s.body, blockRange(s.body, scope), parameters);
      else if (s.kind === 'type') make(s.name, aliases.get(s.name), 'type', s.at, root);
    }
  };
  try {
    if (checked) gather(checked.statements);
    for (const [expr, type] of checked?.callbackInputs ?? []) {
      if (expr.kind !== 'closure' || expr.at.source !== path) continue;
      const range = braces.find((b) => b.start === expr.at.offset);
      if (range) make(expr.parameter, type, 'variable', expr.atParameter, range);
    }
  } catch {
    /* Invalid annotations already have diagnostics. */
  }
  if (terminal)
    for (const [name, binding] of context.declarations.bindings)
      if (!result.symbols.some((s) => s.name === name && s.kind === 'variable'))
        make(
          name,
          binding.type,
          'variable',
          { source: '<previous submission>', offset: 0, line: 1, column: 1 },
          root,
        );
  if (!terminal)
    make(
      'args',
      list({ kind: 'string' }),
      'variable',
      { source: '<script arguments>', offset: 0, line: 1, column: 1 },
      root,
    );
  const visible = result.symbols.filter(
    (s) =>
      s.start <= offset &&
      s.end >= offset &&
      (s.kind !== 'variable' || s.offset < offset || s.source !== path) &&
      !(inFunction && s.kind === 'variable' && s.start === 0),
  );
  const before = source.slice(0, offset);
  const scriptInputs = new Map<string, Type>();
  for (const [name, fn] of (checked?.symbols ?? context.declarations).functions)
    if (fn.input) scriptInputs.set(name, resolver.resolve(fn.input));
  const pipelineInput = (at: number) => {
    for (const [call, resolution] of checked?.calls ?? [])
      if (call.pipe?.source === path && call.pipe.offset === at) return resolution.input;
    // Truncate the incomplete stage, then check the preceding value in its original scope.
    try {
      const prior = context.analyze(
        completePrefix(source.slice(0, at).trimEnd()),
        path,
        terminal,
        true,
      );
      return [...prior.types].filter(([expression]) => expression.at.source === path).at(-1)?.[1];
    } catch {
      return undefined;
    }
  };
  Object.assign(
    result,
    completionsAt(source, path, offset, terminal, visible, {
      commands: context.commands,
      natives: context.host.commands(),
      paths: context.paths,
      values: context.values,
      scriptInputs,
      pipelineInput,
    }),
  );
  const reference = /\$?([A-Za-z_][\w-]*)$/.exec(before)?.[1];
  if (reference)
    result.hover =
      visible.find((s) => s.name === reference)?.detail ??
      context.commands.find((c) => c.name === reference)?.usage;
  const call = /(?:^|[;(|])\s*([A-Za-z_][\w-]*)\s+[^()]*$/.exec(
    before.slice(before.lastIndexOf('\n') + 1),
  );
  if (call)
    result.signature =
      visible.find((s) => s.name === call[1] && s.kind === 'command')?.detail ??
      context.commands.find((c) => c.name === call[1])?.usage;
  const symbol = reference
    ? visible.filter((s) => s.name === reference && s.kind === 'variable').at(-1)
    : undefined;
  if (symbol && symbol.source === path) {
    result.references = [{ offset: symbol.offset, length: symbol.name.length }];
    for (const token of tokens)
      if (
        token.startOffset >= symbol.start &&
        token.startOffset < symbol.end &&
        token.image.split('.')[0] === '$' + symbol.name
      )
        result.references.push({ offset: token.startOffset + 1, length: symbol.name.length });
  }
  return result;
}
