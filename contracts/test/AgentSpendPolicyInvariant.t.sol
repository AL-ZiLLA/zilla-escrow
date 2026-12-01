// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {AgentSpendPolicy} from "../src/AgentSpendPolicy.sol";
import {MockStablecoin} from "../src/mocks/MockStablecoin.sol";

contract SpendPolicyHandler is Test {
    AgentSpendPolicy public policy;
    address public spender;
    address public recipient;

    constructor(AgentSpendPolicy p, address spender_, address recipient_) {
        policy = p;
        spender = spender_;
        recipient = recipient_;
    }

    function spend(uint256 amount) external {
        amount = bound(amount, 1, policy.perTxCap());
        vm.prank(spender);
        try policy.spend(recipient, amount, keccak256(abi.encode(amount, block.timestamp))) {} catch {}
    }
}

contract AgentSpendPolicyInvariantTest is Test {
    AgentSpendPolicy internal policy;
    SpendPolicyHandler internal handler;
    uint256 internal periodCap;

    function setUp() public {
        MockStablecoin token = new MockStablecoin();
        address owner = makeAddr("owner");
        address spender = makeAddr("spender");
        address recipient = makeAddr("recipient");
        periodCap = 2_000_000;
        policy = new AgentSpendPolicy(IERC20(address(token)), owner, spender);
        vm.startPrank(owner);
        policy.setLimits(500_000, periodCap, 1 days);
        policy.setRecipient(recipient, true);
        vm.stopPrank();
        token.mint(address(policy), 100_000_000);
        handler = new SpendPolicyHandler(policy, spender, recipient);
        targetContract(address(handler));
    }

    function invariant_windowSpentWithinPeriodCap() public view {
        assertLe(policy.windowSpent(), periodCap);
    }
}