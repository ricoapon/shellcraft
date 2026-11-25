import {
  LanguageError,
  bool,
  compatible,
  list,
  nothing,
  number,
  record,
  string,
  typeName,
} from './types.js';
import type { LanguageHost, NativeCommand, Signature, Type } from './types.js';
import type { Call, Expr, Statement, TypeNode } from './ast.js';
const matchesWord = (argument: Expr | undefined, word: string) =>
  (argument?.kind === 'word' || argument?.kind === 'literal') && argument.value === word;
export type Definition = Extract<Statement, { kind: 'def' }>;
export interface Binding {
  type: Type;
  mutable: boolean;
}
export interface Symbols {
  bindings: Map<string, Binding>;
  functions: Map<string, Definition>;
  aliases: Map<string, Type>;
}
export const emptySymbols = (types: Readonly<Record<string, Type>> = {}): Symbols => ({
  bindings: new Map(),
  functions: new Map(),
  aliases: new Map(Object.entries(types)),
});
export interface CheckedProgram {
  statements: Statement[];
  symbols: Symbols;
  types: Map<Expr, Type>;
  calls: Map<Call, { signature: Signature; result: Type; input?: Type; typeArgument?: Type }>;
  callbackInputs: Map<Expr, Type>;
}
export class Checker {
  private symbols: Symbols;
  private types = new Map<Expr, Type>();
  private calls: CheckedProgram['calls'] = new Map();
  private callbackInputs: CheckedProgram['callbackInputs'] = new Map();
  private signatures = new Map<string, Signature>();
  private natives: Map<string, NativeCommand>;
  constructor(
    commands: ReturnType<LanguageHost['commands']>,
    private mode: 'terminal' | 'script',
    previous = emptySymbols(),
    private readonly hostTypes: Readonly<Record<string, Type>> = {},
  ) {
    this.symbols = {
      bindings: new Map(previous.bindings),
      functions: new Map(previous.functions),
      aliases: new Map(previous.aliases),
    };
    this.natives = new Map(commands.map((c) => [c.name, c]));
  }
  check(statements: Statement[], recoverTypes = false): CheckedProgram {
    const checkBody = (check: () => void) => {
      try {
        check();
      } catch (error) {
        if (!recoverTypes || !(error instanceof LanguageError)) throw error;
      }
    };
    const aliases = new Map<string, Extract<Statement, { kind: 'type' }>>();
    const names = new Set<string>();
    for (const s of statements) {
      if (s.kind === 'type') {
        if (names.has('type:' + s.name) || Object.hasOwn(this.hostTypes, s.name))
          this.error(s, 'Duplicate type: ' + s.name);
        names.add('type:' + s.name);
        aliases.set(s.name, s);
      }
      if (s.kind === 'def') {
        if (names.has('def:' + s.name) || this.natives.has(s.name))
          this.error(s, 'Duplicate command: ' + s.name);
        names.add('def:' + s.name);
        this.symbols.functions.set(s.name, s);
      }
    }
    const resolving = new Set<string>();
    const resolveAlias = (name: string): Type | undefined => {
      const s = aliases.get(name);
      if (!s) return this.symbols.aliases.get(name);
      if (resolving.has(name)) this.error(s, 'Circular type alias: ' + name);
      resolving.add(name);
      const t = this.resolve(s.value, resolveAlias);
      resolving.delete(name);
      aliases.delete(name);
      this.symbols.aliases.set(name, t);
      return t;
    };
    for (const name of [...aliases.keys()]) resolveAlias(name);
    for (const [name, fn] of this.symbols.functions) {
      const parameters = fn.parameters.map((p) => this.resolve(p.type));
      if (parameters.some((t) => this.hasVoid(t)))
        this.error(fn, 'Parameters cannot have void type.');
      const input = fn.input ? this.resolve(fn.input) : undefined;
      if (input && this.hasVoid(input)) this.error(fn, 'Pipeline input cannot contain void.');
      this.signatures.set(name, { parameters, input, result: this.resolve(fn.result) });
    }
    for (const [name, fn] of this.symbols.functions) {
      const scope = new Map<string, Binding>();
      fn.parameters.forEach((p, i) => {
        if (scope.has(p.name)) this.error(fn, 'Duplicate parameter: ' + p.name);
        scope.set(p.name, { type: this.signatures.get(name)!.parameters[i], mutable: false });
      });
      const { input, result } = this.signatures.get(name)!;
      if (input) scope.set('in', { type: input, mutable: false });
      if (this.hasVoid(result) && result.kind !== 'void')
        this.error(fn, 'Nested void type is not allowed.');
      const tail = fn.valueBody ? { expected: result, type: nothing } : undefined;
      checkBody(() => {
        const returns = this.block(fn.body, scope, result, 0, false, tail);
        if (!returns && tail) this.require(tail.type, result, fn.body.at(-1) ?? fn);
        else if (!returns && result.kind !== 'void')
          this.error(fn, 'Function must return ' + typeName(result) + ' on every path.');
      });
    }
    const scope = new Map(this.symbols.bindings);
    if (this.mode === 'script') scope.set('args', { type: list(string), mutable: false });
    checkBody(() => this.block(statements, scope, undefined, 0, true));
    this.symbols.bindings = scope;
    return {
      statements,
      symbols: this.symbols,
      types: this.types,
      calls: this.calls,
      callbackInputs: this.callbackInputs,
    };
  }
  resolve(
    node: TypeNode,
    lookup = (name: string): Type | undefined => this.symbols.aliases.get(name),
  ): Type {
    if (node.name === 'list' && node.element) {
      const element = this.resolve(node.element, lookup);
      if (this.hasVoid(element)) this.error(node, 'A list cannot contain void.');
      return list(element);
    }
    if (node.fields) {
      const fields: Record<string, Type> = Object.create(null);
      for (const [k, n] of Object.entries(node.fields)) {
        fields[k] = this.resolve(n, lookup);
        if (this.hasVoid(fields[k])) this.error(n, 'A field cannot contain void.');
      }
      return record(fields);
    }
    const primitives: Record<string, Type> = { string, number, bool, void: nothing };
    const t = Object.hasOwn(primitives, node.name) ? primitives[node.name] : lookup(node.name);
    if (!t) this.error(node, 'Unknown type: ' + node.name);
    return t;
  }
  private hasVoid(t: Type): boolean {
    return (
      t.kind === 'void' ||
      (t.kind === 'list' && this.hasVoid(t.element)) ||
      (t.kind === 'record' && Object.values(t.fields).some((t) => this.hasVoid(t)))
    );
  }
  private error(node: { at: Expr['at'] }, message: string): never {
    throw new LanguageError(node.at, message);
  }
  private require(actual: Type, expected: Type, node: { at: Expr['at'] }) {
    if (!compatible(actual, expected))
      this.error(node, `Expected ${typeName(expected)}, got ${typeName(actual)}.`);
  }
  private block(
    body: Statement[],
    scope: Map<string, Binding>,
    result: Type | undefined,
    loops: number,
    top: boolean,
    tail?: { expected?: Type; type: Type },
    allowReturn = true,
  ): boolean {
    let returns = false;
    const declared = new Set<string>();
    for (const s of body) {
      if (s.kind === 'binding') {
        if (declared.has(s.name) || (scope.has(s.name) && !(top && this.mode === 'terminal')))
          this.error(s, 'Duplicate or shadowed binding: ' + s.name);
        const expected = s.annotation ? this.resolve(s.annotation) : undefined;
        const t = this.expression(s.value, scope, expected);
        if (expected) this.require(t, expected, s);
        const assigned = expected ?? t;
        if (this.hasVoid(assigned)) this.error(s, 'Cannot store void.');
        if (this.hasEmpty(assigned))
          this.error(s, 'Empty list requires an element type annotation.');
        scope.set(s.name, { type: assigned, mutable: s.mutable });
        declared.add(s.name);
      } else if (s.kind === 'assign') {
        const binding = scope.get(s.name);
        if (!binding) this.error(s, 'Unknown variable: $' + s.name);
        if (!binding.mutable) this.error(s, 'Cannot assign immutable variable: $' + s.name);
        this.require(this.expression(s.value, scope, binding.type), binding.type, s);
      } else if (s.kind === 'expression') {
        if (tail && s === body.at(-1)) tail.type = this.expression(s.value, scope, tail.expected);
        else this.expression(s.value, scope);
      } else if (s.kind === 'if') {
        this.require(this.expression(s.condition, scope), bool, s.condition);
        const branch = tail && s === body.at(-1) ? tail : undefined;
        const yesTail = branch && { expected: branch.expected, type: nothing };
        const noTail = branch && { expected: branch.expected, type: nothing };
        const yes = this.block(s.yes, new Map(scope), result, loops, false, yesTail, allowReturn),
          no = this.block(s.no, new Map(scope), result, loops, false, noTail, allowReturn);
        if (branch && yesTail && noTail && !(yes && no))
          branch.type = yes
            ? noTail.type
            : no
              ? yesTail.type
              : this.branchType(yesTail.type, noTail.type, s);
        returns ||= yes && no;
      } else if (s.kind === 'for') {
        const t = this.expression(s.value, scope);
        if (t.kind !== 'list' || this.hasEmpty(t)) this.error(s, 'for requires a typed list.');
        if (scope.has(s.name)) this.error(s, 'Shadowed binding: ' + s.name);
        const local = new Map(scope);
        local.set(s.name, { type: t.element, mutable: false });
        this.block(s.body, local, result, loops + 1, false, undefined, allowReturn);
      } else if (s.kind === 'while') {
        this.require(this.expression(s.condition, scope), bool, s.condition);
        this.block(s.body, new Map(scope), result, loops + 1, false, undefined, allowReturn);
      } else if (s.kind === 'break' || s.kind === 'continue') {
        if (!loops) this.error(s, s.kind + ' requires a loop.');
      } else if (s.kind === 'return') {
        if (!allowReturn) this.error(s, 'Use the final expression to produce a block value.');
        if (!result && s.value) this.error(s, 'A script can only use bare return.');
        const actual = s.value ? this.expression(s.value, scope, result) : nothing;
        this.require(actual, result ?? nothing, s);
        returns = true;
      } else if (!top) this.error(s, 'Declarations and imports must be top-level.');
    }
    return returns;
  }
  private commonType(a: Type, b: Type): Type | undefined {
    if (a.kind === 'empty') return b;
    if (b.kind === 'empty') return a;
    if (a.kind !== b.kind) return undefined;
    if (a.kind === 'list' && b.kind === 'list') {
      const element = this.commonType(a.element, b.element);
      return element && list(element);
    }
    if (a.kind === 'record' && b.kind === 'record') {
      const fields: Record<string, Type> = Object.create(null);
      for (const [key, value] of Object.entries(a.fields)) {
        if (!Object.hasOwn(b.fields, key)) continue;
        const shared = this.commonType(value, b.fields[key]);
        if (shared) fields[key] = shared;
      }
      return record(fields);
    }
    return a;
  }
  private branchType(yes: Type, no: Type, node: { at: Expr['at'] }): Type {
    const shared = this.commonType(yes, no);
    if (!shared) this.error(node, `Branches return ${typeName(yes)} and ${typeName(no)}.`);
    return shared;
  }
  private hasEmpty(t: Type): boolean {
    return (
      t.kind === 'empty' ||
      (t.kind === 'list' && this.hasEmpty(t.element)) ||
      (t.kind === 'record' && Object.values(t.fields).some((t) => this.hasEmpty(t)))
    );
  }
  private expression(e: Expr, scope: Map<string, Binding>, expected?: Type): Type {
    let t: Type;
    switch (e.kind) {
      case 'literal':
        t = typeof e.value === 'string' ? string : typeof e.value === 'number' ? number : bool;
        break;
      case 'variable': {
        const b = scope.get(e.name);
        if (!b) this.error(e, 'Unknown variable: $' + e.name);
        t = b.type;
        break;
      }
      case 'list': {
        const supplied = expected?.kind === 'list' ? expected.element : undefined;
        let element = supplied;
        for (const item of e.items) {
          const found = this.expression(item, scope, supplied);
          if (this.hasVoid(found)) this.error(item, 'Cannot store void in a list.');
          if (supplied) this.require(found, supplied, item);
          else if (element) {
            const common = this.commonType(element, found);
            if (!common) this.require(found, element, item);
            element = common ?? element;
          } else element = found;
        }
        t = list(element ?? { kind: 'empty' });
        break;
      }
      case 'record': {
        const fields: Record<string, Type> = Object.create(null);
        for (const [name, value] of Object.entries(e.fields)) {
          fields[name] = this.expression(
            value,
            scope,
            expected?.kind === 'record' ? expected.fields[name] : undefined,
          );
          if (this.hasVoid(fields[name])) this.error(value, 'Cannot store void in a record.');
        }
        t = record(fields);
        break;
      }
      case 'field': {
        const object = this.expression(e.value, scope);
        if (object.kind !== 'record' || !Object.hasOwn(object.fields, e.field))
          this.error(e, 'Unknown record field: ' + e.field);
        t = object.fields[e.field];
        break;
      }
      case 'index': {
        const object = this.expression(e.value, scope);
        if (object.kind === 'record') {
          const field = e.index.kind === 'literal' ? e.index.value : undefined;
          if (typeof field !== 'string' || !Object.hasOwn(object.fields, field))
            this.error(e.index, 'Record indexing requires a known string field.');
          this.types.set(e.index, string);
          t = object.fields[field];
          break;
        }
        if (object.kind !== 'list') this.error(e, 'Indexing requires a list.');
        this.require(this.expression(e.index, scope), number, e.index);
        t = object.element;
        break;
      }
      case 'unary':
        this.require(this.expression(e.value, scope), e.operator === 'not' ? bool : number, e);
        t = e.operator === 'not' ? bool : number;
        break;
      case 'binary': {
        const a = this.expression(e.left, scope),
          b = this.expression(e.right, scope, a);
        this.require(b, a, e.right);
        if (['and', 'or'].includes(e.operator)) {
          this.require(a, bool, e);
          t = bool;
        } else if (['==', '!='].includes(e.operator)) {
          if (this.hasVoid(a)) this.error(e, 'Cannot compare void.');
          t = bool;
        } else if (['<', '<=', '>', '>='].includes(e.operator)) {
          if (!['string', 'number'].includes(a.kind))
            this.error(e, 'Ordering requires strings or numbers.');
          t = bool;
        } else {
          if (a.kind !== 'number' && !(a.kind === 'string' && e.operator === '+'))
            this.error(e, 'Arithmetic requires numbers; + also joins strings.');
          t = a;
        }
        break;
      }
      case 'call':
        t = this.call(e, scope, expected);
        break;
      case 'pipeline':
        t = this.expression(e.head, scope);
        for (const stage of e.stages) {
          if (t.kind === 'void') this.error(stage, 'Cannot pipe a void result.');
          t = this.call(stage, scope, stage === e.stages.at(-1) ? expected : undefined, t);
          this.types.set(stage, t);
        }
        break;
      case 'range':
        this.require(this.expression(e.start, scope), number, e.start);
        this.require(this.expression(e.end, scope), number, e.end);
        t = list(number);
        break;
      case 'conditional': {
        this.require(this.expression(e.condition, scope), bool, e.condition);
        const yes = { expected, type: nothing },
          no = { expected, type: nothing };
        this.block(e.yes, new Map(scope), undefined, 0, false, yes, false);
        this.block(e.no, new Map(scope), undefined, 0, false, no, false);
        t = this.branchType(yes.type, no.type, e);
        break;
      }
      case 'closure':
        this.error(e, 'An inline closure must be passed to a command that accepts a callback.');
      case 'word':
        this.error(
          e,
          `Unquoted string ${JSON.stringify(e.value)}. Use double quotes for text or $name to reference a variable.`,
        );
    }
    this.types.set(e, t);
    return t;
  }
  private call(e: Call, scope: Map<string, Binding>, expected?: Type, input?: Type): Type {
    const signatures =
      this.natives.get(e.name)?.signatures ??
      (this.signatures.has(e.name) ? [this.signatures.get(e.name)!] : undefined);
    if (!signatures)
      this.error(e, 'Unknown command: ' + e.name + '. Run help for available commands.');
    const explicit = e.typeArgument ? this.resolve(e.typeArgument) : undefined;
    if (explicit && this.hasVoid(explicit)) this.error(e, 'A type argument cannot contain void.');
    const failures: string[] = [];
    const matchingInput = signatures.filter((signature) => !!signature.input === !!input);
    if (!matchingInput.length)
      failures.push(
        input ? `${e.name} does not accept pipeline input.` : `${e.name} requires pipeline input.`,
      );
    const specificity = Math.max(
      0,
      ...matchingInput
        .filter((s) => (s.prefix ?? []).every((word, i) => matchesWord(e.args[i], word)))
        .map((s) => s.prefix?.length ?? 0),
    );
    for (const signature of matchingInput.sort(
      (a, b) => (b.prefix?.length ?? 0) - (a.prefix?.length ?? 0),
    )) {
      const prefix = signature.prefix ?? [];
      if (prefix.length !== specificity) continue;
      if (!prefix.every((word, i) => matchesWord(e.args[i], word))) continue;
      const args = e.args.slice(prefix.length);
      const callback = signature.callback ? args.pop() : undefined;
      if (
        args.length < (signature.minimum ?? signature.parameters.length) ||
        (!signature.rest && args.length > signature.parameters.length)
      )
        continue;
      if (!!signature.typeParameter !== !!explicit) {
        failures.push(
          signature.typeParameter
            ? 'Explicit type argument required.'
            : 'Type arguments are unsupported.',
        );
        continue;
      }
      if (signature.terminalOnly && this.mode === 'script') {
        failures.push('Command is interactive-only: ' + e.name);
        continue;
      }
      const variables = new Map<string, Type>();
      if (explicit && signature.result.kind === 'variable')
        variables.set(signature.result.name, explicit);
      const substitute = (t: Type): Type =>
        t.kind === 'variable'
          ? (variables.get(t.name) ?? { kind: 'empty' })
          : t.kind === 'list'
            ? list(substitute(t.element))
            : t.kind === 'record'
              ? record(
                  Object.fromEntries(Object.entries(t.fields).map(([k, v]) => [k, substitute(v)])),
                )
              : t;
      const bind = (pattern: Type, found: Type) => {
        if (pattern.kind === 'variable' && !variables.has(pattern.name) && !this.hasEmpty(found))
          variables.set(pattern.name, found);
        else if (pattern.kind === 'list' && found.kind === 'list')
          bind(pattern.element, found.element);
        else if (pattern.kind === 'record' && found.kind === 'record')
          for (const [key, field] of Object.entries(pattern.fields))
            if (Object.hasOwn(found.fields, key)) bind(field, found.fields[key]);
      };
      const acceptsWord = (parameter: Type, index: number) =>
        !!signature.bareWords || (parameter.kind === 'string' && !!signature.completion?.[index]);
      try {
        if (input && signature.input) {
          if (!compatible(input, signature.input))
            this.error(
              e,
              `Expected ${typeName(signature.input)} pipeline input, got ${typeName(input)}.`,
            );
          bind(signature.input, input);
          if (expected) bind(signature.result, expected);
          const required = substitute(signature.input);
          if (!compatible(input, required) && !this.hasEmpty(required))
            this.error(e, `Expected ${typeName(required)} pipeline input, got ${typeName(input)}.`);
        } else if (expected) bind(signature.result, expected);
        // Check quoting before overload-specific types, so a missing $ cannot
        // be hidden by a less relevant overload's type mismatch.
        for (let i = 0; i < args.length; i++) {
          const parameter = signature.parameters[i] ?? signature.rest!;
          if (args[i].kind === 'word' && !acceptsWord(parameter, i))
            this.expression(args[i], scope);
        }
        for (let i = 0; i < args.length; i++) {
          const parameter = signature.parameters[i] ?? signature.rest!;
          const contextual = substitute(parameter);
          const argument = args[i];
          const found =
            argument.kind === 'word'
              ? string
              : this.expression(
                  argument,
                  scope,
                  this.hasEmpty(contextual) ? undefined : contextual,
                );
          this.types.set(argument, found);
          bind(parameter, found);
          const required = substitute(parameter);
          if (!this.hasEmpty(found) || !this.hasEmpty(required))
            this.require(found, required, args[i]);
          if (this.hasVoid(found)) this.error(args[i], 'Cannot pass void as an argument.');
        }
        for (let i = 0; i < args.length; i++) {
          if (args[i].kind === 'word') continue;
          const required = substitute(signature.parameters[i] ?? signature.rest!);
          if (!this.hasEmpty(required))
            this.require(this.expression(args[i], scope, required), required, args[i]);
        }
        if (signature.callback) {
          if (callback?.kind !== 'closure')
            this.error(callback ?? e, 'Expected an inline callback such as {|item| $item}.');
          const parameter = substitute(signature.callback.parameter);
          if (this.hasEmpty(parameter))
            this.error(callback, 'Cannot infer callback parameter type. Use a typed input list.');
          const local = new Map(scope);
          for (const [name, definition] of local) if (definition.mutable) local.delete(name);
          local.set(callback.parameter, { type: parameter, mutable: false });
          this.callbackInputs.set(callback, parameter);
          const wanted = substitute(signature.callback.result);
          const tail = { expected: this.hasEmpty(wanted) ? undefined : wanted, type: nothing };
          this.block(callback.body, local, undefined, 0, false, tail, false);
          if (this.hasVoid(tail.type)) this.error(callback, 'Callback must produce a value.');
          bind(signature.callback.result, tail.type);
          this.require(tail.type, substitute(signature.callback.result), callback);
        }
        if (signature.result.kind === 'variable' && !variables.has(signature.result.name)) {
          const index = signature.parameters.findIndex(
            (parameter) =>
              parameter.kind === 'variable' &&
              signature.result.kind === 'variable' &&
              parameter.name === signature.result.name,
          );
          if (index >= 0 && args[index])
            variables.set(signature.result.name, this.types.get(args[index])!);
        }
        let returned = substitute(signature.result);
        if (signature.resolveResult && input) {
          try {
            returned = signature.resolveResult(
              input,
              args.map((arg) =>
                arg.kind === 'word'
                  ? arg.value
                  : arg.kind === 'literal' &&
                      (typeof arg.value === 'string' || typeof arg.value === 'number')
                    ? arg.value
                    : undefined,
              ),
            );
          } catch (error) {
            this.error(e, error instanceof Error ? error.message : String(error));
          }
        }
        if (
          this.hasEmpty(returned) &&
          !(signature.result.kind === 'variable' && variables.has(signature.result.name))
        )
          this.error(e, 'Cannot infer result element type.');
        this.calls.set(e, { signature, result: returned, input, typeArgument: explicit });
        return returned;
      } catch (error) {
        if (!(error instanceof LanguageError)) throw error;
        failures.push(error.message);
      }
    }
    this.error(
      e,
      [
        failures.at(-1) ?? `Invalid arguments for ${e.name}.`,
        ...(this.natives.get(e.name)?.help ?? []),
      ].join('\n'),
    );
  }
}
