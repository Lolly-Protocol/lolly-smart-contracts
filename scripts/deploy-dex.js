const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("==================================================");
  console.log(`Deploying LollySwap DEX Contracts to ${network.name}`);
  console.log(`Deployer Address: ${deployer.address}`);
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Deployer Balance: ${ethers.formatEther(balance)} Native`);
  console.log("==================================================");

  const isMainnet = network.config.chainId === 56;
  const ownerAddress = process.env.PROTOCOL_OWNER_SAFE || deployer.address;
  const pancakeRouter = isMainnet
    ? (process.env.PANCAKESWAP_ROUTER_MAINNET || "0x10ED43C718714eb63d5aA57B78B54704E256024E")
    : (process.env.PANCAKESWAP_ROUTER_TESTNET || "0x9Ac64Cc6e4415144C455BD8E4837Fea55603e5c3");

  const wbnbAddress = isMainnet
    ? "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c"
    : "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd";

  const swapFeeBps = 25; // 0.25% fee

  console.log("\n1. Deploying LollyFeeDistributor...");
  const LollyFeeDistributor = await ethers.getContractFactory("LollyFeeDistributor");
  const feeDistributor = await LollyFeeDistributor.deploy(
    ownerAddress,
    ownerAddress, // treasury
    ownerAddress, // farmRewards
    ownerAddress, // stakingRewards
    ownerAddress  // reserve
  );
  await feeDistributor.waitForDeployment();
  const feeDistributorAddr = await feeDistributor.getAddress();
  console.log(`LollyFeeDistributor deployed to: ${feeDistributorAddr}`);

  console.log("\n2. Deploying LollySwapRouterV2...");
  const LollySwapRouterV2 = await ethers.getContractFactory("LollySwapRouterV2");
  const router = await LollySwapRouterV2.deploy(
    ownerAddress,
    pancakeRouter,
    feeDistributorAddr,
    swapFeeBps
  );
  await router.waitForDeployment();
  const routerAddr = await router.getAddress();
  console.log(`LollySwapRouterV2 deployed to: ${routerAddr}`);

  console.log("\n3. Deploying LollyFeeConverterV2...");
  const LollyFeeConverterV2 = await ethers.getContractFactory("LollyFeeConverterV2");
  const rewardTokenAddr = process.env.ECOSYSTEM_TOKEN || wbnbAddress;
  const feeConverter = await LollyFeeConverterV2.deploy(
    ownerAddress,
    pancakeRouter,
    wbnbAddress,
    rewardTokenAddr,
    ownerAddress
  );
  await feeConverter.waitForDeployment();
  const feeConverterAddr = await feeConverter.getAddress();
  console.log(`LollyFeeConverterV2 deployed to: ${feeConverterAddr}`);

  console.log("\n4. Deploying LollyStakingVault...");
  const LollyStakingVault = await ethers.getContractFactory("LollyStakingVault");
  const stakingVault = await LollyStakingVault.deploy(
    ownerAddress,
    rewardTokenAddr,
    ownerAddress, // feeCollector
    ownerAddress, // liquidityReceiver
    ownerAddress  // treasuryReceiver
  );
  await stakingVault.waitForDeployment();
  const stakingVaultAddr = await stakingVault.getAddress();
  console.log(`LollyStakingVault deployed to: ${stakingVaultAddr}`);

  console.log("\n5. Deploying LollyLPFarmV3...");
  const LollyLPFarmV3 = await ethers.getContractFactory("LollyLPFarmV3");
  const lpFarm = await LollyLPFarmV3.deploy(ownerAddress);
  await lpFarm.waitForDeployment();
  const lpFarmAddr = await lpFarm.getAddress();
  console.log(`LollyLPFarmV3 deployed to: ${lpFarmAddr}`);

  console.log("\n6. Deploying LollyRewardAutoAllocator...");
  const LollyRewardAutoAllocator = await ethers.getContractFactory("LollyRewardAutoAllocator");
  const rewardAllocator = await LollyRewardAutoAllocator.deploy(ownerAddress);
  await rewardAllocator.waitForDeployment();
  const rewardAllocatorAddr = await rewardAllocator.getAddress();
  console.log(`LollyRewardAutoAllocator deployed to: ${rewardAllocatorAddr}`);

  const deployedAddresses = {
    network: network.name,
    chainId: network.config.chainId,
    ownerAddress,
    pancakeRouter,
    wbnbAddress,
    LollyFeeDistributor: feeDistributorAddr,
    LollySwapRouterV2: routerAddr,
    LollyFeeConverterV2: feeConverterAddr,
    LollyStakingVault: stakingVaultAddr,
    LollyLPFarmV3: lpFarmAddr,
    LollyRewardAutoAllocator: rewardAllocatorAddr,
    timestamp: new Date().toISOString()
  };

  const logsDir = path.join(__dirname, "../deployment-logs");
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  const logFile = path.join(logsDir, `dex-deployment-${network.name}.json`);
  fs.writeFileSync(logFile, JSON.stringify(deployedAddresses, null, 2));
  console.log(`\nDeployment manifest saved to: ${logFile}`);
  console.log("==================================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
