import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileHash } from './app/patch-update.mjs';

const here = new URL('./', import.meta.url);
const read = (name) => readFile(new URL(name, here));
const { version } = JSON.parse(await read('../version.json'));
const compatibleWith = [
  'app/desktop.mjs', 'app/Buka Central Studio.vbs', 'app/Central.ico', 'Taskbar.cs',
  'config.yaml', 'Modelfile', 'SOUL.md', 'setup.ps1', 'stop-server.ps1', 'installer.iss', 'privacy-id.txt',
];
const generation = createHash('sha256');
for (const path of compatibleWith) {
  const bytes = await read(path);
  const content = path.endsWith('.ico') ? bytes : bytes.toString('utf8').replace(/\r\n/g, '\n')
    .replace(/^(AppVersion=|Central Studio )\d+\.\d+\.\d+$/gm, '$1<version>');
  generation.update(path).update('\0').update(content).update('\0');
}
const entries = (await readdir(new URL('app/', here)))
  .filter((name) => /^[a-z][a-z0-9-]{0,48}\.(?:m?js|html|css)$/.test(name) && name !== 'desktop.mjs')
  .sort();
const files = Object.fromEntries(await Promise.all(entries.map(async (name) => [name, fileHash(await read('app/' + name))])));
const manifest = { schema: 1, version, generation: generation.digest('hex'), files };
await writeFile(new URL('../patch-manifest.json', here), JSON.stringify(manifest, null, 2) + '\n');
