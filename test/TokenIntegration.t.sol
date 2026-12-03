// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.27;

import {Test} from "forge-std/Test.sol";
import {ISemaphore} from "@semaphore-protocol/contracts/interfaces/ISemaphore.sol";
import {CMTATStandalone} from "CMTATv3.0.0/deployment/CMTATStandalone.sol";
import {ICMTATConstructor} from "CMTATv3.0.0/interfaces/technical/ICMTATConstructor.sol";
import {IERC1643CMTAT} from "CMTATv3.0.0/interfaces/tokenization/draft-IERC1643CMTAT.sol";
import {IRuleEngine} from "CMTATv3.0.0/interfaces/engine/IRuleEngine.sol";
import {ISnapshotEngine} from "CMTATv3.0.0/interfaces/engine/ISnapshotEngine.sol";
import {IERC1643} from "CMTATv3.0.0/interfaces/tokenization/draft-IERC1643.sol";
import {RuleEngine} from "RuleEngine/deployment/accessControl/RuleEngine.sol";
import {IRule} from "RuleEngine/interfaces/IRule.sol";
import {BewGEligibilityRule} from "../src/BewGEligibilityRule.sol";
import {SemaphoreVerifierMock} from "./mocks/SemaphoreVerifierMock.sol";

/// Full stack as deployed on Sepolia: unmodified CMTAT v3.0.0 token, CMTA RuleEngine v3.0.0-rc7 and
/// BewGEligibilityRule. The Semaphore verifier is mocked here; real proofs are exercised end to end
/// against the official Semaphore deployment (see README, "Local interface").
contract TokenIntegrationTest is Test {
    address internal admin = address(0xAD);
    address internal attestation = address(0xA11CE);
    address internal eligible = address(0xB0B);
    address internal outsider = address(0xBAD);

    SemaphoreVerifierMock internal semaphore;
    BewGEligibilityRule internal rule;
    RuleEngine internal engine;
    CMTATStandalone internal token;

    function setUp() public {
        vm.warp(1_800_000_000);
        semaphore = new SemaphoreVerifierMock();
        semaphore.setGroupAdmin(7, attestation);
        rule = new BewGEligibilityRule(ISemaphore(address(semaphore)), 7, 42, 30 days, attestation);
        engine = new RuleEngine(admin, address(0));
        IERC1643CMTAT.DocumentInfo memory terms;
        token = new CMTATStandalone(
            address(0),
            admin,
            ICMTATConstructor.ERC20Attributes("Lex Koller Pilot", "LKPILOT", 0),
            ICMTATConstructor.ExtraInformationAttributes("LKPILOT", terms, "Sepolia pilot, no real asset"),
            ICMTATConstructor.Engine(IRuleEngine(address(engine)), ISnapshotEngine(address(0)), IERC1643(address(0)))
        );
        vm.startPrank(admin);
        engine.addRule(IRule(address(rule)));
        engine.bindToken(address(token));
        vm.stopPrank();

        ISemaphore.SemaphoreProof memory p;
        p.message = uint256(uint160(eligible));
        p.scope = rule.currentScope();
        vm.prank(eligible);
        rule.proveEligibility(p);
    }

    function test_mintToEligibleHolderSucceeds() public {
        vm.prank(admin);
        token.mint(eligible, 10);
        assertEq(token.balanceOf(eligible), 10);
    }

    function test_mintToUnprovenWalletIsBlocked() public {
        vm.prank(admin);
        vm.expectRevert();
        token.mint(outsider, 1);
    }

    function test_transferToUnprovenWalletIsBlockedWithBewGCode() public {
        vm.prank(admin);
        token.mint(eligible, 10);
        assertEq(token.detectTransferRestriction(eligible, outsider, 1), rule.CODE_RECIPIENT_NOT_ELIGIBLE());
        assertEq(token.messageForTransferRestriction(70), "BewG: recipient has no valid eligibility proof");
        vm.prank(eligible);
        vm.expectRevert();
        // forge-lint: disable-next-line(erc20-unchecked-transfer)
        token.transfer(outsider, 1);
    }

    function test_revocationBlocksFurtherReceipts() public {
        vm.prank(attestation);
        rule.revokeEligibility(eligible);
        vm.prank(admin);
        vm.expectRevert();
        token.mint(eligible, 1);
    }
}
