# Lex Koller ZK Eligibility

Zero-knowledge proof of Lex Koller (BewG) eligibility for tokenised Swiss real estate shares, checked by a CMTA RuleEngine rule.

> **Status:** research prototype. Not audited. Synthetic data and test networks only. Nothing in this repository is legal, tax or investment advice.

## Why this exists

Tokenised shares of a Swiss residential real estate company may only reach holders who are not persons abroad under the Lex Koller (BewG), unless an authorisation exists. Today, platforms enforce this by writing identity claims next to each wallet, so the whole market can read them. This project replaces that public claim with a zero-knowledge proof: the ledger learns that the holder is eligible, and nothing else. The issuer still knows its investors and can answer the cantonal authority, because privacy is gained towards the market, not towards the State.

The design follows the working paper *Proving Eligibility Without Disclosure* by Robin Gregory Lefebvre (November 2026), included in [docs/paper/](docs/paper/) as PDF and Word files.

## Goal

A working proof of concept on Ethereum Sepolia, then a limited mainnet proof of concept once the audit and legal gates are passed. See [docs/PILOT.md](docs/PILOT.md).

## What is in this repository

- `src/BewGEligibilityRule.sol`: a rule for the CMTA RuleEngine that blocks any transfer to a wallet without a valid eligibility proof. The proof is a Semaphore v4 membership proof bound to the receiving address and to a time window.
- `test/`: Foundry tests with a mock verifier (no real cryptography in unit tests).
- `script/Deploy.s.sol`: testnet deployment that never reads a private key from `.env`.

## What is deliberately not here (yet)

- The attestation service that checks the swiyu e-ID and evaluates the BewG predicate off-chain.
- The one-third control presumption of Art. 6 para. 2 BewG at the level of the SPV.
- Any user interface. None is needed at this stage.

## Design decisions

**CMTAT v3.0.0 rather than v3.3.0.** v3.0.0 is the last formally audited CMTAT release (Halborn, 2025). CMTA states that v3.1.0 to v3.3.0 were only checked with automated tools, which is not a substitute for an audit. The RuleEngine version used here (v3.0.0-rc7) is tested by CMTA against CMTAT v3.0.0, so nothing is lost. The switch was made before any deployment, when it cost nothing.

**Fixed values in capital letters.** The five values set once at deployment (`SEMAPHORE`, `GROUP_ID`, `SCOPE_BASE`, `EPOCH_LENGTH`, `ATTESTATION_SERVICE`) are written like constants, as Foundry's style checker recommends. Their public getters therefore carry the same names, for example `GROUP_ID()`. Changed before deployment, so no deployed contract is affected.

## Layout

```
src/BewGEligibilityRule.sol     the rule (own code, Apache-2.0)
test/                           Foundry tests and a verifier mock
script/Deploy.s.sol             testnet deployment
lib/                            audited dependencies as git submodules (pinned tags)
docs/                           architecture, legal basis, sources, open questions
```

## Quick start

Requires [Foundry](https://book.getfoundry.sh/).

```bash
git clone --recurse-submodules https://github.com/RobinLefebvreZH/06-lex-koller-zk-eligibility.git
cd 06-lex-koller-zk-eligibility
forge build
forge test -vv
```

Testnet deployment (after copying `.env.example` to `.env` and filling it in):

```bash
source .env
forge script script/Deploy.s.sol --rpc-url "$RPC_URL" --account <your-foundry-keystore> --broadcast
```

## Configuration

Copy `.env.example` to `.env` if you need local settings. `.env` is ignored by git and must never contain a private key or any other secret value. See [SECURITY.md](SECURITY.md).

## Legal basis

Every provision below is reproduced **in full, in French and German**, with links to the official source, in [docs/LEGAL_BASIS.md](docs/LEGAL_BASIS.md).

| Provision | Why it matters here |
|---|---|
| Art. 4 para. 1 lit. e BewG | Buying shares of an unlisted company whose real purpose is real estate counts as buying real estate. Each token transfer is therefore in scope. |
| Art. 5 BewG | Defines who is a person abroad. The predicate needs nationality, domicile and permit category only, never the name. |
| Art. 6 BewG | More than one third of capital or votes held by persons abroad creates a presumption of foreign control of the SPV. Not yet enforced here. |
| Art. 6, 7 and 8 FADP | Proportionality, privacy by design and data security: a public, permanent nationality claim is hard to justify when a proof achieves the same result. |
| Art. 7 AMLA | The issuer keeps the off-chain identification record anyway; the proof removes a publication, not a duty. |
| Art. 25 GDPR | The EU equivalent of privacy by design, relevant for EU investors. |

## Documentation

- [Paper](docs/paper/): the working paper behind this project
- [Pilot plan](docs/PILOT.md): Sepolia, then mainnet, with gates
- [Architecture](docs/ARCHITECTURE.md): components, flows, trade-offs
- [Legal basis](docs/LEGAL_BASIS.md): full legal texts (FR/DE) with sources
- [Sources](docs/SOURCES.md): every reused component and reference, with links, versions and licences
- [Open questions](docs/OPEN_QUESTIONS.md): legal uncertainties and technical bottlenecks

## Licence and attribution

Code and documentation are licensed under the [Apache License 2.0](LICENSE). The working paper in `docs/paper/` is licensed under [CC BY-ND 4.0](docs/paper/LICENSE.md): it may be shared with attribution, but not altered. Keep the [NOTICE](NOTICE) file and credit the author in any copy or derivative work. [TERMS.md](TERMS.md) sets out the attribution rules, Swiss law and the jurisdiction of the courts of Zurich. Contact: robin.lefebvre.zh@gmail.com. Third-party components keep their own licences ([docs/SOURCES.md](docs/SOURCES.md)).

## Author

Robin Gregory Lefebvre, Zurich. [github.com/RobinLefebvreZH](https://github.com/RobinLefebvreZH)
