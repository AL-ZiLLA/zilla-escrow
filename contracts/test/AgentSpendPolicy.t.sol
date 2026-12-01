// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {AgentSpendPolicy} from "../src/AgentSpendPolicy.sol";
import {MockStablecoin} from "../src/mocks/MockStablecoin.sol";
import {RevertingERC20} from "./mocks/RevertingERC20.sol";
import {EighteenDecimalToken} from "./mocks/EighteenDecimalToken.sol";

contract AgentSpendPolicyTest is Test {
    AgentSpendPolicy internal policy;
    MockStablecoin internal token;

    address internal owner = makeAddr("owner");
    address internal spender = makeAddr("spender");
    address internal recipient = makeAddr("recipient");
    address internal other = makeAddr("other");

    uint256 internal constant PER_TX = 1_000_000;
    uint256 internal constant PERIOD = 2_000_000;
    uint64 internal constant PERIOD_SEC = 1 days;

    function setUp() public {
        token = new MockStablecoin();
        policy = new AgentSpendPolicy(IERC20(address(token)), owner, spender);
        vm.startPrank(owner);
        policy.setLimits(PER_TX, PERIOD, PERIOD_SEC);
        policy.setRecipient(recipient, true);
        vm.stopPrank();

        token.mint(owner, 10_000_000);
        vm.startPrank(owner);
        token.approve(address(policy), type(uint256).max);
        policy.deposit(5_000_000);
        vm.stopPrank();
    }

    function test_spend_ok_emitsEvent() public {
        bytes32 ref = keccak256("demo-evidence");
        vm.prank(spender);
        vm.expectEmit(true, false, true, true);
        emit AgentSpendPolicy.Spent(recipient, PER_TX, ref, PER_TX);
        policy.spend(recipient, PER_TX, ref);
        assertEq(token.balanceOf(recipient), PER_TX);
        assertEq(policy.windowSpent(), PER_TX);
    }

    function test_revert_limitsNotSet() public {
        AgentSpendPolicy fresh = new AgentSpendPolicy(IERC20(address(token)), owner, spender);
        token.mint(address(fresh), 100);
        vm.prank(owner);
        fresh.setRecipient(recipient, true);
        vm.prank(spender);
        vm.expectRevert(AgentSpendPolicy.LimitsNotSet.selector);
        fresh.spend(recipient, 1, bytes32(0));
    }

    function test_revert_notSpender() public {
        vm.prank(other);
        vm.expectRevert(AgentSpendPolicy.NotSpender.selector);
        policy.spend(recipient, 1, bytes32(0));
    }

    function test_revert_recipientNotAllowlisted() public {
        vm.prank(spender);
        vm.expectRevert(AgentSpendPolicy.RecipientNotAllowlisted.selector);
        policy.spend(other, 1, bytes32(0));
    }

    function test_revert_overPerTxCap() public {
        vm.prank(spender);
        vm.expectRevert(AgentSpendPolicy.OverPerTxCap.selector);
        policy.spend(recipient, PER_TX + 1, bytes32(0));
    }

    function test_revert_overPeriodCap() public {
        vm.startPrank(spender);
        policy.spend(recipient, PER_TX, bytes32("a"));
        policy.spend(recipient, PER_TX, bytes32("b"));
        vm.expectRevert(AgentSpendPolicy.OverPeriodCap.selector);
        policy.spend(recipient, 1, bytes32("c"));
        vm.stopPrank();
    }

    function test_windowRollover_atPeriodEnd() public {
        vm.prank(spender);
        policy.spend(recipient, PER_TX, bytes32("first"));
        assertEq(policy.windowSpent(), PER_TX);
        vm.warp(policy.windowStart() + policy.periodSeconds());
        vm.prank(spender);
        policy.spend(recipient, PER_TX, bytes32("second"));
        assertEq(policy.windowSpent(), PER_TX);
        assertEq(token.balanceOf(recipient), PER_TX * 2);
    }

    function test_windowRollover_resetsSpentAfterPeriod() public {
        vm.startPrank(spender);
        policy.spend(recipient, PER_TX, bytes32("full-a"));
        policy.spend(recipient, PER_TX, bytes32("full-b"));
        vm.stopPrank();
        vm.warp(block.timestamp + PERIOD_SEC);
        vm.prank(spender);
        policy.spend(recipient, PER_TX, bytes32("after"));
        assertEq(policy.windowSpent(), PER_TX);
    }

    function test_ownerWithdraw() public {
        uint256 before = token.balanceOf(owner);
        vm.prank(owner);
        policy.withdraw(1_000_000);
        assertEq(token.balanceOf(owner), before + 1_000_000);
    }

    function test_setSpender() public {
        address newSpender = makeAddr("newSpender");
        vm.prank(owner);
        policy.setSpender(newSpender);
        vm.prank(spender);
        vm.expectRevert(AgentSpendPolicy.NotSpender.selector);
        policy.spend(recipient, 1, bytes32(0));
        vm.prank(newSpender);
        policy.spend(recipient, 1, bytes32(0));
    }

    function test_plainTransferCounted() public {
        token.mint(address(policy), 500_000);
        vm.prank(spender);
        policy.spend(recipient, 500_000, bytes32("xfer"));
        assertEq(token.balanceOf(recipient), 500_000);
    }

    function test_spend_revertsWhenRecipientTokenFails() public {
        RevertingERC20 bad = new RevertingERC20();
        AgentSpendPolicy p2 = new AgentSpendPolicy(IERC20(address(bad)), owner, spender);
        vm.startPrank(owner);
        p2.setLimits(PER_TX, PERIOD, PERIOD_SEC);
        p2.setRecipient(recipient, true);
        vm.stopPrank();
        bad.mint(address(p2), PER_TX);
        vm.prank(spender);
        vm.expectRevert();
        p2.spend(recipient, PER_TX, bytes32(0));
        assertEq(bad.balanceOf(address(p2)), PER_TX);
        assertEq(p2.windowSpent(), 0);
    }

    function test_deposit_anyone() public {
        token.mint(other, 100);
        vm.startPrank(other);
        token.approve(address(policy), 100);
        policy.deposit(100);
        vm.stopPrank();
        assertEq(policy.contractBalance(), 5_000_000 + 100);
    }

    function test_revert_notOwner_setLimits() public {
        vm.prank(other);
        vm.expectRevert(AgentSpendPolicy.NotOwner.selector);
        policy.setLimits(1, 1, 1);
    }

    function test_revert_constructor_nonSixDecimals() public {
        EighteenDecimalToken bad = new EighteenDecimalToken();
        vm.expectRevert(AgentSpendPolicy.TokenNotSixDecimals.selector);
        new AgentSpendPolicy(IERC20(address(bad)), owner, spender);
    }

    function test_constructor_acceptsSixDecimalMock() public {
        MockStablecoin six = new MockStablecoin();
        AgentSpendPolicy p = new AgentSpendPolicy(IERC20(address(six)), owner, spender);
        assertEq(address(p.token()), address(six));
    }

    function test_revert_zeroAddress_constructor() public {
        vm.expectRevert(AgentSpendPolicy.ZeroAddress.selector);
        new AgentSpendPolicy(IERC20(address(0)), owner, spender);
        vm.expectRevert(AgentSpendPolicy.ZeroAddress.selector);
        new AgentSpendPolicy(IERC20(address(token)), address(0), spender);
        vm.expectRevert(AgentSpendPolicy.ZeroAddress.selector);
        new AgentSpendPolicy(IERC20(address(token)), owner, address(0));
    }

    function test_revert_zeroArgs_ownerFunctions() public {
        vm.startPrank(owner);
        vm.expectRevert(AgentSpendPolicy.ZeroAmount.selector);
        policy.setLimits(0, 1, 1);
        vm.expectRevert(AgentSpendPolicy.ZeroAmount.selector);
        policy.setLimits(1, 0, 1);
        vm.expectRevert(AgentSpendPolicy.ZeroAmount.selector);
        policy.setLimits(1, 1, 0);
        vm.expectRevert(AgentSpendPolicy.ZeroAddress.selector);
        policy.setRecipient(address(0), true);
        vm.expectRevert(AgentSpendPolicy.ZeroAddress.selector);
        policy.setSpender(address(0));
        vm.expectRevert(AgentSpendPolicy.ZeroAmount.selector);
        policy.withdraw(0);
        vm.stopPrank();
        vm.expectRevert(AgentSpendPolicy.ZeroAmount.selector);
        policy.deposit(0);
    }

    function test_revert_spendZeroAmount() public {
        vm.prank(spender);
        vm.expectRevert(AgentSpendPolicy.ZeroAmount.selector);
        policy.spend(recipient, 0, bytes32(0));
    }

    function test_contractBalance_view() public view {
        assertEq(policy.contractBalance(), 5_000_000);
    }

    function test_recipientDisallow() public {
        vm.prank(owner);
        policy.setRecipient(recipient, false);
        vm.prank(spender);
        vm.expectRevert(AgentSpendPolicy.RecipientNotAllowlisted.selector);
        policy.spend(recipient, 1, bytes32(0));
    }

    function test_revert_notOwner_withdraw() public {
        vm.prank(other);
        vm.expectRevert(AgentSpendPolicy.NotOwner.selector);
        policy.withdraw(1);
    }

    function test_windowNoRoll_midPeriod() public {
        uint256 spentBefore = policy.windowSpent();
        vm.warp(block.timestamp + PERIOD_SEC / 2);
        vm.prank(spender);
        policy.spend(recipient, 100, bytes32("mid"));
        assertEq(policy.windowSpent(), spentBefore + 100);
    }
}