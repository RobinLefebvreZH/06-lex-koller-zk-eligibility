// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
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

/// @notice Sepolia deployment of the full pilot, in one run:
///   1. an eligibility group on the official Semaphore v4 deployment, administered by the attestation service;
///   2. BewGEligibilityRule bound to that group (the constructor checks the group's admin);
///   3. CMTA RuleEngine with the rule;
///   4. an unmodified CMTAT v3.0.0 token that consults the RuleEngine on every mint and transfer.
/// The broadcaster must be ADMIN_ADDRESS. Its key is never read from .env: use --account.
///   forge script script/Deploy.s.sol --rpc-url sepolia --account <name> --broadcast --slow --skip-simulation
contract Deploy is Script {
    function run() external {
        require(block.chainid == 11155111, "Sepolia only");
        ISemaphore semaphore = ISemaphore(vm.envAddress("SEMAPHORE_ADDRESS"));
        address admin = vm.envAddress("ADMIN_ADDRESS");
        address attestation = vm.envAddress("ATTESTATION_SERVICE_ADDRESS");
        uint256 scopeBase = vm.envUint("SPV_SCOPE_ID");
        uint64 epochLength = uint64(vm.envUint("EPOCH_SECONDS"));
        require(msg.sender == admin, "broadcast with the ADMIN_ADDRESS account");

        vm.startBroadcast();
        uint256 groupId = semaphore.createGroup(attestation);
        BewGEligibilityRule rule = new BewGEligibilityRule(semaphore, groupId, scopeBase, epochLength, attestation);
        RuleEngine engine = new RuleEngine(admin, address(0));
        engine.addRule(IRule(address(rule)));
        IERC1643CMTAT.DocumentInfo memory terms;
        CMTATStandalone token = new CMTATStandalone(
            address(0),
            admin,
            ICMTATConstructor.ERC20Attributes("Lex Koller Pilot", "LKPILOT", 0),
            ICMTATConstructor.ExtraInformationAttributes("LKPILOT", terms, "Sepolia pilot, no real asset"),
            ICMTATConstructor.Engine(IRuleEngine(address(engine)), ISnapshotEngine(address(0)), IERC1643(address(0)))
        );
        engine.bindToken(address(token));
        vm.stopBroadcast();

        console.log("Semaphore group id", groupId);
        console.log("BewGEligibilityRule", address(rule));
        console.log("RuleEngine", address(engine));
        console.log("CMTATStandalone v3.0.0", address(token));
    }
}
