// Interface and workflow with a simulated chain: request protection, attestation outcomes,
// rule pre-checks. Synthetic data only, no network.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import { Store } from '../../app/store.js';
import { PilotService } from '../../app/service.js';
import { createApp } from '../../app/server.js';

const A = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';
const B = '0x90F79bf6EB2c4f870365E785982E1f101E93b906';
const D = { semaphore: `0x${'1'.repeat(40)}`, groupId: 0, rule: `0x${'2'.repeat(40)}`, token: `0x${'3'.repeat(40)}` };

class FakeCast {
  sent = [];
  eligible = new Set();
  async call(to, sig, args = []) {
    if (sig.startsWith('eligibleUntil')) return this.eligible.has(args[0]) ? String(Math.floor(Date.now() / 1000) + 86400) : '0';
    if (sig.startsWith('balanceOf')) return '0';
    if (sig.startsWith('detectTransferRestriction')) return this.eligible.has(args[1]) ? '0' : '70';
    if (sig.startsWith('messageForTransferRestriction')) return '"BewG: recipient has no valid eligibility proof"';
    throw new Error(`unexpected call ${sig}`);
  }
  async send(account, to, sig, args) {
    this.sent.push({ account, to, sig, args });
    return `0x${String(this.sent.length).padStart(64, '0')}`;
  }
}

async function start() {
  const dir = mkdtempSync(join(tmpdir(), 'lk-test-'));
  const cast = new FakeCast();
  const holders = [{ name: 'Holder A', account: 'a', address: A }, { name: 'Holder B', account: 'b', address: B }];
  const service = new PilotService({ cast, store: new Store(dir), deployment: D, admin: 'admin', attestor: 'attestor', holders });
  const app = createApp({ service });
  const port = await app.listen(0);
  const call = (path, body, headers = {}) => fetch(`http://127.0.0.1:${port}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'X-Session-Token': app.token, 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { app, call, cast, dir, port };
}

test('an eligible holder is added to the group; attributes are never stored', async () => {
  const { app, call, cast, dir } = await start();
  try {
    const r = await (await call(`/api/holders/${A}/attest`, { nationality: 'EU_EFTA', lawfulActualDomicileInCH: true, settlementPermit: false, ownAccount: true })).json();
    assert.equal(r.decision.eligible, true);
    assert.equal(cast.sent.length, 1);
    assert.equal(cast.sent[0].account, 'attestor');
    assert.equal(cast.sent[0].sig, 'addMember(uint256,uint256)');
    const files = readdirSync(join(dir, 'holders'));
    const saved = readFileSync(join(dir, 'holders', files[0]), 'utf8');
    assert.ok(!/EU_EFTA|nationality|domicile|permit/i.test(saved.replace(/"basis":"[^"]*"/, '')));
    assert.equal(statSync(join(dir, 'holders', files[0])).mode & 0o777, 0o600);
    assert.equal((await call(`/api/holders/${A}/attest`, { nationality: 'CH', ownAccount: true })).status, 400);
  } finally { await app.close(); }
});

test('an ineligible holder is refused and nothing is sent', async () => {
  const { app, call, cast } = await start();
  try {
    const r = await (await call(`/api/holders/${B}/attest`, { nationality: 'OTHER', lawfulActualDomicileInCH: true, settlementPermit: false, ownAccount: true })).json();
    assert.equal(r.decision.eligible, false);
    assert.equal(r.decision.basis, 'Art. 5 para. 1 lit. abis BewG');
    assert.equal(cast.sent.length, 0);
  } finally { await app.close(); }
});

test('a blocked mint or transfer is reported with the rule message and never sent', async () => {
  const { app, call, cast } = await start();
  try {
    const m = await (await call('/api/mint', { to: B })).json();
    assert.deepEqual(m.blocked, { code: 70, message: 'BewG: recipient has no valid eligibility proof' });
    cast.eligible.add(B);
    const ok = await (await call('/api/mint', { to: B })).json();
    assert.match(ok.tx, /^0x/);
    assert.equal(cast.sent.at(-1).account, 'admin');
    const t = await (await call('/api/transfer', { from: B, to: A })).json();
    assert.equal(t.blocked.code, 70);
    assert.equal(cast.sent.length, 1);
  } finally { await app.close(); }
});

test('requests without the session token, or for another host, are refused', async () => {
  const { app, call, port } = await start();
  try {
    assert.equal((await call('/api/holders', undefined, { 'X-Session-Token': 'x' })).status, 403);
    const status = await new Promise((resolve, reject) => {
      request({ host: '127.0.0.1', port, path: '/api/holders', headers: { Host: 'evil.example', 'X-Session-Token': app.token } }, (r) => { r.resume(); resolve(r.statusCode); }).on('error', reject).end();
    });
    assert.equal(status, 421);
    assert.match((await call('/')).headers.get('content-security-policy'), /script-src 'self'/);
  } finally { await app.close(); }
});
