// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.27;

import {Test} from "forge-std/Test.sol";
import {ISemaphore} from "@semaphore-protocol/contracts/interfaces/ISemaphore.sol";
import {BewGEligibilityRule} from "../src/BewGEligibilityRule.sol";
import {SemaphoreVerifierMock} from "./mocks/SemaphoreVerifierMock.sol";

contract BewGEligibilityRuleTest is Test {
    SemaphoreVerifierMock internal verifier;
    BewGEligibilityRule internal rule;
    address internal attestation = address(0xA11CE);
    address internal investor = address(0xB0B);
    address internal outsider = address(0xBAD);
    uint64 internal constant EPOCH = 30 days;

    function setUp() public {
        vm.warp(1_800_000_000);
        verifier = new SemaphoreVerifierMock();
        verifier.setGroupAdmin(1, attestation);
        rule = new BewGEligibilityRule(ISemaphore(address(verifier)), 1, 42, EPOCH, attestation);
    }

    function _proof(address wallet, uint256 scope) internal pure returns (ISemaphore.SemaphoreProof memory p) {
        p.merkleTreeDepth = 20;
        p.message = uint256(uint160(wallet));
        p.scope = scope;
    }

    function test_unprovenRecipientIsBlocked() public view {
        assertEq(rule.detectTransferRestriction(address(0), outsider, 1), rule.CODE_RECIPIENT_NOT_ELIGIBLE());
    }

    function test_provenRecipientCanReceive() public {
        ISemaphore.SemaphoreProof memory p = _proof(investor, rule.currentScope());
        vm.prank(investor); // set after building the proof: prank applies to the next external call only
        rule.proveEligibility(p);
        assertEq(rule.detectTransferRestriction(address(0), investor, 1), 0);
    }

    function test_proofCannotBeReusedByAnotherWallet() public {
        ISemaphore.SemaphoreProof memory p = _proof(investor, rule.currentScope());
        vm.prank(outsider);
        vm.expectRevert(BewGEligibilityRule.ProofNotBoundToSender.selector);
        rule.proveEligibility(p);
    }

    function test_eligibilityExpiresAfterEpoch() public {
        ISemaphore.SemaphoreProof memory p = _proof(investor, rule.currentScope());
        vm.prank(investor); // set after building the proof: prank applies to the next external call only
        rule.proveEligibility(p);
        vm.warp(block.timestamp + EPOCH);
        assertFalse(rule.isEligible(investor));
    }

    function test_attestationServiceCanRevoke() public {
        ISemaphore.SemaphoreProof memory p = _proof(investor, rule.currentScope());
        vm.prank(investor); // set after building the proof: prank applies to the next external call only
        rule.proveEligibility(p);
        vm.prank(attestation);
        rule.revokeEligibility(investor);
        assertFalse(rule.isEligible(investor));
    }

    function test_invalidProofIsRejected() public {
        verifier.setResult(false);
        ISemaphore.SemaphoreProof memory p = _proof(investor, rule.currentScope());
        vm.prank(investor);
        vm.expectRevert(BewGEligibilityRule.InvalidProof.selector);
        rule.proveEligibility(p);
    }

    function test_refusesAGroupOfAnotherAdmin() public {
        vm.expectRevert(bytes("group admin mismatch"));
        new BewGEligibilityRule(ISemaphore(address(verifier)), 2, 42, EPOCH, attestation);
    }
}
