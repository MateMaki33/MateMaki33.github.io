// Genera dist/sw.js tras el build con la lista completa de ficheros a precachear,
// para que toda la app funcione sin cobertura (sótanos, túneles, zonas rurales).
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

export default function offline() {
  return {
    name: 'madrescue-offline',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = (await walk(root)).filter((f) => !f.endsWith('sw.js') && !f.endsWith('.map'));
        const hash = createHash('sha256');
        const urls = [];
        for (const f of files) {
          const rel = relative(root, f).split(sep).join('/');
          hash.update(rel);
          hash.update(await readFile(f));
          if ((await stat(f)).size > 3_000_000) continue; // no precachear ficheros enormes
          urls.push('/' + rel.replace(/(^|\/)index\.html$/, '$1'));
        }
        const version = hash.digest('hex').slice(0, 12);
        const template = await readFile(new URL('./sw-template.js', import.meta.url), 'utf8');
        const sw = template
          .replace('__VERSION__', version)
          .replace('__PRECACHE__', JSON.stringify(urls.sort(), null, 0));
        await writeFile(join(root, 'sw.js'), sw);
        logger.info(`sw.js generado · ${urls.length} ficheros · versión ${version}`);
      },
    },
  };
}
