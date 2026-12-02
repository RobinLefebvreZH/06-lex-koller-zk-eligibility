# Architecture

## Components and what each one knows

| Component | Holds | Learns |
|---|---|---|
| Holder wallet | swiyu e-ID credential, Semaphore identity secret | Nothing new |
| Attestation service (issuer or regulated onboarding partner) | Identity, nationality, domicile, permit, evidence | Whether the BewG predicate holds |
| Eligibility group (Semaphore, on-chain) | Identity commitments only | Nothing about the person |
| `BewGEligibilityRule` (on-chain) | Wallet address and expiry of its proof | That the wallet proved membership |
| Public and other investors | The ledger | That each receiving wallet produced a valid proof |

## Transfer flow

1. The attestation service verifies an e-ID presentation, performs AML identification, evaluates Art. 5 BewG off-chain and, if satisfied, adds the holder's identity commitment to the eligibility group.
2. The holder's wallet calls `proveEligibility` with a Semaphore proof whose `message` is its own address and whose `scope` is `keccak256(SCOPE_BASE, epoch)`.
3. The rule calls `Semaphore.verifyProof(GROUP_ID, proof)`. If valid, the wallet is eligible until the end of the epoch.
4. On every transfer or mint, the RuleEngine calls the rule. A recipient without a valid proof gets restriction code `70`.
5. If the holder moves abroad or loses a permit, the attestation service removes the commitment from the group (effective at the next epoch) and may call `revokeEligibility` for immediate effect.

## Design choices and trade-offs

- **Binding to the address** prevents a valid proof from being reused by an ineligible wallet.
- **Epoch-based scope** limits the lifetime of a proof. A shorter epoch means faster revocation but more proofs to generate.
- **Caching eligibility on-chain** keeps transfers cheap (no proof per transfer). The price is that a wallet address is publicly marked as "has proven eligibility", which every holder must have anyway.
- **Group size matters.** A group with three members offers little anonymity, whatever the cryptography. Groups should be pooled across assets with the same eligibility profile (Section 5.4 of the paper).
- **The one-third threshold** of Art. 6 BewG needs an aggregate counter of tokens held by authorised persons abroad. A public counter or an FHE-encrypted counter are both possible; the choice is open.

Full legal texts: [LEGAL_BASIS.md](LEGAL_BASIS.md). Open points: [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).
