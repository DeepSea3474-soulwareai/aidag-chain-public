// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SoulwareAI TimeLockFounder
 * @notice Locks 3,001,000 AIDAG founder tokens for a minimum of 365 days.
 *         No human can withdraw before the cliff. After cliff, a 24-month
 *         linear vesting schedule releases tokens to the founder wallet.
 *         Admin role is transferred to SoulwareAI Governor at deployment.
 * @dev    Audit-ready: Re-entrancy guard, Pausable, AccessControl applied.
 *         OpenZeppelin 5.x compatible.
 */

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract TimeLockFounder is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // ─── Roles ──────────────────────────────────────────────────────────────
    bytes32 public constant GOVERNOR_ROLE   = keccak256("GOVERNOR_ROLE");
    bytes32 public constant EMERGENCY_ROLE  = keccak256("EMERGENCY_ROLE");

    // ─── Constants ──────────────────────────────────────────────────────────
    uint256 public constant CLIFF_DURATION   = 365 days;
    uint256 public constant VESTING_DURATION = 730 days; // 24 months linear
    uint256 public constant FOUNDER_AMOUNT   = 3_001_000 * 1e18; // 18 decimals assumed

    // ─── State ──────────────────────────────────────────────────────────────
    IERC20  public immutable aidagToken;
    address public immutable founderWallet;
    uint256 public immutable lockStart;
    uint256 public           releasedAmount;
    bool    public           initialized;

    // ─── Events ─────────────────────────────────────────────────────────────
    event TokensLocked(address indexed token, uint256 amount, uint256 cliff);
    event TokensReleased(address indexed to, uint256 amount, uint256 timestamp);
    event EmergencyPaused(address indexed by);

    // ─── Constructor ─────────────────────────────────────────────────────────
    constructor(
        address _aidagToken,
        address _founderWallet,
        address _governor,
        address _emergencyMultiSig
    ) {
        require(_aidagToken      != address(0), "TLF: zero token");
        require(_founderWallet   != address(0), "TLF: zero founder");
        require(_governor        != address(0), "TLF: zero governor");
        require(_emergencyMultiSig != address(0), "TLF: zero emergency");

        aidagToken    = IERC20(_aidagToken);
        founderWallet = _founderWallet;
        lockStart     = block.timestamp;

        _grantRole(DEFAULT_ADMIN_ROLE, _governor);
        _grantRole(GOVERNOR_ROLE,      _governor);
        _grantRole(EMERGENCY_ROLE,     _emergencyMultiSig);

        emit TokensLocked(_aidagToken, FOUNDER_AMOUNT, block.timestamp + CLIFF_DURATION);
    }

    // ─── Core Logic ─────────────────────────────────────────────────────────

    /**
     * @notice Deposit the founder tokens. Must be called once after deployment.
     */
    function deposit() external onlyRole(GOVERNOR_ROLE) {
        require(!initialized, "TLF: already deposited");
        initialized = true;
        aidagToken.safeTransferFrom(msg.sender, address(this), FOUNDER_AMOUNT);
    }

    /**
     * @notice Claim vested tokens. Cliff must have passed.
     *         Linear vesting starts after cliff.
     */
    function claimVested() external nonReentrant whenNotPaused {
        require(msg.sender == founderWallet, "TLF: not founder");
        require(initialized, "TLF: not deposited");
        require(block.timestamp >= lockStart + CLIFF_DURATION, "TLF: cliff not reached");

        uint256 vested   = _vestedAmount();
        uint256 claimable = vested - releasedAmount;
        require(claimable > 0, "TLF: nothing to claim");

        releasedAmount += claimable;
        aidagToken.safeTransfer(founderWallet, claimable);

        emit TokensReleased(founderWallet, claimable, block.timestamp);
    }

    /**
     * @notice Calculates total vested amount using linear schedule after cliff.
     */
    function _vestedAmount() internal view returns (uint256) {
        uint256 cliffEnd    = lockStart + CLIFF_DURATION;
        uint256 vestingEnd  = cliffEnd + VESTING_DURATION;

        if (block.timestamp < cliffEnd) return 0;
        if (block.timestamp >= vestingEnd) return FOUNDER_AMOUNT;

        uint256 elapsed = block.timestamp - cliffEnd;
        return (FOUNDER_AMOUNT * elapsed) / VESTING_DURATION;
    }

    // ─── View Functions ──────────────────────────────────────────────────────

    function cliffEnds()   external view returns (uint256) { return lockStart + CLIFF_DURATION; }
    function vestingEnds() external view returns (uint256) { return lockStart + CLIFF_DURATION + VESTING_DURATION; }
    function claimable()   external view returns (uint256) { return _vestedAmount() - releasedAmount; }
    function locked()      external view returns (uint256) { return FOUNDER_AMOUNT - releasedAmount; }

    // ─── Emergency ────────────────────────────────────────────────────────────

    function pause()   external onlyRole(EMERGENCY_ROLE) { _pause();   emit EmergencyPaused(msg.sender); }
    function unpause() external onlyRole(GOVERNOR_ROLE)  { _unpause(); }
}
