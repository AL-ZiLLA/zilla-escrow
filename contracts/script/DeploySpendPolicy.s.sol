// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {AgentSpendPolicy} from "../src/AgentSpendPolicy.sol";

/// @notice Arc Testnet operator deploy only (chain id 5042002). Builder PR dry-runs via `forge script --broadcast` off.
contract DeploySpendPolicy is Script {
    function run() external returns (AgentSpendPolicy deployed) {
        require(block.chainid == 5042002, "arc testnet only");

        address token = vm.envAddress("SPEND_POLICY_TOKEN");
        address owner = vm.envAddress("SPEND_POLICY_OWNER");
        address spender = vm.envAddress("SPEND_POLICY_SPENDER");

        console2.log("token", token);
        console2.log("owner", owner);
        console2.log("spender", spender);

        vm.startBroadcast();
        deployed = new AgentSpendPolicy(IERC20(token), owner, spender);
        vm.stopBroadcast();

        console2.log("AgentSpendPolicy", address(deployed));
    }
}