import { access, mkdir, mkdtemp, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

// Keep Hermes' existing CLI and cancel the exact turn it admitted to its gateway.
const entry = String.raw`
import asyncio, json, os, sys
from pathlib import Path

sys.path.insert(0, os.environ["CS_HERMES_SOURCE"])
try:
    from hermes_cli.gateway_chat_view import GatewayChatView
    from hermes_cli.gateway_client import GatewayClientError
    from hermes_cli.main import main
except ImportError:
    print('{"type":"cs_control","status":"unsupported"}', flush=True)
    sys.exit(78)

submit = GatewayChatView.submit
cancel_file = Path(os.environ["CS_HERMES_CANCEL_FILE"])

def report(status):
    print(json.dumps({"type": "cs_control", "status": status}), flush=True)

async def watch(view, session_id, admission):
    while admission not in view.completions:
        if cancel_file.is_file():
            try:
                try:
                    await view.client.rpc("prompt.cancel", session_id=session_id, admission_id=admission)
                except GatewayClientError as exc:
                    if str(exc) != "stale_generation":
                        raise
                    receipt = await view.client.rpc("prompt.receipt", session_id=session_id, admission_id=admission)
                    if receipt.get("status") == "started":
                        try:
                            await view.client.rpc("session.interrupt", session_id=session_id,
                                                  execution_generation=receipt["execution_generation"])
                        except GatewayClientError as race:
                            if str(race) != "stale_generation":
                                raise
                            settled = await view.client.rpc("prompt.receipt", session_id=session_id, admission_id=admission)
                            if settled.get("status") != "terminal":
                                raise
                    elif receipt.get("status") != "terminal":
                        raise
                report("accepted")
                return
            except Exception:
                cancel_file.unlink(missing_ok=True)
                report("failed")
        await asyncio.sleep(0.2)

async def submit_with_cancel(self, text):
    if cancel_file.is_file():
        report("cancelled")
        raise SystemExit(130)
    receipt = await submit(self, text)
    admission = (receipt or {}).get("admission_id")
    if admission:
        report("admitted")
        asyncio.create_task(watch(self, self.session_id, admission))
    return receipt

GatewayChatView.submit = submit_with_cancel
sys.argv = ["hermes", *sys.argv[1:]]
report("ready")
main()
`;

async function installedPython(home) {
  const directory = join(home, 'installs');
  const installs = await readdir(directory, { withFileTypes: true }).catch(() => []);
  const runtimes = [];
  for (const install of installs.filter((item) => item.isDirectory())) {
    const environments = join(directory, install.name, 'environments');
    for (const env of await readdir(environments, { withFileTypes: true }).catch(() => [])) {
      if (!env.isDirectory()) continue;
      const file = join(environments, env.name, 'venv', 'Scripts', 'python.exe');
      const info = await stat(file).catch(() => null);
      if (info?.isFile()) runtimes.push({ file, time: info.mtimeMs });
    }
  }
  return runtimes.sort((a, b) => b.time - a.time)[0]?.file;
}

export async function hermesControl(executable) {
  const home = dirname(dirname(executable));
  const source = join(home, 'hermes-agent');
  const available = await access(join(source, 'hermes_cli', 'gateway_chat_view.py')).then(() => true, () => false);
  const python = available ? await installedPython(home) : null;
  if (!python) return null;
  const temp = tmpdir();
  await mkdir(temp, { recursive: true });
  const folder = await mkdtemp(join(temp, 'central-studio-turn-'));
  const cancelFile = join(folder, 'cancel');
  return {
    python, prefix: ['-c', entry], folder, cancelFile,
    env: { CS_HERMES_SOURCE: source, CS_HERMES_CANCEL_FILE: cancelFile },
    stop: () => writeFile(cancelFile, '', { flag: 'w' }),
  };
}
