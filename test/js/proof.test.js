// A real Semaphore proof, checked with the circuit's own verification key (no network, no chain).

import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { groth16 } from 'snarkjs';
import { Identity } from '@semaphore-protocol/identity';
import { Group } from '@semaphore-protocol/group';
import { unpackGroth16Proof } from '@zk-kit/utils/proof-packing';
import { generateProof, hashToField, proofTuple } from '../../app/proof.js';

const require = createRequire(import.meta.url);
const ARTIFACTS = dirname(require.resolve('@zk-kit/semaphore-artifacts/package.json'));

// snarkjs keeps a pool of worker threads for the curve; release it so the test process can exit.
after(async () => { await globalThis.curve_bn128?.terminate(); });

async function verify(p) {
  const vkey = JSON.parse(readFileSync(join(ARTIFACTS, `semaphore-${p.merkleTreeDepth}.json`), 'utf8'));
  return groth16.verify(vkey, [p.merkleTreeRoot, p.nullifier, hashToField(p.message), hashToField(p.scope)], unpackGroth16Proof(p.points));
}

test('a member proves membership bound to its wallet and scope', { timeout: 120_000 }, async () => {
  const alice = new Identity();
  const group = new Group([new Identity().commitment, alice.commitment, new Identity().commitment]);
  const wallet = 0x70997970c51812dc3a010c7d01b50e0d17dc79c8n;
  const p = await generateProof(alice, group, wallet, 42n);
  assert.equal(p.message, wallet.toString());
  assert.equal(p.merkleTreeRoot, group.root.toString());
  assert.equal(await verify(p), true);
  assert.equal(await verify({ ...p, message: (wallet + 1n).toString() }), false);
  assert.match(proofTuple(p), /^\(\d+,\d+,\d+,\d+,42,\[(\d+,){7}\d+\]\)$/);
});

test('a non-member cannot build a proof', async () => {
  const group = new Group([new Identity().commitment]);
  await assert.rejects(generateProof(new Identity(), group, 1n, 1n), /not a member/);
});
