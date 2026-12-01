// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice Generic 18-decimal ERC-20 for constructor guard tests (not labeled USDC).
contract EighteenDecimalToken is ERC20 {
    constructor() ERC20("Eighteen Test Token", "eTT") {}

    function decimals() public pure override returns (uint8) {
        return 18;
    }
}