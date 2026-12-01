// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice Generic 6-decimal ERC-20 that reverts on outbound transfer (not labeled USDC).
contract RevertingERC20 is ERC20 {
    error TransferBlocked();

    constructor() ERC20("Revert Test Token", "RTT") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function _update(address from, address to, uint256 value) internal override {
        if (from != address(0) && to != address(0)) revert TransferBlocked();
        super._update(from, to, value);
    }
}