// Local state of the pilot, outside the repository, owner-only permissions:
//   holders/<address>.json  the holder's Semaphore identity (private key) and attestation result
//   group.json              identity commitments in the order they were added to the on-chain group
// No nationality, domicile or permit is ever written here: only the result of the BewG check.
// Back-ups of this folder would keep Semaphore private keys: keep it out of them.

import { mkdirSync, readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export function defaultStateDir(env = process.env) {
  return env.STATE_DIR || join(homedir(), '.local', 'share', 'lex-koller-zk-eligibility');
}

export class Store {
  #dir;

  constructor(dir) {
    this.#dir = dir;
    for (const d of [dir, join(dir, 'holders')]) {
      mkdirSync(d, { recursive: true, mode: 0o700 });
      chmodSync(d, 0o700);
    }
  }

  #holderFile(address) {
    if (!/^0x[0-9a-fA-F]{40}$/.test(address)) throw new Error('Invalid address');
    return join(this.#dir, 'holders', `${address.toLowerCase()}.json`);
  }

  getHolder(address) {
    const f = this.#holderFile(address);
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
  }

  putHolder(address, data) {
    writeFileSync(this.#holderFile(address), JSON.stringify(data), { mode: 0o600 });
  }

  members() {
    const f = join(this.#dir, 'group.json');
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [];
  }

  setMembers(list) {
    writeFileSync(join(this.#dir, 'group.json'), JSON.stringify(list), { mode: 0o600 });
  }
}
