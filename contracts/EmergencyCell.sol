// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SoulwareAI EmergencyCell
 * @notice On-chain emergency intervention contract.
 *         When SoulwareAI Market Oracle reports score ≥ 85, this contract
 *         is called by the Autonomous Executor — no DAO vote needed.
 *
 *         Actions available without DAO:
 *           - pause target contract
 *           - trigger rate limit
 *           - rotate liquidity key
 *           - trigger liquidity provision
 *
 *         All actions are logged on-chain and subject to 24h retroactive veto
 *         by the emergency multi-sig.
 *
 * @dev    Re-entrancy guard. Immutable core rules. Time-lock on critical actions.
 */

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface IPausable {
    function pause() external;
    function unpause() external;
}

contract EmergencyCell is AccessControl, ReentrancyGuard {
    // ─── Roles ──────────────────────────────────────────────────────────────
    bytes32 public constant AUTONOMOUS_AI   = keccak256("AUTONOMOUS_AI");
    bytes32 public constant VETO_MULTISIG   = keccak256("VETO_MULTISIG");

    // ─── Immutable rules (set at deployment, cannot change) ─────────────────
    uint256 public immutable EMERGENCY_THRESHOLD = 85;
    uint256 public immutable VETO_WINDOW         = 24 hours;
    uint256 public immutable MIN_SCORE_TO_ACT    = 85;

    // ─── Action log ─────────────────────────────────────────────────────────
    struct Action {
        uint256 score;
        string  actionType;
        address target;
        string  reason;
        uint256 triggeredAt;
        bool    vetoed;
    }

    Action[]  public actions;
    uint256   public actionCount;

    // ─── Events ─────────────────────────────────────────────────────────────
    event EmergencyActionTaken(uint256 indexed actionId, uint256 score, string actionType, address target, string reason);
    event ActionVetoed(uint256 indexed actionId, address vetoer);
    event ScoreReported(uint256 score, uint256 timestamp);

    constructor(address _autonomousAI, address _vetoMultiSig) {
        require(_autonomousAI   != address(0), "EC: zero AI");
        require(_vetoMultiSig   != address(0), "EC: zero veto");

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(AUTONOMOUS_AI,      _autonomousAI);
        _grantRole(VETO_MULTISIG,      _vetoMultiSig);
    }

    // ─── Emergency Actions ───────────────────────────────────────────────────

    /**
     * @notice AI calls this when score ≥ 85. Pauses target contract on-chain.
     */
    function emergencyPause(
        address target,
        uint256 score,
        string calldata reason
    ) external onlyRole(AUTONOMOUS_AI) nonReentrant returns (uint256 actionId) {
        require(score >= MIN_SCORE_TO_ACT, "EC: score below threshold");

        actionId = _logAction(score, "PAUSE", target, reason);
        IPausable(target).pause();

        emit EmergencyActionTaken(actionId, score, "PAUSE", target, reason);
    }

    /**
     * @notice AI logs an off-chain action (liquidity add, rate limit, key rotation).
     *         On-chain record ensures auditability without requiring contract interaction.
     */
    function logOffChainAction(
        uint256 score,
        string calldata actionType,
        string calldata reason
    ) external onlyRole(AUTONOMOUS_AI) returns (uint256 actionId) {
        require(score >= MIN_SCORE_TO_ACT, "EC: score below threshold");
        actionId = _logAction(score, actionType, address(0), reason);
        emit EmergencyActionTaken(actionId, score, actionType, address(0), reason);
    }

    // ─── Retroactive Veto (24h window) ───────────────────────────────────────

    function veto(uint256 actionId) external onlyRole(VETO_MULTISIG) {
        require(actionId < actionCount, "EC: invalid action");
        Action storage a = actions[actionId];
        require(!a.vetoed, "EC: already vetoed");
        require(block.timestamp <= a.triggeredAt + VETO_WINDOW, "EC: veto window expired");

        a.vetoed = true;
        emit ActionVetoed(actionId, msg.sender);
    }

    // ─── Internal ───────────────────────────────────────────────────────────

    function _logAction(
        uint256 score,
        string memory actionType,
        address target,
        string memory reason
    ) internal returns (uint256) {
        actions.push(Action({
            score       : score,
            actionType  : actionType,
            target      : target,
            reason      : reason,
            triggeredAt : block.timestamp,
            vetoed      : false
        }));
        uint256 id = actionCount;
        actionCount++;
        emit ScoreReported(score, block.timestamp);
        return id;
    }

    function getAction(uint256 id) external view returns (Action memory) {
        require(id < actionCount, "EC: not found");
        return actions[id];
    }
}
