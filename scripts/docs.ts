import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, relative } from 'node:path';
import { createServer as createLoader } from 'vite';
import type { Plugin, ViteDevServer } from 'vite';
import { build as buildDocs, createServer as createDocsServer } from 'vitepress';
import type { referenceData } from './docs/reference';

const root = fileURLToPath(new URL('..', import.meta.url));
const docsRoot = resolve(root, 'docs/site');
type Reference = ReturnType<typeof referenceData>;

async function writeChanged(file: string, content: string): Promise<boolean> {
  let old: string | undefined;
  try {
    old = await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  if (old === content) return false;
  await mkdir(resolve(file, '..'), { recursive: true });
  await writeFile(file, content);
  return true;
}

async function generate(loader: ViteDevServer) {
  loader.moduleGraph.invalidateAll();
  const module = await loader.ssrLoadModule('/scripts/docs/reference.ts');
  const data: Reference = module.referenceData();
  for (const [name, content] of Object.entries(data.pages))
    await writeChanged(resolve(docsRoot, name), content);
  // Only these two directories contain generated files. Never remove authored pages.
  for (const section of ['library', 'commands']) {
    const directory = resolve(docsRoot, section);
    for (const entry of await readdir(directory, { withFileTypes: true }))
      if (
        entry.isFile() &&
        entry.name.endsWith('.md') &&
        !(`${section}/${entry.name}` in data.pages)
      )
        await unlink(resolve(directory, entry.name));
  }
  return writeChanged(
    resolve(docsRoot, '.generated/navigation.json'),
    JSON.stringify(data.navigation, null, 2) + '\n',
  );
}

async function documentationLoader() {
  return createLoader({
    root,
    configFile: false,
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, watch: null },
    appType: 'custom',
  });
}

/** Mount VitePress on the game's server; build it into the same deployment artifact. */
export function documentation(base: string): Plugin {
  const docsBase = base.replace(/\/$/, '') + '/docs/';
  let failed = false;
  let building = false;
  return {
    name: 'shellcraft-documentation',
    configResolved(config) {
      building = config.command === 'build';
    },
    async configureServer(server) {
      const loader = await documentationLoader();
      let docs: Awaited<ReturnType<typeof createDocsServer>> | undefined;
      let stopped = false;
      let pending: ReturnType<typeof setTimeout> | undefined;
      let updating = Promise.resolve();
      const restart = async () => {
        await docs?.close();
        if (!stopped)
          docs = await createDocsServer(
            docsRoot,
            {
              base: docsBase,
              middlewareMode: true,
              hmr: { server: server.httpServer!, path: '__docs_hmr' },
            },
            restart,
          );
      };
      try {
        await generate(loader);
        await restart();
      } catch (error) {
        await loader.close();
        await docs?.close();
        throw error;
      }
      server.middlewares.use((req, res, next) => {
        const [pathname, query] = (req.url ?? '').split('?', 2);
        if (pathname === docsBase.slice(0, -1)) {
          res.writeHead(302, {
            Location: docsBase + (req.url?.includes('?') ? '?' + req.url.split('?')[1] : ''),
          });
          res.end();
        } // Raw imports of the authored Markdown belong to the game's Vite server.
        else if (pathname.startsWith(docsBase) && docs && !new URLSearchParams(query).has('raw'))
          docs.middlewares(req, res, next);
        else next();
      });
      const changed = (file: string) => {
        const path = relative(root, file).replaceAll('\\', '/');
        if (
          !/^(src\/(commands|content|core\/language)|packages\/language\/src|scripts\/docs\/)/.test(
            path,
          )
        )
          return;
        clearTimeout(pending);
        pending = setTimeout(() => {
          updating = updating
            .then(async () => {
              if (!stopped && (await generate(loader))) await restart();
            })
            .catch((error) => server.config.logger.error(String(error)));
        }, 120);
      };
      server.watcher.on('change', changed).on('add', changed).on('unlink', changed);
      const close = server.close.bind(server);
      server.close = async () => {
        stopped = true;
        clearTimeout(pending);
        server.watcher.off('change', changed).off('add', changed).off('unlink', changed);
        await updating;
        await docs?.close();
        await loader.close();
        await close();
      };
    },
    buildEnd(error) {
      failed = !!error;
    },
    async closeBundle() {
      if (failed || !building) return;
      const loader = await documentationLoader();
      try {
        await generate(loader);
      } finally {
        await loader.close();
      }
      await buildDocs(docsRoot, { base: docsBase });
    },
  };
}
