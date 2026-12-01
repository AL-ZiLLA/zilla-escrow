// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {AgentSpendPolicy} from "../src/AgentSpendPolicy.sol";
import {MockStablecoin} from "../src/mocks/MockStablecoin.sol";

/// @dev Fuzz: inside one fixed window, successful spends never push windowSpent above periodCap.
contract AgentSpendPolicyFuzzTest is Test {
    AgentSpendPolicy internal policy;
    MockStablecoin internal token;

    address internal owner = makeAddr("owner");
    address internal spender = makeAddr("spender");
    address internal recipient = makeAddr("recipient");

    uint256 internal constant PER_TX = 500_000;
    uint256 internal constant PERIOD = 2_000_000;

    function setUp() public {
        token = new MockStablecoin();
        policy = new AgentSpendPolicy(IERC20(address(token)), owner, spender);
        vm.startPrank(owner);
        policy.setLimits(PER_TX, PERIOD, 1 days);
        policy.setRecipient(recipient, true);
        vm.stopPrank();
        token.mint(address(policy), 50_000_000);
    }

    function testFuzz_singleSpendRespectsPeriodCap(uint256 amount) public {
        amount = bound(amount, 1, PER_TX);
        vm.assume(amount <= PERIOD);
        vm.prank(spender);
        policy.spend(recipient, amount, keccak256("fuzz"));
        assertLe(policy.windowSpent(), PERIOD);
        assertEq(policy.windowSpent(), amount);
    }

    function testFuzz_twoSpendsInWindow(uint256 a0, uint256 a1) public {
        a0 = bound(a0, 1, PER_TX);
        a1 = bound(a1, 1, PER_TX);
        vm.assume(a0 + a1 <= PERIOD);
        vm.startPrank(spender);
        policy.spend(recipient, a0, bytes32("a"));
        policy.spend(recipient, a1, bytes32("b"));
        vm.stopPrank();
        assertEq(policy.windowSpent(), a0 + a1);
        assertLe(policy.windowSpent(), PERIOD);
    }
}