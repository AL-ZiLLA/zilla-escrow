// SPDX-License-Identifier: BUSL-1.1
pragma solidity 0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ZillaEscrow} from "../src/ZillaEscrow.sol";

/// Creates and accepts a faucet-scale prepared agreement on Arc Testnet v4.
/// Amounts are official USDC ERC-20 6-decimal units, never msg.value.
/// Usage (chain 5042002 only):
///   arc-forge script script/PrepareArc.s.sol:PrepareArc --sig "create()" \
///     --rpc-url arc_testnet --broadcast --account zilla-escrow-testnet-demo-client ...
///   arc-forge script script/PrepareArc.s.sol:PrepareArc --sig "accept(uint256)" <id> \
///     --rpc-url arc_testnet --broadcast --account zilla-escrow-testnet-demo-provider ...
contract PrepareArc is Script {
    address constant ESCROW = 0x2d1C0fd2fB406369439702aCbac497FA7C894aD3;
    address constant CLIENT = 0x24006Ea90786f17BB8d407b4F4D10Bcf2C88a266;
    address constant PROVIDER = 0xD9755dC2b8AEccD1F6d9CB80b5b13BC5843A7891;
    address constant AGENT = 0x1b8F5557c4db2055b3B81743c6429E2FC236703e;
    address constant ARBITER = 0xb792206a03B6c1f8C0DB76Ac1e74a8f55FCEDDb4;
    // Official Arc Testnet USDC ERC-20 interface (6 decimals). Shared balance with native gas USDC.
    address constant USDC = 0x3600000000000000000000000000000000000000;
    string constant SCOPE_URI = "zilla-escrow://demo/v4/arc/scope-v1";

    function scopeHash() public pure returns (bytes32) {
        return keccak256(bytes(SCOPE_URI));
    }

    function create() external returns (uint256 id) {
        require(block.chainid == 5042002, "arc testnet only");
        uint64 t = uint64(block.timestamp);
        ZillaEscrow.MilestoneInput[] memory ms = new ZillaEscrow.MilestoneInput[](3);
        // 5 + 8 + 5 USDC at 6 decimals. Do not use 18-decimal native units here.
        ms[0] = ZillaEscrow.MilestoneInput({amount: 5_000_000, dueDate: t + 30 days, phaseRef: bytes32("P1")});
        ms[1] = ZillaEscrow.MilestoneInput({amount: 8_000_000, dueDate: t + 37 days, phaseRef: bytes32("P2")});
        ms[2] = ZillaEscrow.MilestoneInput({amount: 5_000_000, dueDate: t + 45 days, phaseRef: bytes32("P3")});
        ZillaEscrow.AgreementInput memory input = ZillaEscrow.AgreementInput({
            client: CLIENT,
            provider: PROVIDER,
            agent: AGENT,
            arbiter: ARBITER,
            token: IERC20(USDC),
            scopeHash: scopeHash(),
            scopeURI: SCOPE_URI,
            milestones: ms
        });
        vm.startBroadcast();
        id = ZillaEscrow(ESCROW).createAgreement(input);
        vm.stopBroadcast();
        console2.log("agreementId", id);
    }

    function accept(uint256 id) external {
        require(block.chainid == 5042002, "arc testnet only");
        vm.startBroadcast();
        ZillaEscrow(ESCROW).acceptAgreement(id, scopeHash(), AGENT);
        vm.stopBroadcast();
        console2.log("accepted", id);
    }
}
