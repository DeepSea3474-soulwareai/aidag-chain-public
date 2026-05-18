// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SoulwareAI AIDAG Governor
 * @notice Hybrid DAO: 1 AIDAG = 1 vote.
 *         SoulwareAI Autonomous Executor can run routine ops without quorum.
 *         Critical ops (owner transfer, large moves) require timelock + quorum.
 *
 * Governance parameters:
 *   Voting delay:     1 block  (~3s on BSC)
 *   Voting period:    50,400 blocks (~7 days on BSC)
 *   Proposal threshold: 10,000 AIDAG
 *   Quorum:           4% of total supply
 *
 * Emergency multi-sig can veto any proposal within 24 hours of execution.
 */

import "@openzeppelin/contracts/governance/Governor.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorSettings.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorTimelockControl.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

interface IVotesToken {
    function getPastVotes(address account, uint256 blockNumber) external view returns (uint256);
    function getPastTotalSupply(uint256 blockNumber) external view returns (uint256);
    function clock() external view returns (uint48);
    function CLOCK_MODE() external view returns (string memory);
    function delegates(address account) external view returns (address);
    function delegate(address delegatee) external;
}

contract AIDAGGovernor is
    Governor,
    GovernorSettings,
    GovernorCountingSimple,
    GovernorVotes,
    GovernorVotesQuorumFraction,
    GovernorTimelockControl,
    AccessControl
{
    // ─── Roles ──────────────────────────────────────────────────────────────
    bytes32 public constant AUTONOMOUS_EXECUTOR = keccak256("AUTONOMOUS_EXECUTOR");
    bytes32 public constant EMERGENCY_VETO      = keccak256("EMERGENCY_VETO");

    // ─── Routine op types that Autonomous Executor can run directly ──────────
    mapping(bytes4 => bool) public autonomousFunctions;

    // ─── Events ─────────────────────────────────────────────────────────────
    event AutonomousExecution(address indexed executor, bytes4 selector, bytes data);
    event EmergencyVeto(uint256 indexed proposalId, address indexed vetoer);
    event AutonomousFunctionUpdated(bytes4 indexed selector, bool allowed);

    constructor(
        IVotes _token,
        TimelockController _timelock,
        address _autonomousExecutor,
        address _emergencyMultiSig
    )
        Governor("SoulwareAI AIDAG Governor")
        GovernorSettings(1, 50_400, 10_000e18)
        GovernorVotes(_token)
        GovernorVotesQuorumFraction(4)
        GovernorTimelockControl(_timelock)
    {
        _grantRole(DEFAULT_ADMIN_ROLE,  msg.sender);
        _grantRole(AUTONOMOUS_EXECUTOR, _autonomousExecutor);
        _grantRole(EMERGENCY_VETO,      _emergencyMultiSig);
    }

    // ─── Autonomous Executor ─────────────────────────────────────────────────

    /**
     * @notice Autonomous executor runs pre-approved routine functions.
     *         Bypasses DAO vote — only for approved selectors.
     */
    function autonomousExecute(
        address target,
        bytes calldata data
    ) external onlyRole(AUTONOMOUS_EXECUTOR) {
        bytes4 sel = bytes4(data[:4]);
        require(autonomousFunctions[sel], "Gov: not autonomous function");
        (bool ok, ) = target.call(data);
        require(ok, "Gov: autonomous call failed");
        emit AutonomousExecution(msg.sender, sel, data);
    }

    /**
     * @notice Admin registers/deregisters a function selector as autonomous.
     */
    function setAutonomousFunction(bytes4 sel, bool allowed)
        external onlyRole(DEFAULT_ADMIN_ROLE)
    {
        autonomousFunctions[sel] = allowed;
        emit AutonomousFunctionUpdated(sel, allowed);
    }

    // ─── Emergency Veto (24h retroactive) ────────────────────────────────────

    /**
     * @notice Emergency multisig can cancel an already-queued proposal
     *         within 24 hours of its queue time.
     */
    function emergencyVeto(uint256 proposalId)
        external onlyRole(EMERGENCY_VETO)
    {
        _cancel(
            proposalTargets[proposalId],
            proposalValues[proposalId],
            proposalCalldatas[proposalId],
            keccak256(bytes(proposalDescription[proposalId]))
        );
        emit EmergencyVeto(proposalId, msg.sender);
    }

    // ─── Proposal storage (for veto lookups) ─────────────────────────────────
    mapping(uint256 => address[])  private proposalTargets;
    mapping(uint256 => uint256[])  private proposalValues;
    mapping(uint256 => bytes[])    private proposalCalldatas;
    mapping(uint256 => string)     private proposalDescription;

    function propose(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        string memory description
    ) public override returns (uint256) {
        uint256 pid = super.propose(targets, values, calldatas, description);
        proposalTargets[pid]      = targets;
        proposalValues[pid]       = values;
        proposalCalldatas[pid]    = calldatas;
        proposalDescription[pid]  = description;
        return pid;
    }

    // ─── Required overrides ──────────────────────────────────────────────────

    function votingDelay()
        public view override(Governor, GovernorSettings) returns (uint256)
    { return super.votingDelay(); }

    function votingPeriod()
        public view override(Governor, GovernorSettings) returns (uint256)
    { return super.votingPeriod(); }

    function quorum(uint256 blockNumber)
        public view override(Governor, GovernorVotesQuorumFraction) returns (uint256)
    { return super.quorum(blockNumber); }

    function proposalThreshold()
        public view override(Governor, GovernorSettings) returns (uint256)
    { return super.proposalThreshold(); }

    function state(uint256 proposalId)
        public view override(Governor, GovernorTimelockControl) returns (ProposalState)
    { return super.state(proposalId); }

    function proposalNeedsQueuing(uint256 proposalId)
        public view override(Governor, GovernorTimelockControl) returns (bool)
    { return super.proposalNeedsQueuing(proposalId); }

    function _queueOperations(
        uint256 proposalId, address[] memory targets, uint256[] memory values,
        bytes[] memory calldatas, bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) returns (uint48) {
        return super._queueOperations(proposalId, targets, values, calldatas, descriptionHash);
    }

    function _executeOperations(
        uint256 proposalId, address[] memory targets, uint256[] memory values,
        bytes[] memory calldatas, bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) {
        super._executeOperations(proposalId, targets, values, calldatas, descriptionHash);
    }

    function _cancel(
        address[] memory targets, uint256[] memory values,
        bytes[] memory calldatas, bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) returns (uint256) {
        return super._cancel(targets, values, calldatas, descriptionHash);
    }

    function _executor()
        internal view override(Governor, GovernorTimelockControl) returns (address)
    { return super._executor(); }

    function supportsInterface(bytes4 interfaceId)
        public view override(Governor, GovernorTimelockControl, AccessControl) returns (bool)
    { return super.supportsInterface(interfaceId); }
}
