import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const versionPattern = /^\d{1,5}\.\d{1,5}\.\d{1,5}$/;
const hashPattern = /^[a-f0-9]{64}$/;
const requiredFiles = ['app.js', 'company-profile.mjs', 'index.html', 'patch-update.mjs', 'server.mjs', 'style.css', 'updater.mjs'];
const allowedFile = /^(?:[a-z][a-z0-9-]{0,48})\.(?:m?js|html|css)$/;
const reservedFiles = new Set(['desktop.mjs', 'launch-path.mjs']);
const maxFile = 1024 * 1024;

function canonical(bytes) {
  return Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'));
}

export function fileHash(bytes) {
  return createHash('sha256').update(canonical(bytes)).digest('hex');
}

export function isNewerVersion(incoming, current) {
  if (!versionPattern.test(incoming) || !versionPattern.test(current)) return false;
  const next = incoming.split('.').map(Number);
  const previous = current.split('.').map(Number);
  const difference = next.findIndex((part, index) => part !== previous[index]);
  return difference >= 0 && next[difference] > previous[difference];
}

export async function activeRuntime(base, baseVersion) {
  try {
    const version = (await readFile(join(base, 'active-update.txt'), 'utf8')).trim();
    if (!isNewerVersion(version, baseVersion)) return base;
    const directory = join(base, 'updates', version);
    const installed = JSON.parse(await readFile(join(directory, 'version.json'), 'utf8')).version;
    return installed === version ? directory : base;
  } catch {
    return base;
  }
}

export async function activateRuntime(base, version) {
  if (!versionPattern.test(version)) throw Error('Versi pembaruan tidak valid.');
  const temporary = join(base, 'active-update.next');
  await writeFile(temporary, version, 'utf8');
  await rename(temporary, join(base, 'active-update.txt'));
}

function manifestFiles(manifest, version) {
  const files = Object.entries(manifest?.files ?? {});
  if (manifest?.schema !== 1 || manifest.version !== version || files.length > 40 ||
      !requiredFiles.every((name) => Object.hasOwn(manifest.files ?? {}, name)) ||
      !files.every(([name, hash]) => allowedFile.test(name) && !reservedFiles.has(name) &&
        typeof hash === 'string' && hashPattern.test(hash))) {
    throw Error('Daftar file pembaruan tidak valid.');
  }
  return files;
}

async function checkedDownload(response, expected) {
  if (!response.body) throw Error('File pembaruan kosong.');
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > maxFile) throw Error('Ukuran file pembaruan melebihi batas.');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks, length);
  if (fileHash(bytes) !== expected) throw Error('File pembaruan gagal diverifikasi.');
  return bytes;
}

export async function stagePatch(base, runtime, version, manifest, fetchFile) {
  if (!versionPattern.test(version)) throw Error('Versi pembaruan tidak valid.');
  const files = manifestFiles(manifest, version);
  const local = JSON.parse(await readFile(join(base, 'patch-manifest.json'), 'utf8'));
  if (manifest.generation !== local.generation || !hashPattern.test(local.generation)) return null;
  const updates = join(base, 'updates');
  const destination = join(updates, version);
  await mkdir(updates, { recursive: true });
  const staging = await mkdtemp(join(updates, '.staging-'));
  let changed = 0;
  let committed = false;
  try {
    for (const [name, hash] of files) {
      const from = join(runtime, name);
      const to = join(staging, name);
      const localBytes = await readFile(from).catch(() => null);
      if (localBytes && fileHash(localBytes) === hash) await writeFile(to, localBytes);
      else {
        await writeFile(to, await checkedDownload(await fetchFile(name), hash));
        changed++;
      }
    }
    await copyFile(join(base, 'Central.ico'), join(staging, 'Central.ico'));
    await writeFile(join(staging, 'version.json'), JSON.stringify({ version }), 'utf8');
    await rename(staging, destination).catch(async (error) => {
      if (error.code !== 'EEXIST' && error.code !== 'EPERM' && error.code !== 'ENOTEMPTY') throw error;
      const existing = await Promise.all(files.map(async ([name, hash]) =>
        fileHash(await readFile(join(destination, name))) === hash));
      if (!existing.every(Boolean)) throw error;
    });
    committed = true;
    return { directory: destination, changed };
  } finally {
    await rm(staging, { recursive: true, force: true }).catch((error) => {
      if (!committed && error.code !== 'ENOENT') console.error(error.message);
    });
  }
}
