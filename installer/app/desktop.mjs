import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout } from 'node:timers/promises';
import { activeRuntime } from './patch-update.mjs';

const url = 'http://127.0.0.1:8765/';
const edge = join(process.env['ProgramFiles(x86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe');
const profile = join(process.env.LOCALAPPDATA, 'Central Studio', 'Browser');
const installRoot = dirname(fileURLToPath(import.meta.url));
const version = JSON.parse(await readFile(join(installRoot, 'version.json'), 'utf8')).version;
const runtime = await activeRuntime(installRoot, version);
const ollamaPath = join(process.env.LOCALAPPDATA, 'Programs', 'Ollama');

async function ollamaReady() {
  return fetch('http://127.0.0.1:11434/api/version', { signal: AbortSignal.timeout(1500) })
    .then((response) => response.ok, () => false);
}

async function available() {
  try {
    const response = await fetch(url + 'api/status', { signal: AbortSignal.timeout(1500) });
    const status = await response.json();
    return response.ok && typeof status.ready === 'boolean' && typeof status.ollama === 'boolean';
  } catch {
    return false;
  }
}

async function launch(file, args) {
  const child = spawn(file, args, {
    detached: true, stdio: 'ignore', windowsHide: true,
    env: { ...process.env, CENTRAL_STUDIO_INSTALL_ROOT: installRoot },
  });
  await new Promise((resolve, reject) => {
    child.once('spawn', resolve);
    child.once('error', reject);
  });
  child.unref();
}

if (!existsSync(edge)) process.exit(1);
if (!(await ollamaReady())) {
  const ollamaApp = join(ollamaPath, 'ollama app.exe');
  if (existsSync(ollamaApp)) await launch(ollamaApp, []);
  else await launch(join(ollamaPath, 'ollama.exe'), ['serve']);
  for (let attempt = 0; attempt < 25 && !(await ollamaReady()); attempt++) await setTimeout(1000);
  if (!(await ollamaReady())) process.exit(1);
}
if (!(await available())) {
  await launch(process.execPath, [join(runtime, 'server.mjs')]);
  for (let attempt = 0; attempt < 24 && !(await available()); attempt++) await setTimeout(250);
  if (!(await available()) && runtime !== installRoot) {
    await launch(process.execPath, [join(installRoot, 'server.mjs')]);
    for (let attempt = 0; attempt < 24 && !(await available()); attempt++) await setTimeout(250);
  }
  if (!(await available())) process.exit(1);
}
await launch(edge, ['--app=' + url, '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check']);
await launch(fileURLToPath(new URL('./CentralTaskbar.exe', import.meta.url)), [profile]);
