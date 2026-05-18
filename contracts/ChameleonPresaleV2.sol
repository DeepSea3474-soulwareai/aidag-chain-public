// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title SoulwareAI ChameleonPresale V2
 * @notice Multi-route presale contract supporting Website / PinkSale / Gempad.
 *         PRE_SALE_MODE controls routing:
 *           0 = Website direct deposit (BNB → AIDAG allocation)
 *           1 = PinkSale (contract acts as receiver, bypasses internal logic)
 *           2 = Gempad / IDO (same as 1)
 *
 *         5 presale stages with hardcoded prices.
 *         60/40 revenue split enforced on every deposit.
 *         Hardcoded 10-year LSC coin vesting schedule post-mainnet.
 */

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface IRevenueSplit {
    receive() external payable;
}

contract ChameleonPresaleV2 is AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // ─── Roles ──────────────────────────────────────────────────────────────
    bytes32 public constant DAO_ROLE       = keccak256("DAO_ROLE");
    bytes32 public constant OPERATOR_ROLE  = keccak256("OPERATOR_ROLE");
    bytes32 public constant EMERGENCY_ROLE = keccak256("EMERGENCY_ROLE");

    // ─── PRE_SALE_MODE ────────────────────────────────────────────────────────
    uint8 public PRE_SALE_MODE;  // 0: Website, 1: PinkSale, 2: Gempad

    // ─── Stage config ────────────────────────────────────────────────────────
    struct Stage {
        uint256 pricePerToken;   // BNB per 1 AIDAG (in wei)
        uint256 hardCap;         // max AIDAG to sell in this stage
        uint256 sold;            // AIDAG sold in this stage
        bool    active;
    }

    Stage[5] public stages;
    uint8    public currentStage;

    // ─── Wallets ─────────────────────────────────────────────────────────────
    address payable public immutable founderWallet;
    address payable public immutable autonomousPool;
    IERC20          public immutable aidagToken;

    // ─── Allocations ─────────────────────────────────────────────────────────
    mapping(address => uint256) public allocations;   // buyer → AIDAG allocated
    uint256 public totalRaised;
    uint256 public totalAllocated;

    // ─── 10-Year LSC vesting (hardcoded post-mainnet) ────────────────────────
    uint256 public mainnetLaunchTimestamp;
    uint256 public constant LSC_VESTING_CLIFF  = 180  days;  // 6 months cliff
    uint256 public constant LSC_VESTING_PERIOD = 3650 days;  // 10 years linear
    uint256 public constant AIDAG_TO_LSC_RATE  = 100;        // 1 AIDAG = 100 LSC

    // ─── Events ─────────────────────────────────────────────────────────────
    event Deposit(address indexed buyer, uint256 bnbAmount, uint256 aidagAllocated, uint8 stage);
    event StageAdvanced(uint8 newStage);
    event MainnetLaunched(uint256 timestamp);
    event PreSaleModeChanged(uint8 mode);
    event AllocationsDistributed(address indexed buyer, uint256 amount);

    constructor(
        address payable _founderWallet,
        address payable _autonomousPool,
        address         _aidagToken,
        address         _dao,
        address         _operator,
        address         _emergency
    ) {
        require(_founderWallet  != address(0), "PS: zero founder");
        require(_autonomousPool != address(0), "PS: zero pool");
        require(_aidagToken     != address(0), "PS: zero token");

        founderWallet  = _founderWallet;
        autonomousPool = _autonomousPool;
        aidagToken     = IERC20(_aidagToken);

        _grantRole(DEFAULT_ADMIN_ROLE, _dao);
        _grantRole(DAO_ROLE,           _dao);
        _grantRole(OPERATOR_ROLE,      _operator);
        _grantRole(EMERGENCY_ROLE,     _emergency);

        // Stage prices (BNB per AIDAG, 18 decimals)
        // Stage 1: $0.0004 AIDAG → ~0.00000067 BNB at $600/BNB
        stages[0] = Stage({ pricePerToken: 6.67e11, hardCap: 150_000_000e18, sold: 0, active: true });
        stages[1] = Stage({ pricePerToken: 1.0e12,  hardCap: 150_000_000e18, sold: 0, active: false });
        stages[2] = Stage({ pricePerToken: 1.33e12, hardCap: 200_000_000e18, sold: 0, active: false });
        stages[3] = Stage({ pricePerToken: 2.0e12,  hardCap: 200_000_000e18, sold: 0, active: false });
        stages[4] = Stage({ pricePerToken: 2.67e12, hardCap: 100_000_000e18, sold: 0, active: false });
    }

    // ─── Deposit (Website mode) ───────────────────────────────────────────────

    receive() external payable whenNotPaused {
        if (PRE_SALE_MODE == 0) {
            _processDeposit(msg.sender, msg.value);
        }
        // In mode 1/2: BNB goes to launchpad contracts — this contract just tracks
    }

    function deposit() external payable whenNotPaused nonReentrant {
        require(PRE_SALE_MODE == 0,    "PS: use launchpad in mode 1/2");
        require(msg.value > 0,         "PS: zero deposit");
        _processDeposit(msg.sender, msg.value);
    }

    function _processDeposit(address buyer, uint256 bnbAmount) internal {
        Stage storage s = stages[currentStage];
        require(s.active, "PS: stage not active");

        uint256 aidagAmount = (bnbAmount * 1e18) / s.pricePerToken;
        require(aidagAmount > 0, "PS: too small");
        require(s.sold + aidagAmount <= s.hardCap, "PS: stage cap reached");

        s.sold             += aidagAmount;
        allocations[buyer] += aidagAmount;
        totalRaised        += bnbAmount;
        totalAllocated     += aidagAmount;

        // 60/40 revenue split — no human intervention needed
        uint256 toFounder = (bnbAmount * 6000) / 10000;
        uint256 toPool    = bnbAmount - toFounder;

        (bool ok1, ) = founderWallet.call{value: toFounder}("");
        (bool ok2, ) = autonomousPool.call{value: toPool}("");
        require(ok1 && ok2, "PS: split failed");

        emit Deposit(buyer, bnbAmount, aidagAmount, currentStage);
    }

    // ─── Stage management ────────────────────────────────────────────────────

    function advanceStage() external onlyRole(OPERATOR_ROLE) {
        require(currentStage < 4, "PS: no more stages");
        stages[currentStage].active     = false;
        currentStage++;
        stages[currentStage].active     = true;
        emit StageAdvanced(currentStage);
    }

    // ─── PRE_SALE_MODE switching ──────────────────────────────────────────────

    function setPreSaleMode(uint8 mode) external onlyRole(OPERATOR_ROLE) {
        require(mode <= 2, "PS: invalid mode");
        PRE_SALE_MODE = mode;
        emit PreSaleModeChanged(mode);
    }

    // ─── Manual allocation record (for launchpad mode 1/2) ───────────────────

    function recordLaunchpadAllocation(
        address buyer,
        uint256 aidagAmount
    ) external onlyRole(OPERATOR_ROLE) {
        require(PRE_SALE_MODE > 0, "PS: only in launchpad mode");
        allocations[buyer] += aidagAmount;
        totalAllocated     += aidagAmount;
    }

    // ─── Distribution ────────────────────────────────────────────────────────

    function claimAllocation() external nonReentrant {
        uint256 amount = allocations[msg.sender];
        require(amount > 0, "PS: no allocation");
        allocations[msg.sender] = 0;
        aidagToken.safeTransfer(msg.sender, amount);
        emit AllocationsDistributed(msg.sender, amount);
    }

    // ─── Mainnet launch trigger ───────────────────────────────────────────────

    function setMainnetLaunched() external onlyRole(DAO_ROLE) {
        require(mainnetLaunchTimestamp == 0, "PS: already set");
        mainnetLaunchTimestamp = block.timestamp;
        emit MainnetLaunched(block.timestamp);
    }

    // ─── LSC coin vesting calculator ─────────────────────────────────────────

    /**
     * @notice Calculate LSC claimable for a buyer based on their AIDAG allocation.
     *         Only available after mainnet launch + 6 month cliff.
     *         10-year linear vesting.
     */
    function lscClaimable(address buyer) external view returns (uint256) {
        if (mainnetLaunchTimestamp == 0) return 0;
        if (block.timestamp < mainnetLaunchTimestamp + LSC_VESTING_CLIFF) return 0;

        uint256 totalLsc = allocations[buyer] * AIDAG_TO_LSC_RATE;
        if (totalLsc == 0) return 0;

        uint256 elapsed = block.timestamp - (mainnetLaunchTimestamp + LSC_VESTING_CLIFF);
        if (elapsed >= LSC_VESTING_PERIOD) return totalLsc;
        return (totalLsc * elapsed) / LSC_VESTING_PERIOD;
    }

    // ─── Views ────────────────────────────────────────────────────────────────

    function currentStageInfo() external view returns (Stage memory) {
        return stages[currentStage];
    }

    // ─── Emergency ───────────────────────────────────────────────────────────

    function pause()   external onlyRole(EMERGENCY_ROLE) { _pause();   }
    function unpause() external onlyRole(DAO_ROLE)       { _unpause(); }

    function emergencyWithdraw(address to) external onlyRole(EMERGENCY_ROLE) {
        (bool ok, ) = payable(to).call{value: address(this).balance}("");
        require(ok, "PS: withdraw failed");
    }
}
