// The pilot's workflow, independent of the web layer: attest, prove, revoke, mint, transfer.
// Synthetic data only. Nationality, domicile and permit are evaluated and then discarded.

import { Identity } from '@semaphore-protocol/identity';
import { Group } from '@semaphore-protocol/group';
import { assessNaturalPerson } from './bewg.js';
import { generateProof, proofTuple } from './proof.js';
import { firstInt } from './cast.js';

const PROOF_SIG = 'proveEligibility((uint256,uint256,uint256,uint256,uint256,uint256[8]))';

function unquote(s) {
  return String(s).trim().replace(/^"|"$/g, '');
}

export class PilotService {
  #cast; #store; #d; #admin; #attestor; #holders;

  // deployment: { semaphore, groupId, rule, token }
  // holders: [{ name, account, address }]
  constructor({ cast, store, deployment, admin, attestor, holders }) {
    this.#cast = cast;
    this.#store = store;
    this.#d = deployment;
    this.#admin = admin;
    this.#attestor = attestor;
    this.#holders = holders;
  }

  #holder(address) {
    const h = this.#holders.find((x) => x.address.toLowerCase() === String(address).toLowerCase());
    if (!h) throw new Error('Unknown holder');
    return h;
  }

  #group() {
    const list = this.#store.members();
    const group = new Group(list.map((m) => BigInt(m.commitment)));
    list.forEach((m, i) => { if (m.removed) group.removeMember(i); });
    return group;
  }

  async status() {
    const out = [];
    for (const h of this.#holders) {
      const local = this.#store.getHolder(h.address);
      const until = Number(firstInt(await this.#cast.call(this.#d.rule, 'eligibleUntil(address)(uint64)', [h.address])));
      const balance = firstInt(await this.#cast.call(this.#d.token, 'balanceOf(address)(uint256)', [h.address])).toString();
      out.push({
        name: h.name,
        address: h.address,
        attested: Boolean(local && !local.revoked),
        basis: local?.basis ?? null,
        eligibleUntil: until > Date.now() / 1000 ? new Date(until * 1000).toISOString() : null,
        balance,
      });
    }
    return out;
  }

  async attest(address, credential) {
    const h = this.#holder(address);
    const existing = this.#store.getHolder(h.address);
    if (existing && !existing.revoked) throw new Error('Holder already attested');
    const decision = assessNaturalPerson(credential);
    if (!decision.eligible) return { decision };

    const identity = new Identity();
    const commitment = identity.commitment.toString();
    const tx = await this.#cast.send(this.#attestor, this.#d.semaphore, 'addMember(uint256,uint256)', [this.#d.groupId, commitment]);
    this.#store.setMembers([...this.#store.members(), { commitment, removed: false }]);
    this.#store.putHolder(h.address, { identity: identity.export(), commitment, basis: decision.basis, attestedAt: new Date().toISOString(), revoked: false });
    return { decision, tx };
  }

  async prove(address) {
    const h = this.#holder(address);
    const local = this.#store.getHolder(h.address);
    if (!local || local.revoked) throw new Error('Holder is not attested');
    const group = this.#group();
    const onChainRoot = firstInt(await this.#cast.call(this.#d.semaphore, 'getMerkleTreeRoot(uint256)(uint256)', [this.#d.groupId]));
    if (onChainRoot !== group.root) throw new Error('Local group differs from the on-chain group: refusing to build a proof');
    const scope = firstInt(await this.#cast.call(this.#d.rule, 'currentScope()(uint256)'));
    const proof = await generateProof(Identity.import(local.identity), group, BigInt(h.address), scope);
    return { tx: await this.#cast.send(h.account, this.#d.rule, PROOF_SIG, [proofTuple(proof)]) };
  }

  async revoke(address) {
    const h = this.#holder(address);
    const local = this.#store.getHolder(h.address);
    if (!local || local.revoked) throw new Error('Holder is not attested');
    const revokeTx = await this.#cast.send(this.#attestor, this.#d.rule, 'revokeEligibility(address)', [h.address]);
    const members = this.#store.members();
    const index = members.findIndex((m) => m.commitment === local.commitment && !m.removed);
    const siblings = this.#group().generateMerkleProof(index).siblings.map(String);
    const removeTx = await this.#cast.send(this.#attestor, this.#d.semaphore, 'removeMember(uint256,uint256,uint256[])', [this.#d.groupId, local.commitment, `[${siblings.join(',')}]`]);
    members[index].removed = true;
    this.#store.setMembers(members);
    this.#store.putHolder(h.address, { ...local, identity: null, revoked: true, revokedAt: new Date().toISOString() });
    return { revokeTx, removeTx };
  }

  // Checks the restriction first, so a blocked transfer costs no gas and shows the rule's reason.
  async #restriction(from, to) {
    const code = Number(firstInt(await this.#cast.call(this.#d.token, 'detectTransferRestriction(address,address,uint256)(uint8)', [from, to, 1])));
    if (code === 0) return null;
    const message = unquote(await this.#cast.call(this.#d.token, 'messageForTransferRestriction(uint8)(string)', [code]));
    return { code, message };
  }

  async mint(to) {
    const h = this.#holder(to);
    const blocked = await this.#restriction('0x0000000000000000000000000000000000000000', h.address);
    if (blocked) return { blocked };
    return { tx: await this.#cast.send(this.#admin, this.#d.token, 'mint(address,uint256)', [h.address, 1]) };
  }

  async transfer(from, to) {
    const a = this.#holder(from);
    const b = this.#holder(to);
    if (a.address === b.address) throw new Error('Choose two different holders');
    const blocked = await this.#restriction(a.address, b.address);
    if (blocked) return { blocked };
    return { tx: await this.#cast.send(a.account, this.#d.token, 'transfer(address,uint256)', [b.address, 1]) };
  }
}
