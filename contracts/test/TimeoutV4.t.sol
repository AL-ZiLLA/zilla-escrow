// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ZillaEscrow} from "../src/ZillaEscrow.sol";
import {Base} from "./utils/Base.t.sol";

/// @notice v4 timeout rule: proofAtDispute snapshot at openDispute.
contract TimeoutV4Test is Base {
    function test_v4_junkProofDuringDispute_fullRefundAfterGrace() public {
        uint256 id = _active();
        _fund(id, 0);
        vm.prank(client);
        escrow.openDispute(id, 0);
        assertFalse(escrow.proofAtDispute(id, 0));

        vm.prank(provider);
        escrow.submitProof(id, 0, PROOF, "ipfs://junk");

        uint256 dueGrace = uint256(escrow.getMilestone(id, 0).dueDate) + escrow.REFUND_GRACE();
        uint256 settleAt = uint256(escrow.disputedAt(id, 0)) + escrow.ARBITER_TIMEOUT() + 1;
        vm.warp(settleAt > dueGrace + 1 ? settleAt : dueGrace + 1);

        uint256 c0 = usd.balanceOf(client);
        vm.prank(client);
        escrow.resolveDisputeAfterTimeout(id, 0);
        assertEq(usd.balanceOf(client) - c0, M0);
        assertEq(escrow.escrowed(IERC20(address(usd))), 0);
    }

    function test_v4_proofBeforeDispute_fiftyFifty() public {
        uint256 id = _active();
        _fund(id, 1);
        _submit(id, 1);
        vm.prank(client);
        escrow.openDispute(id, 1);
        assertTrue(escrow.proofAtDispute(id, 1));

        vm.warp(uint256(escrow.disputedAt(id, 1)) + escrow.ARBITER_TIMEOUT());
        uint256 p0 = usd.balanceOf(provider);
        uint256 c0 = usd.balanceOf(client);
        vm.prank(provider);
        escrow.resolveDisputeAfterTimeout(id, 1);
        assertEq(usd.balanceOf(provider) - p0, M1 / 2);
        assertEq(usd.balanceOf(client) - c0, M1 - M1 / 2);
    }

    function test_v4_noProof_early_reverts() public {
        uint256 id = _active();
        _fund(id, 1);
        vm.prank(client);
        escrow.openDispute(id, 1);

        vm.warp(uint256(escrow.disputedAt(id, 1)) + escrow.ARBITER_TIMEOUT());
        vm.prank(client);
        vm.expectRevert(ZillaEscrow.TooEarly.selector);
        escrow.resolveDisputeAfterTimeout(id, 1);
    }

    function test_v4_proofReplacedDuringDispute_keepsOpenSnapshot() public {
        uint256 id = _active();
        _fund(id, 0);
        vm.prank(agent);
        escrow.submitProof(id, 0, PROOF, "ipfs://v1");
        vm.prank(agent);
        escrow.submitProof(id, 0, keccak256("later"), "ipfs://v2");
        vm.prank(client);
        escrow.openDispute(id, 0);
        assertTrue(escrow.proofAtDispute(id, 0));

        vm.prank(agent);
        escrow.submitProof(id, 0, keccak256("junk-during-dispute"), "ipfs://junk2");

        vm.warp(uint256(escrow.disputedAt(id, 0)) + escrow.ARBITER_TIMEOUT());
        uint256 p0 = usd.balanceOf(provider);
        uint256 c0 = usd.balanceOf(client);
        vm.prank(provider);
        escrow.resolveDisputeAfterTimeout(id, 0);
        assertEq(usd.balanceOf(provider) - p0, M0 / 2);
        assertEq(usd.balanceOf(client) - c0, M0 - M0 / 2);
    }
}