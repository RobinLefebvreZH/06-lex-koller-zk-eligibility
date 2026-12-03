// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Robin Gregory Lefebvre. See NOTICE and TERMS.md.
pragma solidity ^0.8.27;

import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {ISemaphore} from "@semaphore-protocol/contracts/interfaces/ISemaphore.sol";
import {ISemaphoreGroups} from "@semaphore-protocol/contracts/interfaces/ISemaphoreGroups.sol";
import {IRule} from "RuleEngine/interfaces/IRule.sol";
import {RuleInterfaceId} from "RuleEngine/modules/library/RuleInterfaceId.sol";

/**
 * @title BewGEligibilityRule
 * @notice CMTA RuleEngine rule that lets a token reach only wallets that have proven, in zero knowledge,
 * that their holder is not a person abroad within the meaning of Art. 5 BewG (Lex Koller).
 * @dev Nothing on-chain reveals nationality, domicile or permit category. The attestation service
 * evaluates the BewG predicate off-chain and adds the holder's Semaphore identity commitment to the
 * eligibility group. The holder then proves membership with a proof bound to its own address and to
 * the current epoch. See docs/ARCHITECTURE.md and docs/LEGAL_BASIS.md (Art. 4, 5 and 6 BewG in full).
 *
 * Not covered yet: the one-third presumption of Art. 6 para. 2 BewG at SPV level (docs/OPEN_QUESTIONS.md).
 * Not audited. Do not use with real assets.
 */
contract BewGEligibilityRule is IRule {
    /// @notice Restriction code returned when the recipient has no valid eligibility proof.
    /// @dev Must not collide with codes used by other rules plugged into the same RuleEngine.
    uint8 public constant CODE_RECIPIENT_NOT_ELIGIBLE = 70;
    uint8 internal constant TRANSFER_OK = 0;

    ISemaphore public immutable SEMAPHORE;
    uint256 public immutable GROUP_ID;
    uint256 public immutable SCOPE_BASE;
    uint64 public immutable EPOCH_LENGTH;
    address public immutable ATTESTATION_SERVICE;

    /// @notice Timestamp until which a wallet is treated as eligible.
    mapping(address wallet => uint64 until) public eligibleUntil;

    event EligibilityProven(address indexed wallet, uint256 indexed epoch);
    event EligibilityRevoked(address indexed wallet);

    error ProofNotBoundToSender();
    error WrongScope();
    error InvalidProof();
    error OnlyAttestationService();
    error TransferRestricted(uint8 code);

    constructor(ISemaphore semaphore_, uint256 groupId_, uint256 scopeBase_, uint64 epochLength_, address attestationService_) {
        require(address(semaphore_) != address(0) && attestationService_ != address(0) && epochLength_ > 0, "invalid config");
        // The group is created on a shared Semaphore contract. Checking its admin makes sure the rule is
        // bound to the group of this attestation service and not to someone else's group with the same id.
        require(ISemaphoreGroups(address(semaphore_)).getGroupAdmin(groupId_) == attestationService_, "group admin mismatch");
        SEMAPHORE = semaphore_;
        GROUP_ID = groupId_;
        SCOPE_BASE = scopeBase_;
        EPOCH_LENGTH = epochLength_;
        ATTESTATION_SERVICE = attestationService_;
    }

    /* ============ Eligibility ============ */

    function currentEpoch() public view returns (uint256) {
        return block.timestamp / EPOCH_LENGTH;
    }

    /// @notice Scope of a valid proof: this SPV (or asset class) and the current time window.
    function currentScope() public view returns (uint256) {
        return uint256(keccak256(abi.encode(SCOPE_BASE, currentEpoch())));
    }

    /// @notice Called by the receiving wallet itself. The proof's message must be that wallet's address,
    /// so a valid proof cannot be copied to an ineligible wallet.
    function proveEligibility(ISemaphore.SemaphoreProof calldata proof) external {
        if (proof.message != uint256(uint160(msg.sender))) revert ProofNotBoundToSender();
        if (proof.scope != currentScope()) revert WrongScope();
        if (!SEMAPHORE.verifyProof(GROUP_ID, proof)) revert InvalidProof();
        uint256 epoch = currentEpoch();
        eligibleUntil[msg.sender] = uint64((epoch + 1) * EPOCH_LENGTH);
        emit EligibilityProven(msg.sender, epoch);
    }

    /// @notice Immediate revocation, for example after a change of domicile reported to the attestation
    /// service. Removing the commitment from the Semaphore group alone takes effect at the next epoch.
    function revokeEligibility(address wallet) external {
        if (msg.sender != ATTESTATION_SERVICE) revert OnlyAttestationService();
        delete eligibleUntil[wallet];
        emit EligibilityRevoked(wallet);
    }

    function isEligible(address wallet) public view returns (bool) {
        return eligibleUntil[wallet] > block.timestamp;
    }

    /* ============ ERC-1404 / RuleEngine interface ============ */

    function detectTransferRestriction(address, address to, uint256) public view override returns (uint8) {
        // A burn (to == address(0)) never needs an eligibility check. Mints and transfers do.
        if (to == address(0) || isEligible(to)) return TRANSFER_OK;
        return CODE_RECIPIENT_NOT_ELIGIBLE;
    }

    function detectTransferRestrictionFrom(address, address from, address to, uint256 value) public view override returns (uint8) {
        return detectTransferRestriction(from, to, value);
    }

    function canReturnTransferRestrictionCode(uint8 restrictionCode) external pure override returns (bool) {
        return restrictionCode == CODE_RECIPIENT_NOT_ELIGIBLE;
    }

    function messageForTransferRestriction(uint8 restrictionCode) external pure override returns (string memory) {
        if (restrictionCode == CODE_RECIPIENT_NOT_ELIGIBLE) return "BewG: recipient has no valid eligibility proof";
        return "Unknown restriction code";
    }

    function transferred(address from, address to, uint256 value) public view override {
        uint8 code = detectTransferRestriction(from, to, value);
        if (code != TRANSFER_OK) revert TransferRestricted(code);
    }

    function transferred(address, address from, address to, uint256 value) external view override {
        transferred(from, to, value);
    }

    function supportsInterface(bytes4 interfaceId) external pure override returns (bool) {
        return interfaceId == RuleInterfaceId.IRULE_INTERFACE_ID || interfaceId == type(IERC165).interfaceId;
    }
}
