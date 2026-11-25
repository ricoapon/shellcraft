import { stringArguments, type Command } from './command';
import { list, nothing, string } from '@shellcraft/language';
import { gameTypes } from '../core/language';
export const filesystemCommands: readonly Command[] = [
  {
    name: 'pwd',
    category: 'Filesystem',
    examples: [{ description: 'Show your working directory', source: 'pwd', expected: ['/home'] }],
    usage: 'pwd',
    description: 'Show the current directory.',
    signatures: [{ parameters: [], result: string }],
    execute: (_args, system) => ({ value: system.filesystem.directory() }),
  },
  {
    name: 'ls',
    category: 'Filesystem',
    examples: [
      {
        description: 'Inspect a directory',
        setup: 'mkdir /home/example\nwrite /home/example/note.txt "hello"',
        source: 'ls /home/example',
        expected: [[{ name: 'note.txt', path: '/home/example/note.txt', type: 'file' }]],
      },
    ],
    usage: 'ls [path]',
    description: 'List file records.',
    details:
      'List immediate children, including dotfiles, sorted by name. A file path returns a one-element list.',
    signatures: [
      {
        completion: [{ kind: 'path', scope: 'host' }],
        parameterDocs: [
          {
            name: 'path',
            description:
              'File or directory on the current host; defaults to the working directory.',
          },
        ],
        parameters: [string],
        minimum: 0,
        result: list(gameTypes.File),
      },
    ],
    execute(args, system) {
      const [path = '.'] = stringArguments(args),
        entry = system.filesystem.stat(path),
        entries = entry.type === 'file' ? [entry] : [...system.filesystem.list(path)];
      return {
        value: entries
          .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
          .map((e) => ({ ...e })),
      };
    },
  },
  {
    name: 'cd',
    category: 'Filesystem',
    examples: [
      {
        description: 'Change directory',
        setup: 'mkdir /home/example',
        source: 'cd /home/example\npwd',
        expected: ['/home/example'],
      },
    ],
    usage: 'cd <path>',
    description: 'Change the current directory.',
    signatures: [
      {
        completion: [{ kind: 'path', scope: 'host', entries: 'directory' }],
        parameterDocs: [{ name: 'path', description: 'Directory on the current host.' }],
        parameters: [string],
        result: nothing,
      },
    ],
    execute(args, system) {
      system.filesystem.cd(stringArguments(args)[0]);
      return {};
    },
  },
  {
    name: 'cat',
    category: 'Filesystem',
    examples: [
      {
        description: 'Read a file',
        setup: 'write /home/example.txt "hello"',
        source: 'cat /home/example.txt',
        expected: ['hello'],
      },
    ],
    usage: 'cat <path>',
    description: 'Read file text.',
    details:
      'Read one path. Wildcard expansion is not supported; use ls to find files. Quote "*" to read a file literally named *.',
    signatures: [
      {
        completion: [{ kind: 'path', scope: 'host', entries: 'file' }],
        parameterDocs: [
          {
            name: 'path',
            description: 'One file on the current host. Wildcards are not expanded.',
          },
        ],
        parameters: [string],
        result: string,
      },
    ],
    execute: (args, system) => ({ value: system.filesystem.read(stringArguments(args)[0]) }),
  },
  {
    name: 'write',
    category: 'Filesystem',
    examples: [
      {
        description: 'Create a workspace note',
        source: 'write /home/example.txt "hello"',
        expected: [],
      },
    ],
    usage: 'write <path> <text>',
    description: 'Create or replace a file.',
    details:
      'The parent must exist. Level evidence is read-only. Text values require double quotes; paths may be bare.',
    signatures: [
      {
        completion: [{ kind: 'path', scope: 'host' }],
        parameterDocs: [
          { name: 'path', description: 'Writable file path; the parent directory must exist.' },
          { name: 'text', description: 'Text to write. Existing content is replaced.' },
        ],
        parameters: [string, string],
        result: nothing,
      },
    ],
    execute(args, system) {
      const [path, text] = stringArguments(args);
      system.filesystem.write(path, text);
      return {};
    },
  },
  {
    name: 'mkdir',
    category: 'Filesystem',
    examples: [
      { description: 'Create a workspace directory', source: 'mkdir /home/example', expected: [] },
    ],
    usage: 'mkdir <path>',
    description: 'Create a directory.',
    signatures: [
      {
        completion: [{ kind: 'path', scope: 'host', entries: 'directory' }],
        parameterDocs: [
          { name: 'path', description: 'New directory path; the parent must exist.' },
        ],
        parameters: [string],
        result: nothing,
      },
    ],
    execute(args, system) {
      system.filesystem.mkdir(stringArguments(args)[0]);
      return {};
    },
  },
  {
    name: 'rm',
    category: 'Filesystem',
    examples: [
      {
        description: 'Remove a workspace note',
        setup: 'write /home/example.txt "temporary"',
        source: 'rm /home/example.txt',
        expected: [],
      },
    ],
    usage: 'rm <path>',
    description: 'Remove a file.',
    details: 'Accepts one file; directories are rejected.',
    signatures: [
      {
        completion: [{ kind: 'path', scope: 'host', entries: 'file' }],
        parameterDocs: [
          { name: 'path', description: 'Writable file to remove. Directories are not accepted.' },
        ],
        parameters: [string],
        result: nothing,
      },
    ],
    execute(args, system) {
      system.filesystem.remove(stringArguments(args)[0]);
      return {};
    },
  },
];
