# Sources

Only primary or highly reputable sources are used: official legal portals, regulators, standard bodies, the maintainers of audited open-source code, and recognised law or audit firms. Legal texts are listed separately, in full, in [LEGAL_BASIS.md](LEGAL_BASIS.md).

| Source | Role in this project | Link |
|---|---|---|
| CMTA RuleEngine v3.0.0-rc7 | Rule interface `IRule` and interface id. MPL-2.0. Release candidate, see open questions | [https://github.com/CMTA/RuleEngine](https://github.com/CMTA/RuleEngine) |
| CMTA CMTAT v3.0.0 | Reference security token; ERC-1404 and ERC-3643 interfaces. MPL-2.0. Last formally audited release (Halborn, 2025); v3.1.0 to v3.3.0 are not formally audited | [https://github.com/CMTA/CMTAT/releases/tag/v3.0.0](https://github.com/CMTA/CMTAT/releases/tag/v3.0.0) |
| Semaphore v4.14.5 | Zero-knowledge group membership. MIT. v4.0.0 audited by PSE | [https://github.com/semaphore-protocol/semaphore](https://github.com/semaphore-protocol/semaphore) |
| Semaphore 4.0.0 audit report | Audit of circuits, contracts and libraries | [https://semaphore.pse.dev/Semaphore_4.0.0_Audit.pdf](https://semaphore.pse.dev/Semaphore_4.0.0_Audit.pdf) |
| OpenZeppelin Contracts v5.4.0 | `IERC165`. MIT | [https://github.com/OpenZeppelin/openzeppelin-contracts](https://github.com/OpenZeppelin/openzeppelin-contracts) |
| OpenZeppelin Contracts Upgradeable v5.4.0 | Dependency of CMTAT v3.0.0, needed to deploy the token. MIT | [https://github.com/OpenZeppelin/openzeppelin-contracts-upgradeable](https://github.com/OpenZeppelin/openzeppelin-contracts-upgradeable) |
| forge-std v1.17.0 | Test framework. MIT or Apache-2.0 | [https://github.com/foundry-rs/forge-std](https://github.com/foundry-rs/forge-std) |
| ERC-3643 (T-REX) | Permissioned token standard used as comparison | [https://eips.ethereum.org/EIPS/eip-3643](https://eips.ethereum.org/EIPS/eip-3643) |
| swiyu (Swiss e-ID) open-source components | Issuer and verifier published by the Confederation | [https://github.com/swiyu-admin-ch](https://github.com/swiyu-admin-ch) |
| Fedlex | Official publication platform of Swiss federal law; source of every Swiss legal text | [https://www.fedlex.admin.ch/](https://www.fedlex.admin.ch/) |
| EUR-Lex | Official portal of EU law; source of every EU legal text | [https://eur-lex.europa.eu/](https://eur-lex.europa.eu/) |
| Apache License 2.0 | Licence of this repository | [https://www.apache.org/licenses/LICENSE-2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| Developer Certificate of Origin | Sign-off rule for contributions | [https://developercertificate.org/](https://developercertificate.org/) |
| Gitleaks | Secret scanning in CI (MIT licence) | [https://github.com/gitleaks/gitleaks](https://github.com/gitleaks/gitleaks) |
| EDPB Guidelines 02/2025 on blockchain, v2.0 (7 July 2026) | Benchmark for keeping personal data off-chain | [https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf](https://www.edpb.europa.eu/system/files/2026-07/edpb_guidelines_202502_blockchain_v2_en.pdf) |

## Licence compatibility

Own code is Apache-2.0. CMTA libraries are MPL-2.0 (file-level copyleft): they are used unmodified as dependencies. If one of their files is ever modified, that file stays under MPL-2.0 and its source must be published. MIT and Apache-2.0 dependencies are compatible as they are.

All links were checked on 2 December 2026.
