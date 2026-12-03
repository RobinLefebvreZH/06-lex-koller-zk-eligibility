// Semaphore v4 proof generation.
//
// Mirrors generateProof() of @semaphore-protocol/proof v4.14.5 (MIT, Ethereum Foundation):
// https://github.com/semaphore-protocol/semaphore/tree/v4.14.5/packages/proof
// That package is not used directly because it pulls in a circuit test toolchain (circomkit,
// circom_tester) and downloads circuit files at run time. Here the circuit files come from the
// pinned npm package @zk-kit/semaphore-artifacts 4.13.0, the version the official code uses,
// with integrity checked by npm through package-lock.json. The on-chain verifier rejects any
// proof that does not match the circuit, so a mistake here cannot produce a valid proof.

import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { groth16 } from 'snarkjs';
import { keccak256, toBeHex } from 'ethers';
import { packGroth16Proof } from '@zk-kit/utils/proof-packing';

const require = createRequire(import.meta.url);
const ARTIFACTS = dirname(require.resolve('@zk-kit/semaphore-artifacts/package.json'));
const MIN_DEPTH = 1;
const MAX_DEPTH = 32;

// keccak256 of a 32-byte value, shifted to fit the SNARK scalar field (as in the official code).
export function hashToField(value) {
  return (BigInt(keccak256(toBeHex(BigInt(value), 32))) >> 8n).toString();
}

export async function generateProof(identity, group, message, scope) {
  const index = group.indexOf(identity.commitment);
  if (index < 0) throw new Error('Identity is not a member of the group');
  const merkleProof = group.generateMerkleProof(index);
  const length = merkleProof.siblings.length;
  const depth = length !== 0 ? length : 1;
  if (depth < MIN_DEPTH || depth > MAX_DEPTH) throw new Error('Unsupported tree depth');
  const siblings = [...merkleProof.siblings];
  for (let i = 0; i < depth; i += 1) if (siblings[i] === undefined) siblings[i] = 0n;

  const { proof, publicSignals } = await groth16.fullProve(
    {
      secret: identity.secretScalar,
      merkleProofLength: length,
      merkleProofIndex: merkleProof.index,
      merkleProofSiblings: siblings,
      scope: hashToField(scope),
      message: hashToField(message),
    },
    join(ARTIFACTS, `semaphore-${depth}.wasm`),
    join(ARTIFACTS, `semaphore-${depth}.zkey`),
  );
  return {
    merkleTreeDepth: depth,
    merkleTreeRoot: merkleProof.root.toString(),
    nullifier: publicSignals[1],
    message: BigInt(message).toString(),
    scope: BigInt(scope).toString(),
    points: packGroth16Proof(proof),
  };
}

// The tuple string that `cast send` expects for ISemaphore.SemaphoreProof.
export function proofTuple(p) {
  return `(${p.merkleTreeDepth},${p.merkleTreeRoot},${p.nullifier},${p.message},${p.scope},[${p.points.join(',')}])`;
}
