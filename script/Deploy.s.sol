// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.27;

import {Script, console} from "forge-std/Script.sol";
import {ISemaphore} from "@semaphore-protocol/contracts/interfaces/ISemaphore.sol";
import {BewGEligibilityRule} from "../src/BewGEligibilityRule.sol";

/// @notice Testnet deployment. Reads public parameters from the environment (.env.example).
/// The deployer key is never read from .env: sign with an encrypted Foundry keystore
/// (`--account`) or a hardware wallet (`--ledger`).
contract Deploy is Script {
    function run() external returns (BewGEligibilityRule rule) {
        ISemaphore semaphore = ISemaphore(vm.envAddress("SEMAPHORE_ADDRESS"));
        uint256 groupId = vm.envUint("ELIGIBILITY_GROUP_ID");
        uint256 scopeBase = vm.envUint("SPV_SCOPE_ID");
        uint64 epochLength = uint64(vm.envUint("EPOCH_SECONDS"));
        address attestation = vm.envAddress("ATTESTATION_SERVICE_ADDRESS");

        vm.startBroadcast();
        rule = new BewGEligibilityRule(semaphore, groupId, scopeBase, epochLength, attestation);
        vm.stopBroadcast();
        console.log("BewGEligibilityRule deployed at", address(rule));
    }
}
