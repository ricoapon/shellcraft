import { guide } from './guide';
import { save } from './save';
import { ssh } from './ssh';
import { exit } from './exit';
import { neighbors } from './neighbors';
import { edit } from './edit';
import { vim } from './vim';
import { run } from './run';
import { mission } from './mission';
import { echo } from './echo';
import { clear } from './clear';
import { help } from './help';
import { filesystemCommands } from './filesystem';
import type { Command } from './command';
import { valueCommands } from '@shellcraft/language';
import { hostname } from './hostname';
import { version } from './version';
import { walk } from './walk';
import { workspaceList } from './workspace-list';
import { ai } from './ai';

const sharedCommands: readonly Command[] = [
  guide,
  save,
  edit,
  vim,
  run,
  echo,
  clear,
  help,
  version,
  ai,
  ...valueCommands.map((command): Command => ({
    ...command,
    execute: (args, _system, type, context) => command.execute(args, type, context),
  })),
];

export const builtinCommands: readonly Command[] = [walk, workspaceList, ...sharedCommands];

export const campaignCommands: readonly Command[] = [
  ...sharedCommands,
  ssh,
  exit,
  neighbors,
  mission,
  ...filesystemCommands,
  hostname,
];
