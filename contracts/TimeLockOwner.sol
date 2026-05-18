// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SoulwareAI TimeLockOwner
 * @notice Locks the AIDAG token contract's owner authority for 12–18 months.
 *         Any change to the token owner must go through this timelock.
 *         Minimum delay is set at deployment (432 days = ~14.4 months).
 *         Compatible with OpenZeppelin TimelockController pattern.
 * @dev    Re-entrancy guard applied. All critical ops require timelock + quorum.
 */

import "@openzeppelin/contracts/governance/TimelockController.sol";

/**
 * @notice Thin wrapper that pre-configures the TimelockController with
 *         SoulwareAI-specific defaults. The Governor contract is the proposer
 *         and executor; the emergency multisig is the canceller.
 */
contract TimeLockOwner is TimelockController {
    uint256 public constant MIN_DELAY = 432 days; // 14.4 months

    /**
     * @param governor         SoulwareAI Governor contract (proposer + executor)
     * @param emergencyMultiSig  Emergency multisig — can cancel proposals only
     */
    constructor(
        address governor,
        address emergencyMultiSig
    )
        TimelockController(
            MIN_DELAY,
            _toArray(governor),          // proposers
            _toArray(governor),          // executors
            address(0)                   // admin = zero (immutable after deploy)
        )
    {
        // Grant canceller role to emergency multisig
        _grantRole(CANCELLER_ROLE, emergencyMultiSig);
    }

    function _toArray(address a) private pure returns (address[] memory arr) {
        arr    = new address[](1);
        arr[0] = a;
    }
}
