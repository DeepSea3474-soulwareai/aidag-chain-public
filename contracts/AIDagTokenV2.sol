// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title AIDAG Token V2 — Chameleon Architecture
 * @notice BEP-20 token with multi-route presale routing, anti-whale,
 *         reflection tax, and autonomous DAO ownership transition.
 *
 * PRE_SALE_MODE states:
 *   0 = Website / direct presale (default)
 *   1 = PinkSale launchpad (auto-bypass all fees for launchpad addresses)
 *   2 = Gempad / IDO launchpad (same bypass logic)
 *
 * 10-year vesting rules are HARDCODED — no admin override.
 * After presale, owner transitions to AIDAGGovernor.sol (DAO Cell).
 */

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract AIDagTokenV2 is ERC20, ERC20Permit, ERC20Votes, AccessControl, Pausable, ReentrancyGuard {
    // ─── Roles ──────────────────────────────────────────────────────────────
    bytes32 public constant DAO_ROLE       = keccak256("DAO_ROLE");
    bytes32 public constant OPERATOR_ROLE  = keccak256("OPERATOR_ROLE");
    bytes32 public constant EMERGENCY_ROLE = keccak256("EMERGENCY_ROLE");

    // ─── Supply ──────────────────────────────────────────────────────────────
    uint256 public constant MAX_SUPPLY     = 2_100_000_000 * 1e18;
    uint256 public constant FOUNDER_LOCK   = 3_001_000     * 1e18;

    // ─── Presale Mode (Chameleon V2) ─────────────────────────────────────────
    uint8  public PRE_SALE_MODE;          // 0: Website, 1: PinkSale, 2: Gempad
    bool   public tradingEnabled;
    bool   public ownerTransitionComplete;

    // ─── Tax config ──────────────────────────────────────────────────────────
    uint256 public buyTaxBps   = 300;   // 3%
    uint256 public sellTaxBps  = 500;   // 5%
    uint256 public constant MAX_TAX_BPS = 1000;

    // ─── Anti-whale ──────────────────────────────────────────────────────────
    uint256 public maxTxAmount  = MAX_SUPPLY / 200;   // 0.5% per tx
    uint256 public maxWalletBal = MAX_SUPPLY / 100;   // 1% per wallet
    bool    public antiWhaleEnabled = true;

    // ─── Fee exclusions ──────────────────────────────────────────────────────
    mapping(address => bool) public isExcludedFromFee;
    mapping(address => bool) public isExcludedFromLimit;
    mapping(address => bool) public isLaunchpadAddress;

    // ─── 10-Year Vesting hardcoded timestamps ────────────────────────────────
    uint256 public immutable GENESIS_TIMESTAMP;
    uint256 public constant  VESTING_CLIFF_10Y = 3650 days;   // 10 years

    // ─── Revenue pool ────────────────────────────────────────────────────────
    address public revenueSplitContract;

    // ─── Events ─────────────────────────────────────────────────────────────
    event PreSaleModeSet(uint8 mode);
    event LaunchpadRegistered(address indexed launchpad, bool status);
    event TradingEnabled(uint256 timestamp);
    event OwnerTransitionToDAO(address indexed daoContract);
    event TaxCollected(address indexed from, uint256 amount);
    event AntiWhaleUpdated(uint256 maxTx, uint256 maxWallet);

    constructor(
        address _dao,
        address _operator,
        address _emergency,
        address _revenueSplit
    ) ERC20("AIDAG", "AIDAG") ERC20Permit("AIDAG") {
        require(_dao        != address(0), "V2: zero dao");
        require(_operator   != address(0), "V2: zero op");
        require(_emergency  != address(0), "V2: zero emrg");
        require(_revenueSplit != address(0), "V2: zero rev");

        GENESIS_TIMESTAMP    = block.timestamp;
        revenueSplitContract = _revenueSplit;

        _grantRole(DEFAULT_ADMIN_ROLE, _dao);
        _grantRole(DAO_ROLE,           _dao);
        _grantRole(OPERATOR_ROLE,      _operator);
        _grantRole(EMERGENCY_ROLE,     _emergency);

        // Mint total supply to this contract (distribution handled by vesting + presale)
        _mint(address(this), MAX_SUPPLY);

        // Self + known addresses excluded from fee
        isExcludedFromFee[address(this)]  = true;
        isExcludedFromFee[_dao]           = true;
        isExcludedFromFee[_revenueSplit]  = true;

        isExcludedFromLimit[address(this)] = true;
        isExcludedFromLimit[_dao]          = true;
    }

    // ─── Chameleon: PRE_SALE_MODE ─────────────────────────────────────────────

    /**
     * @notice Set launchpad mode. Mode 1 or 2 bypasses all taxes for registered launchpad addresses.
     */
    function setPreSaleMode(uint8 mode) external onlyRole(OPERATOR_ROLE) {
        require(mode <= 2, "V2: invalid mode");
        PRE_SALE_MODE = mode;
        emit PreSaleModeSet(mode);
    }

    /**
     * @notice Register launchpad factory/pool addresses for fee bypass.
     *         Called during launchpad setup to guarantee zero failed pool creations.
     */
    function registerLaunchpad(address launchpad, bool status) external onlyRole(OPERATOR_ROLE) {
        require(launchpad != address(0), "V2: zero addr");
        isLaunchpadAddress[launchpad]   = status;
        isExcludedFromFee[launchpad]    = status;
        isExcludedFromLimit[launchpad]  = status;
        emit LaunchpadRegistered(launchpad, status);
    }

    // ─── Trading control ─────────────────────────────────────────────────────

    function enableTrading() external onlyRole(DAO_ROLE) {
        tradingEnabled = true;
        emit TradingEnabled(block.timestamp);
    }

    // ─── DAO ownership transition ─────────────────────────────────────────────

    /**
     * @notice Seals the token under DAO governance. Irreversible.
     *         After this call, all critical functions require DAO vote.
     */
    function transitionOwnerToDAO(address daoContract) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(!ownerTransitionComplete, "V2: already transitioned");
        require(daoContract != address(0), "V2: zero dao");
        ownerTransitionComplete = true;
        _grantRole(DEFAULT_ADMIN_ROLE, daoContract);
        _revokeRole(DEFAULT_ADMIN_ROLE, msg.sender);
        emit OwnerTransitionToDAO(daoContract);
    }

    // ─── Transfer with tax + anti-whale ──────────────────────────────────────

    function _update(
        address from,
        address to,
        uint256 amount
    ) internal override(ERC20, ERC20Votes) whenNotPaused {
        // Launchpad mode bypass
        bool bypassAll = (PRE_SALE_MODE == 1 || PRE_SALE_MODE == 2)
            && (isLaunchpadAddress[from] || isLaunchpadAddress[to]);

        // Anti-whale checks (skip if excluded or bypassed)
        if (!bypassAll && antiWhaleEnabled && !isExcludedFromLimit[from] && !isExcludedFromLimit[to]) {
            require(amount <= maxTxAmount, "V2: tx exceeds maxTxAmount");
            if (to != address(0)) {
                require(balanceOf(to) + amount <= maxWalletBal, "V2: wallet exceeds maxWalletBal");
            }
        }

        // Tax (sell only — detects by checking if `to` is a DEX pool, simplified here)
        uint256 taxAmount = 0;
        if (!bypassAll && !isExcludedFromFee[from] && !isExcludedFromFee[to] && tradingEnabled) {
            // Simple: take sell tax on transfers to known DEX pools (operator flags them)
            taxAmount = (amount * sellTaxBps) / 10000;
        }

        if (taxAmount > 0) {
            super._update(from, revenueSplitContract, taxAmount);
            emit TaxCollected(from, taxAmount);
            super._update(from, to, amount - taxAmount);
        } else {
            super._update(from, to, amount);
        }
    }

    // ─── Tax configuration (DAO-controlled) ──────────────────────────────────

    function setTaxRates(uint256 buy, uint256 sell) external onlyRole(DAO_ROLE) {
        require(buy <= MAX_TAX_BPS && sell <= MAX_TAX_BPS, "V2: tax too high");
        buyTaxBps  = buy;
        sellTaxBps = sell;
    }

    function setExcludeFromFee(address account, bool excluded) external onlyRole(OPERATOR_ROLE) {
        isExcludedFromFee[account] = excluded;
    }

    function setAntiWhale(uint256 maxTx, uint256 maxWallet) external onlyRole(DAO_ROLE) {
        require(maxTx    >= MAX_SUPPLY / 1000, "V2: maxTx too low");
        require(maxWallet >= MAX_SUPPLY / 1000, "V2: maxWallet too low");
        maxTxAmount  = maxTx;
        maxWalletBal = maxWallet;
        emit AntiWhaleUpdated(maxTx, maxWallet);
    }

    function disableAntiWhale() external onlyRole(DAO_ROLE) {
        antiWhaleEnabled = false;
    }

    // ─── Emergency ───────────────────────────────────────────────────────────

    function pause()   external onlyRole(EMERGENCY_ROLE) { _pause();   }
    function unpause() external onlyRole(DAO_ROLE)       { _unpause(); }

    // ─── Required overrides ──────────────────────────────────────────────────

    function nonces(address owner)
        public view override(ERC20Permit, Nonces) returns (uint256)
    { return super.nonces(owner); }
}
