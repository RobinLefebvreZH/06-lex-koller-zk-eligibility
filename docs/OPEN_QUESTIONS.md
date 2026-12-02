# Open questions and bottlenecks

This list is meant to be read before each milestone. Items are removed only when answered with a source.

## Legal

- Will a cantonal authority accept a ledger record of proofs as evidence that transfers were screened, or only the off-chain identification file?
- How will the Federal Office of Justice view an SPV that cannot see, without asking the attestation service, which holder is behind which address?
- Where is the place of acquisition under the BewG when a token moves between two wallets abroad? Published practice is silent.
- Is a commercial-only SPV (Art. 2 para. 2 lit. a BewG, not reproduced here) out of scope, so that the rule can simply be switched off per asset?

## Technical

- RuleEngine v3 is still a release candidate (v3.0.0-rc7). Do we wait for the final v3.0.0, or pin the RC and re-check before any pilot?
- Semaphore was audited at v4.0.0; we pin v4.14.5. The diff between the two should be reviewed, or a newer audit found.
- swiyu does not yet offer zero-knowledge predicates, so the attestation service still sees the attributes. This is a privacy limit until the federal roadmap delivers.
- Restriction code 70 must not collide with other rules plugged into the same RuleEngine.
- The Foundry tests have been compiled with solc 0.8.30 but not yet executed; the first CI run will execute them.

## Common to all six projects

- **Audit before any real use.** Own code is small on purpose so that a Swiss audit stays affordable, but it has not been audited.
- **Legislation moves.** The legal texts in `LEGAL_BASIS.md` are dated. Re-check them on Fedlex and EUR-Lex before relying on them.
- **No personal data in this repository, ever,** including in tests, issues and pull requests.
- **Terms under Swiss law.** A choice of law and forum binds a person only if it was agreed. Publishing terms next to an open-source licence may not bind every user, in particular consumers and users domiciled in the EU or EFTA, where international conventions can apply. To be confirmed in the legal opinion of Phase 2.
- **Authorities.** No contact yet. Usual routes: an advance tax ruling requested in writing from the ESTV; the FDPIC for data protection questions; for Lex Koller, the authority designated by the canton where the property lies; FINMA's FinTech desk for licensing questions. Ideally through the law firm that writes the Phase 2 opinion.
- **Mainnet and licensing.** Running a pilot with third-party participants or assets can make the operator a financial intermediary under the AMLA or require a FINMA licence. The pilot stays on own test assets until this is clarified.
- **Attribution.** Apache-2.0 allows commercial reuse. It protects authorship through the NOTICE file, the ban on using the author's name for endorsement, and Swiss moral rights (Art. 9 URG). A clause forbidding sale outright would make the project no longer open source.
