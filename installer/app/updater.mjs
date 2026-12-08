import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isNewerVersion, stagePatch } from './patch-update.mjs';

const repository = 'setitik-hitam/central-studio';
const api = 'https://api.github.com/repos/' + repository;
const raw = 'https://raw.githubusercontent.com/' + repository + '/';
const installerName = 'Central-Studio-Setup.exe';
const maxInstallerBytes = 32 * 1024 * 1024;
const gitHash = /^[a-f0-9]{40}$/;

async function fetchRelease(url, timeout, accept) {
  const headers = accept ? { Accept: accept } : undefined;
  const response = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error('GitHub tidak dapat dihubungi.');
  return response;
}

export async function newerVersion(currentVersion, ref = 'main') {
  const cacheKey = ref === 'main' ? '?check=' + Math.floor(Date.now() / 60000) : '';
  const { version } = await (await fetchRelease(raw + ref + '/version.json' + cacheKey, 5000)).json();
  if (typeof version !== 'string' || !/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version)) {
    throw new Error('Informasi versi GitHub tidak valid.');
  }
  return isNewerVersion(version, currentVersion) ? version : null;
}

export async function prepareUpdate(currentVersion, paths) {
  const release = await fetchRelease(api + '/git/ref/heads/main', 10000, 'application/vnd.github+json');
  const { object } = await release.json();
  if (object?.type !== 'commit' || typeof object.sha !== 'string' || !gitHash.test(object.sha)) {
    throw new Error('Rilis GitHub tidak dapat diverifikasi.');
  }
  const version = await newerVersion(currentVersion, object.sha);
  if (!version) return null;

  if (paths) {
    const manifestResponse = await fetch(raw + object.sha + '/patch-manifest.json', {
      redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (manifestResponse.status !== 404) {
      if (!manifestResponse.ok) throw Error('Daftar file pembaruan tidak dapat diunduh.');
      const manifest = await manifestResponse.json();
      const patch = await stagePatch(paths.base, paths.runtime, version, manifest,
        (name) => fetchRelease(raw + object.sha + '/installer/app/' + name, 15000));
      if (patch) return { version, patch };
    }
  }

  const info = await fetchRelease(api + '/contents/' + installerName + '?ref=' + object.sha,
    10000, 'application/vnd.github.object+json');
  const { sha, size, type } = await info.json();
  if (type !== 'file' || typeof sha !== 'string' || !gitHash.test(sha) ||
      !Number.isSafeInteger(size) || size < 2 || size > maxInstallerBytes) {
    throw new Error('Metadata installer dari GitHub tidak valid.');
  }
  const download = await fetchRelease(raw + object.sha + '/' + installerName, 90000);
  const bytes = Buffer.alloc(size);
  let offset = 0;
  for await (const chunk of download.body) {
    if (offset + chunk.length > size) throw new Error('Ukuran installer tidak cocok.');
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  const actual = createHash('sha1').update('blob ' + size + '\0').update(bytes).digest('hex');
  if (offset !== size || bytes[0] !== 0x4d || bytes[1] !== 0x5a || actual !== sha) {
    throw new Error('File installer gagal diverifikasi.');
  }
  return { version, bytes };
}

export async function openInstaller(bytes) {
  const folder = await mkdtemp(join(tmpdir(), 'central-studio-update-'));
  const installer = join(folder, installerName);
  const discard = async () => {
    await unlink(installer).catch(() => {});
    await rmdir(folder).catch(() => {});
  };
  try {
    await writeFile(installer, bytes, { flag: 'wx' });
    await writeFile(installer + ':Zone.Identifier', '[ZoneTransfer]\r\nZoneId=3\r\n');
    const shell = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const command = "$setup = Start-Process -FilePath $env:CENTRAL_UPDATE_FILE -WindowStyle Normal -PassThru -ErrorAction Stop; [Console]::WriteLine('STARTED'); $setup.WaitForExit()";
    const launcher = spawn(shell, ['-NoProfile', '-NonInteractive', '-Command', command], {
      windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
      env: { ...process.env, CENTRAL_UPDATE_FILE: installer },
    });
    const closed = new Promise((resolve) => launcher.once('close', resolve));
    let timer;
    const opening = new Promise((resolve) => {
      launcher.once('error', () => resolve(false));
      launcher.stdout.once('data', (data) => resolve(data.toString().includes('STARTED')));
      launcher.once('close', () => resolve(false));
      timer = setTimeout(() => resolve(false), 12000);
    });
    const shown = await opening;
    clearTimeout(timer);
    launcher.stdout.unref();
    launcher.unref();
    if (shown) {
      void closed.then(discard);
      return { closed, location: 'installer' };
    }

    // Keep the verified download available if Windows needs the user to open it.
    const explorer = join(process.env.SystemRoot, 'explorer.exe');
    const folderWindow = spawn(explorer, ['/select,"' + installer + '"'], {
      detached: true, stdio: 'ignore', windowsVerbatimArguments: true,
    });
    await new Promise((resolve, reject) => {
      folderWindow.once('spawn', resolve);
      folderWindow.once('error', reject);
    });
    folderWindow.unref();
    return { closed, location: 'folder' };
  } catch (error) {
    await discard();
    throw error;
  }
}
