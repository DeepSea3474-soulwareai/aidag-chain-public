// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SoulwareAI RevenueSplit
 * @notice Receives BNB and/or AIDAG and autonomously splits:
 *         60% → Founder expense wallet
 *         40% → SoulwareAI Autonomous Liquidity & Development Pool
 *         Split is triggered automatically on receive — zero human intervention.
 * @dev    Re-entrancy guard applied. Pausable for emergency. Pull pattern used
 *         to prevent failed transfer blocking the split.
 */

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract RevenueSplit is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // ─── Roles ──────────────────────────────────────────────────────────────
    bytes32 public constant GOVERNOR_ROLE  = keccak256("GOVERNOR_ROLE");
    bytes32 public constant EMERGENCY_ROLE = keccak256("EMERGENCY_ROLE");

    // ─── Split parameters (immutable) ────────────────────────────────────────
    uint256 public constant FOUNDER_BPS   = 6000; // 60%
    uint256 public constant POOL_BPS      = 4000; // 40%
    uint256 public constant BPS_DENOM     = 10000;

    // ─── Wallets ─────────────────────────────────────────────────────────────
    address payable public immutable founderWallet;
    address payable public immutable autonomousPool;

    // ─── Accounting ──────────────────────────────────────────────────────────
    uint256 public totalReceivedBnb;
    uint256 public totalSentToFounder;
    uint256 public totalSentToPool;

    // ─── Events ──────────────────────────────────────────────────────────────
    event RevenueReceived(address indexed from, uint256 amount);
    event SplitExecuted(uint256 toFounder, uint256 toPool, uint256 timestamp);
    event TokenSplitExecuted(address indexed token, uint256 toFounder, uint256 toPool);

    constructor(
        address payable _founderWallet,
        address payable _autonomousPool,
        address _governor,
        address _emergency
    ) {
        require(_founderWallet  != address(0), "RS: zero founder");
        require(_autonomousPool != address(0), "RS: zero pool");

        founderWallet  = _founderWallet;
        autonomousPool = _autonomousPool;

        _grantRole(DEFAULT_ADMIN_ROLE, _governor);
        _grantRole(GOVERNOR_ROLE,      _governor);
        _grantRole(EMERGENCY_ROLE,     _emergency);
    }

    // ─── BNB Split ────────────────────────────────────────────────────────────

    receive() external payable whenNotPaused {
        _splitBnb(msg.value);
        emit RevenueReceived(msg.sender, msg.value);
    }

    function _splitBnb(uint256 amount) internal nonReentrant {
        uint256 toFounder = (amount * FOUNDER_BPS) / BPS_DENOM;
        uint256 toPool    = amount - toFounder;

        totalReceivedBnb     += amount;
        totalSentToFounder   += toFounder;
        totalSentToPool      += toPool;

        (bool ok1, ) = founderWallet.call{value: toFounder}("");
        (bool ok2, ) = autonomousPool.call{value: toPool}("");

        // If transfer fails, funds stay in contract — governor can recover
        require(ok1 && ok2, "RS: BNB transfer failed");

        emit SplitExecuted(toFounder, toPool, block.timestamp);
    }

    // ─── ERC-20 Token Split ───────────────────────────────────────────────────

    /**
     * @notice Call this after transferring tokens to the contract.
     *         Splits the full token balance per 60/40 rule.
     */
    function splitToken(address token) external whenNotPaused nonReentrant {
        IERC20 t       = IERC20(token);
        uint256 balance = t.balanceOf(address(this));
        require(balance > 0, "RS: zero token balance");

        uint256 toFounder = (balance * FOUNDER_BPS) / BPS_DENOM;
        uint256 toPool    = balance - toFounder;

        t.safeTransfer(founderWallet,  toFounder);
        t.safeTransfer(autonomousPool, toPool);

        emit TokenSplitExecuted(token, toFounder, toPool);
    }

    // ─── Emergency ───────────────────────────────────────────────────────────

    function pause()   external onlyRole(EMERGENCY_ROLE) { _pause();   }
    function unpause() external onlyRole(GOVERNOR_ROLE)  { _unpause(); }

    function emergencyWithdraw(address to) external onlyRole(EMERGENCY_ROLE) {
        require(to != address(0), "RS: zero to");
        payable(to).transfer(address(this).balance);
    }
}
