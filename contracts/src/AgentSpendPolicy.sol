// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title AgentSpendPolicy
/// @notice Deny-by-default spend limits for a designated spender against an allowlisted
///         demo recipient. Funds are held in this contract (not in the agent wallet), so
///         the spender cannot bypass caps by spending from its own token balance. This
///         companion is separate from ZillaEscrow; it does not participate in milestone
///         fund, proof, or release. Amounts are 6-decimal ERC-20 units; no native
///         `msg.value` is used in limit accounting.
contract AgentSpendPolicy {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    address public immutable owner;

    address public spender;

    uint256 public perTxCap;
    uint256 public periodCap;
    uint64 public periodSeconds;
    uint64 public windowStart;
    uint256 public windowSpent;

    bool public limitsConfigured;

    mapping(address recipient => bool allowed) public recipientAllowed;

    event LimitsSet(uint256 perTxCap, uint256 periodCap, uint64 periodSeconds);
    event RecipientSet(address indexed recipient, bool allowed);
    event SpenderSet(address indexed spender);
    event Deposited(address indexed from, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount);
    event Spent(address indexed to, uint256 amount, bytes32 indexed ref, uint256 windowSpent);

    error NotOwner();
    error NotSpender();
    error LimitsNotSet();
    error RecipientNotAllowlisted();
    error OverPerTxCap();
    error OverPeriodCap();
    error ZeroAmount();
    error ZeroAddress();
    error TokenNotSixDecimals();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlySpender() {
        if (msg.sender != spender) revert NotSpender();
        _;
    }

    constructor(IERC20 token_, address owner_, address spender_) {
        if (address(token_) == address(0) || owner_ == address(0) || spender_ == address(0)) {
            revert ZeroAddress();
        }
        if (IERC20Metadata(address(token_)).decimals() != 6) revert TokenNotSixDecimals();
        token = token_;
        owner = owner_;
        spender = spender_;
    }

    /// @notice Owner sets rolling per-tx and fixed-window caps. Resets the active window.
    function setLimits(uint256 perTxCap_, uint256 periodCap_, uint64 periodSeconds_) external onlyOwner {
        if (perTxCap_ == 0 || periodCap_ == 0 || periodSeconds_ == 0) revert ZeroAmount();
        perTxCap = perTxCap_;
        periodCap = periodCap_;
        periodSeconds = periodSeconds_;
        limitsConfigured = true;
        windowStart = uint64(block.timestamp);
        windowSpent = 0;
        emit LimitsSet(perTxCap_, periodCap_, periodSeconds_);
    }

    function setRecipient(address recipient, bool allowed) external onlyOwner {
        if (recipient == address(0)) revert ZeroAddress();
        recipientAllowed[recipient] = allowed;
        emit RecipientSet(recipient, allowed);
    }

    function setSpender(address spender_) external onlyOwner {
        if (spender_ == address(0)) revert ZeroAddress();
        spender = spender_;
        emit SpenderSet(spender_);
    }

    /// @notice Pull USDC from `msg.sender` into the policy balance (plain transfers also increase balance).
    function deposit(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        token.safeTransferFrom(msg.sender, address(this), amount);
        emit Deposited(msg.sender, amount);
    }

    /// @notice Owner withdraws unused policy balance.
    function withdraw(uint256 amount) external onlyOwner {
        if (amount == 0) revert ZeroAmount();
        token.safeTransfer(owner, amount);
        emit Withdrawn(owner, amount);
    }

    /// @notice Spender pays an allowlisted recipient from contract-held tokens, subject to caps.
    function spend(address to, uint256 amount, bytes32 ref) external onlySpender {
        if (!limitsConfigured) revert LimitsNotSet();
        if (amount == 0) revert ZeroAmount();
        if (!recipientAllowed[to]) revert RecipientNotAllowlisted();
        if (amount > perTxCap) revert OverPerTxCap();

        _rollWindowIfNeeded();

        uint256 nextWindow = windowSpent + amount;
        if (nextWindow > periodCap) revert OverPeriodCap();

        windowSpent = nextWindow;
        token.safeTransfer(to, amount);
        emit Spent(to, amount, ref, windowSpent);
    }

    function contractBalance() external view returns (uint256) {
        return token.balanceOf(address(this));
    }

    function _rollWindowIfNeeded() internal {
        if (block.timestamp >= windowStart + periodSeconds) {
            windowStart = uint64(block.timestamp);
            windowSpent = 0;
        }
    }
}