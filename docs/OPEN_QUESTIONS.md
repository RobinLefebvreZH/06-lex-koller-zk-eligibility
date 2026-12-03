# Open questions and bottlenecks

This list is meant to be read before each milestone. Items are removed only when answered with a source.

## Legal

- Will a cantonal authority accept a ledger record of proofs as evidence that transfers were screened, or only the off-chain identification file?
- How will the Federal Office of Justice view an SPV that cannot see, without asking the attestation service, which holder is behind which address?
- Where is the place of acquisition under the BewG when a token moves between two wallets abroad? Published practice is silent.
- Is a commercial-only SPV (Art. 2 para. 2 lit. a BewG, not reproduced here) out of scope, so that the rule can simply be switched off per asset?
- A holder who becomes a person abroad keeps the shares it already holds: the rule only blocks new receipts. What must the issuer do then, and within which period?
- Companies as holders: the attestation service would need the holder's shareholder structure to apply the presumptions of Art. 6 para. 2 BewG. Out of the pilot's scope; the pilot refuses companies.

## Technical

- RuleEngine v3 is still a release candidate (v3.0.0-rc7). Do we wait for the final v3.0.0, or pin the RC and re-check before any pilot?
- Semaphore was audited at v4.0.0; we pin v4.14.5. The diff between the two should be reviewed, or a newer audit found.
- swiyu does not yet offer zero-knowledge predicates, so the attestation service still sees the attributes. This is a privacy limit until the federal roadmap delivers.
- Restriction code 70 must not collide with other rules plugged into the same RuleEngine.
- RuleEngine v3.0.0-rc7 is compiled against interface files of CMTAT v3.3.0-rc4 and OpenZeppelin v5.7.0, taken from its own pinned submodules, while the token is CMTAT v3.0.0. CMTA tests this combination; it should be part of the audit scope.
- Anonymity depends on group size. A group of one or two holders reveals who proved; a real deployment needs many holders, or proofs batched over time.
- The official Semaphore contract on Sepolia is shared with other projects. The rule checks the group's admin at deployment, so it cannot be bound to someone else's group.
- `npm install` downloads about 270 MB, mostly the Semaphore circuit files for every group size. A later version could ship only the sizes it needs.
- Deployment and membership changes cost more gas on Sepolia since Glamsterdam (EIP-8037); the mainnet budget must be recalculated once it is scheduled there.

## Common to all six projects

- **Audit before any real use.** Own code is small on purpose so that a Swiss audit stays affordable, but it has not been audited.
- **Legislation moves.** The legal texts in `LEGAL_BASIS.md` are dated. Re-check them on Fedlex and EUR-Lex before relying on them.
- **No personal data in this repository, ever,** including in tests, issues and pull requests.
- **Terms under Swiss law.** A choice of law and forum binds a person only if it was agreed. Publishing terms next to an open-source licence may not bind every user, in particular consumers and users domiciled in the EU or EFTA, where international conventions can apply. To be confirmed in the legal opinion of Phase 2.
- **Authorities.** No contact yet. Usual routes: an advance tax ruling requested in writing from the ESTV; the FDPIC for data protection questions; for Lex Koller, the authority designated by the canton where the property lies; FINMA's FinTech desk for licensing questions. Ideally through the law firm that writes the Phase 2 opinion.
- **Mainnet and licensing.** Running a pilot with third-party participants or assets can make the operator a financial intermediary under the AMLA or require a FINMA licence. The pilot stays on own test assets until this is clarified.
- **Attribution.** Apache-2.0 allows commercial reuse. It protects authorship through the NOTICE file, the ban on using the author's name for endorsement, and Swiss moral rights (Art. 9 URG). A clause forbidding sale outright would make the project no longer open source.
