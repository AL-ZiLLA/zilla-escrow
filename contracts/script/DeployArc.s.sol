// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {ZillaEscrow} from "../src/ZillaEscrow.sol";

/// Deploys ZillaEscrow v4 to Circle Arc Testnet only (chain id 5042002).
/// Does not deploy a mock token. Official USDC is the native gas token and
/// the ERC-20 interface at 0x3600000000000000000000000000000000000000.
/// Usage: arc-forge script script/DeployArc.s.sol --rpc-url arc_testnet --broadcast
///        --account zilla-escrow-arc-testnet-deployer --password-file <path>
///        --chain 5042002 --with-gas-price 40gwei --priority-gas-price 1gwei
contract DeployArc is Script {
    function run() external returns (ZillaEscrow escrow) {
        require(block.chainid == 5042002, "arc testnet only");
        vm.startBroadcast();
        escrow = new ZillaEscrow();
        vm.stopBroadcast();
        console2.log("ZillaEscrow", address(escrow));
    }
}
