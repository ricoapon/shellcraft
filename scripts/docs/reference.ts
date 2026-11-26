import { builtinCommands } from '../../src/commands';
import { gameTypes } from '../../src/core/language';
import { typeName, valueCommands } from '@shellcraft/language';
import type { CommandInfo, NativeCommand, Signature, Type } from '@shellcraft/language';

type DocumentedCommand = CommandInfo & NativeCommand & { unlocked?: unknown };
const code = (text: string, language = 'text') => `\n\`\`\`${language}\n${text}\n\`\`\`\n`;
const cell = (text: string) => text.replace(/\|/g, '&#124;').replace(/\n/g, ' ');
const inline = (text: string) => '`' + text.replace(/`/g, '') + '`';
const aliases = Object.entries(gameTypes);

export function displayType(type: Type): string {
  const alias = aliases.find(([, value]) => value === type);
  if (alias) return alias[0];
  if (type.kind === 'list') return `list<${displayType(type.element)}>`;
  return typeName(type);
}

export function signatureText(command: DocumentedCommand, signature: Signature): string {
  const parts = [
    command.name + (signature.typeParameter ? '<Type>' : ''),
    ...(signature.prefix ?? []),
  ];
  signature.parameters.forEach((type, i) => {
    const argument = `${signature.parameterDocs?.[i]?.name ?? `arg${i + 1}`}: ${displayType(type)}`;
    parts.push(
      i >= (signature.minimum ?? signature.parameters.length) ? `[${argument}]` : `<${argument}>`,
    );
  });
  if (signature.rest)
    parts.push(`[${signature.restName ?? 'args'}...: ${displayType(signature.rest)}]`);
  if (signature.callback)
    parts.push(
      `{|item: ${displayType(signature.callback.parameter)}| ...} -> ${displayType(signature.callback.result)}`,
    );
  if (signature.input) parts.unshift(displayType(signature.input), '|');
  return parts.join(' ') + ' -> ' + displayType(signature.result);
}

export function commandPage(command: DocumentedCommand, section: 'library' | 'commands'): string {
  const lines = [
    '---',
    `title: ${JSON.stringify(command.name)}`,
    `description: ${JSON.stringify(command.description ?? '')}`,
    '---',
    `# ${command.name}`,
    '',
    command.description ?? '',
    '',
    `<span class="command-origin">${section === 'library' ? 'STANDARD LIBRARY' : 'GAME COMMAND'} / ${command.category ?? 'General'}</span>`,
    '',
    command.details ?? '',
    '',
    ...(command.unlocked
      ? [
          '::: info Availability',
          'This command is available only in the appropriate game environment. Use `help` in the game to see currently available commands.',
          ':::',
          '',
        ]
      : []),
    '## Usage',
    code(command.usage ?? command.name),
    'Signatures below are reference notation: angle brackets mark required arguments; square brackets mark optional arguments. Write ordinary calls as shown in the examples.',
    '',
  ];
  for (const signature of command.signatures) {
    lines.push(
      `### ${[command.name, ...(signature.prefix ?? [])].join(' ')}${signature.input ? ' with pipeline input' : ''}`,
      code(signatureText(command, signature)),
    );
    if (signature.terminalOnly)
      lines.push('**Terminal only.** This overload cannot be called from a script.', '');
    if (signature.typeParameter)
      lines.push(
        'Supply the expected result type between `<` and `>`. The returned value is checked against that type.',
        '',
      );
    if (signature.parameters.length || signature.rest) {
      lines.push('| Argument | Type | Required | Description |', '| --- | --- | --- | --- |');
      signature.parameters.forEach((type, i) => {
        const doc = signature.parameterDocs?.[i];
        lines.push(
          `| ${inline(doc?.name ?? `arg${i + 1}`)} | ${inline(cell(displayType(type)))} | ${i < (signature.minimum ?? signature.parameters.length) ? 'Yes' : 'No'} | ${cell(doc?.description ?? '')} |`,
        );
      });
      if (signature.rest)
        lines.push(
          `| ${inline(signature.restName ?? 'args')}... | ${inline(displayType(signature.rest))} | No | Additional positional arguments. |`,
        );
      lines.push('');
    }
    lines.push(
      signature.resolveResult
        ? 'The result type follows the selected field or row shape.'
        : '**Returns:** ' + inline(displayType(signature.result)) + '.',
      '',
    );
  }
  if (command.autoDisplay === false)
    lines.push(
      'This command handles its own display. Capturing its result does not suppress its explicit output.',
      '',
    );
  const examples =
    command.examples ??
    (command.example ? [{ description: 'Example', source: command.example }] : []);
  if (examples.length) lines.push('## Examples', '');
  for (const example of examples) {
    lines.push(`### ${example.description}`, '');
    if ('setup' in example && example.setup)
      lines.push('Run this setup in your home workspace:', code(example.setup, 'sc'));
    lines.push(code(example.source, 'sc'));
    if ('expected' in example && example.expected?.length)
      lines.push(
        'Returned / emitted values:',
        code(example.expected.map((value) => JSON.stringify(value, null, 2)).join('\n')),
      );
  }
  lines.push(
    '---',
    '',
    'This reference is generated from the same TypeScript definitions used by execution and built-in help. Edit the command definition to update it.',
    '',
  );
  return lines.join('\n');
}

export function referenceData() {
  const library = [...valueCommands].sort((a, b) => a.name.localeCompare(b.name));
  const standardNames = new Set(library.map((command) => command.name));
  const commands = builtinCommands
    .filter((command) => !standardNames.has(command.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const pages: Record<string, string> = {};
  const navigation: Record<string, { text: string; items: { text: string; link: string }[] }[]> =
    {};
  for (const [section, entries] of [
    ['library', library],
    ['commands', commands],
  ] as const) {
    const groups = new Map<string, DocumentedCommand[]>();
    for (const command of entries) {
      pages[`${section}/${command.name}.md`] = commandPage(command, section);
      const category = command.category ?? 'General';
      groups.set(category, [...(groups.get(category) ?? []), command]);
    }
    navigation[section] = [...groups]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([text, entries]) => ({
        text,
        items: entries.map((command) => ({
          text: command.name,
          link: `/${section}/${command.name}`,
        })),
      }));
    pages[`${section}/index.md`] = [
      `# ${section === 'library' ? 'Standard library' : 'Game commands'}`,
      '',
      section === 'library'
        ? 'Pure value operations available in the terminal, scripts, and standalone language runner.'
        : 'Commands for moving around the world and using the Shellcraft workstation.',
      '',
      ...[...groups]
        .sort(([a], [b]) => a.localeCompare(b))
        .flatMap(([category, entries]) => [
          `## ${category}`,
          '',
          '| Command | Description |',
          '| --- | --- |',
          ...entries.map(
            (command) =>
              `| [${inline(command.name)}](./${command.name}) | ${cell(command.description ?? '')} |`,
          ),
          '',
        ]),
    ].join('\n');
  }
  return { pages, navigation };
}
