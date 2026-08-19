# 📜 Lolly Protocol Smart Contracts

![BSC Mainnet Verification](https://img.shields.io/badge/BNB%20Chain-Mainnet%20Verified-F3BA2F?style=for-the-badge&logo=binance&logoColor=white)
![Hardhat Framework](https://img.shields.io/badge/Framework-Hardhat-yellow?style=for-the-badge&logo=ethereum&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

Source code and deployment manifests for the **Lolly Protocol** smart contracts on BNB Smart Chain (BSC Mainnet & Testnet), published for public verification and security auditing.

---

## 🏛️ Architecture Overview

The Lolly Protocol consists of modular, upgraded DeFi primitives and gaming arenas:

1. **DEX Core (`contracts/dex/`)**: Automated Market Maker (AMM) router, fee converter, fee distributor, liquidity farms, and reward vaults.
2. **AMM Protocol (`contracts/dex/lollyswap-v2/`)**: Factory, Pair bytecode, Uniswap V2-compatible routing logic, and LP token contracts.
3. **Gaming Arenas (`contracts/games/`)**: On-chain parimutuel fast-round game arena (`FastRoundArena.sol`) and game fee splitter.
4. **Governance (`contracts/governance/`)**: Weekly buyback governance voting and staking reward adapters.

---

## 📍 Verified Mainnet Deployments (BSC Chain ID: 56)

| Contract Name | Verified Contract Address | Purpose & Description |
|---|---|---|
| **Protocol Multisig Safe** | [`0x91772cEc686C619b9a09ecAD4Ed1863d7DE62fBE`](https://bscscan.com/address/0x91772cEc686C619b9a09ecAD4Ed1863d7DE62fBE) | 2/3 MultiSig Protocol Admin |
| **LOLLY Ecosystem Token** | [`0xeb2B7d5691878627eff20492cA7c9a71228d931D`](https://bscscan.com/address/0xeb2B7d5691878627eff20492cA7c9a71228d931D) | Native Utility & Governance Token |
| **Lolly Swap Router V2** | [`0xd0586e0bb5b1cc57419ff163b1d5c7fd3c97769b`](https://bscscan.com/address/0xd0586e0bb5b1cc57419ff163b1d5c7fd3c97769b) | Core Trade Router & Fee Sink (`LollySwapRouterV2.sol`) |
| **Fee Distributor V2** | [`0x883325ba940b2382a34a1d68fe9baa03441e377e`](https://bscscan.com/address/0x883325ba940b2382a34a1d68fe9baa03441e377e) | Protocol Swap Fee Allocator (`LollyFeeDistributor.sol`) |
| **Fee Converter V2** | [`0xDeA32774f6d8d2170192275C23Aec2f3bc1492Bd`](https://bscscan.com/address/0xDeA32774f6d8d2170192275C23Aec2f3bc1492Bd) | Automated Fee Converter (`LollyFeeConverterV2.sol`) |
| **Lolly Staking Vault** | [`0x20940d3573F1629F6c5226C2DDa2e9a28b364B33`](https://bscscan.com/address/0x20940d3573F1629F6c5226C2DDa2e9a28b364B33) | Single-Asset Staking Pool (`LollyStakingVault.sol`) |
| **LP Farm V3** | [`0x4f6Eb30a521E5F5FDE2BD433cDc805962902F316`](https://bscscan.com/address/0x4f6Eb30a521E5F5FDE2BD433cDc805962902F316) | Liquidity Provider Yield Farm (`LollyLPFarmV3.sol`) |
| **Reward Auto Allocator** | [`0x7465fF319E6B8Df81ccdE90479D989DA5E7f83Eb`](https://bscscan.com/address/0x7465fF319E6B8Df81ccdE90479D989DA5E7f83Eb) | Automated Yield Allocation Engine |

---

## 🎮 Games & Governance (BSC Testnet Chain ID: 97)

| Contract Name | Testnet Contract Address | Description |
|---|---|---|
| **FastRoundArena** | [`0x46ae0d1eE576dfC2679F24eb2c70abC21a7C98f9`](https://testnet.bscscan.com/address/0x46ae0d1eE576dfC2679F24eb2c70abC21a7C98f9) | Parimutuel Game Engine |
| **Game Fee Splitter** | [`0x22D710dc241958727140ec336136930132f3BC40`](https://testnet.bscscan.com/address/0x22D710dc241958727140ec336136930132f3BC40) | Arena Fee Receiver & Buyback Splitter |
| **WeeklyBuybackVote** | [`0xb2281B548C7f40b7A2EeDd34f171293B6Da11706`](https://testnet.bscscan.com/address/0xb2281B548C7f40b7A2EeDd34f171293B6Da11706) | Weekly Governance Buyback Vote |
| **BuybackDistributor** | [`0xC9c25196c24653D30b5432fcb84F1b72D38adecd`](https://testnet.bscscan.com/address/0xC9c25196c24653D30b5432fcb84F1b72D38adecd) | Buyback & Burn Execution |

---

## 🛠️ Development & Deployment Guide

### Installation

```bash
git clone git@github.com:Lolly-Protocol/lolly-smart-contracts.git
cd lolly-smart-contracts
npm install
```

### Compile Contracts

```bash
npx hardhat compile
```

### Run Tests

```bash
npx hardhat test
```

### Deploy to BSC Mainnet

```bash
npx hardhat run scripts/deploy.js --network bsc
```

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for details.
