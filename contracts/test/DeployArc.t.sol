// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {DeployArc} from "../script/DeployArc.s.sol";

contract DeployArcTest is Test {
    function test_reverts_on_mainnet_and_other_chains() public {
        uint256[4] memory forbidden = [uint256(5042), 421614, 1, 31337];
        for (uint256 i; i < forbidden.length; i++) {
            DeployArc script = new DeployArc();
            vm.chainId(forbidden[i]);
            vm.expectRevert(bytes("arc testnet only"));
            script.run();
        }
    }
}
