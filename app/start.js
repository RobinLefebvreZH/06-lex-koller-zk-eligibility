// Starts the local interface:  npm run ui
//
// 1. Reads .env (public addresses, RPC URL, keystore names) and deployments/sepolia.json.
// 2. Asks once for each keystore password, without echoing it (Enter reuses the previous one).
//    Passwords are written to owner-only files in a private temporary folder, which `cast`
//    reads, and the folder is deleted when the interface stops.
// 3. Checks that the attestation keystore administers the Semaphore group and is the rule's
//    attestation service, then serves the interface on http://127.0.0.1:<UI_PORT>.

import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Cast } from './cast.js';
import { Store, defaultStateDir } from './store.js';
import { PilotService } from './service.js';
import { createApp } from './server.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function need(name) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is missing in .env (see .env.example)`);
  return v;
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error('Run this in a terminal: passwords are typed, never passed as arguments.'));
    stdin.setRawMode(true);
    stdout.write(question);
    stdin.resume();
    let value = '';
    const onData = (buf) => {
      for (const ch of buf.toString('utf8')) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData); stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') { stdout.write('\n'); process.exit(130); }
        if (ch === '\u007f') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

const d = JSON.parse(readFileSync(join(ROOT, 'deployments', 'sepolia.json'), 'utf8'));
const deployment = { semaphore: d.semaphore, groupId: d.groupId, rule: d.contracts.BewGEligibilityRule.address, token: d.contracts.CMTATStandalone.address };
const rpcUrl = need('SEPOLIA_RPC_URL');
const admin = need('ADMIN_ACCOUNT');
const attestor = need('ATTESTOR_ACCOUNT');
const holderAccounts = need('HOLDER_ACCOUNTS').split(',').map((s) => s.trim()).filter(Boolean);

const secretDir = mkdtempSync(join(tmpdir(), 'lk-'));
process.on('exit', () => rmSync(secretDir, { recursive: true, force: true }));
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(0));

const passwordFiles = {};
let previous = '';
for (const account of [admin, attestor, ...holderAccounts]) {
  const typed = await askHidden(`Keystore password for ${account}${previous ? ' (Enter = same as previous)' : ''}: `);
  previous = typed || previous;
  passwordFiles[account] = join(secretDir, account.replace(/[^A-Za-z0-9_-]/g, '_'));
  writeFileSync(passwordFiles[account], previous, { mode: 0o600 });
}

const cast = new Cast({ rpcUrl, passwordFiles });
const addressOf = async (account) => cast.address(account).catch(() => { throw new Error(`Wrong password for ${account}, or no such keystore (cast wallet list).`); });
const attestorAddress = await addressOf(attestor);
const groupAdmin = (await cast.call(deployment.semaphore, 'getGroupAdmin(uint256)(address)', [deployment.groupId])).toLowerCase();
const ruleAttestor = (await cast.call(deployment.rule, 'ATTESTATION_SERVICE()(address)')).toLowerCase();
if (groupAdmin !== attestorAddress.toLowerCase() || ruleAttestor !== attestorAddress.toLowerCase()) {
  throw new Error(`${attestor} (${attestorAddress}) is not the attestation service of this deployment.`);
}
await addressOf(admin);
const holders = [];
for (const [i, account] of holderAccounts.entries()) {
  holders.push({ name: `Holder ${String.fromCharCode(65 + i)}`, account, address: await addressOf(account) });
}

const stateDir = defaultStateDir();
const store = new Store(stateDir);
if (process.platform === 'darwin') { try { execFileSync('tmutil', ['addexclusion', stateDir], { stdio: 'ignore' }); } catch { /* not fatal */ } }

const app = createApp({ service: new PilotService({ cast, store, deployment, admin, attestor, holders }) });
const port = await app.listen(Number(process.env.UI_PORT || 8788));
console.log(`\nLex Koller Pilot running on http://127.0.0.1:${port}`);
console.log(`Rule ${deployment.rule}, token ${deployment.token}, Semaphore group ${deployment.groupId}`);
console.log('Synthetic data only. Press Ctrl+C to stop.\n');
