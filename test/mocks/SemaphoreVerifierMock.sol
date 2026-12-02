// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.27;

import {ISemaphore} from "@semaphore-protocol/contracts/interfaces/ISemaphore.sol";

/// @dev Test double: only `verifyProof` is used by the rule. The real Semaphore contract
/// verifies a Groth16 proof against the group's Merkle root.
contract SemaphoreVerifierMock {
    bool public result = true;

    function setResult(bool r) external {
        result = r;
    }

    function verifyProof(uint256, ISemaphore.SemaphoreProof calldata) external view returns (bool) {
        return result;
    }
}
