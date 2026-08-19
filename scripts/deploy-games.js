const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("==================================================");
  console.log(`Deploying LollySwap Games & Governance Contracts to ${network.name}`);
  console.log(`Deployer Address: ${deployer.address}`);
  console.log("==================================================");

  const isMainnet = network.config.chainId === 56;
  const ownerAddress = process.env.PROTOCOL_OWNER_SAFE || deployer.address;
  const collateralToken = process.env.COLLATERAL_TOKEN || (isMainnet
    ? "0x55d398326f99059fF775485246999027B3197955" // USDT Mainnet
    : "0xc69F045446e96D0a275b72486eEA773d087532d4"); // Testnet pUSDT

  console.log("\n1. Deploying GameFeeSplitter...");
  const GameFeeSplitter = await ethers.getContractFactory("GameFeeSplitter");
  const feeSplitter = await GameFeeSplitter.deploy(
    collateralToken,
    ownerAddress, // treasury
    ownerAddress, // buybackReceiver
    ownerAddress  // initialOwner
  );
  await feeSplitter.waitForDeployment();
  const feeSplitterAddr = await feeSplitter.getAddress();
  console.log(`GameFeeSplitter deployed to: ${feeSplitterAddr}`);

  console.log("\n2. Deploying FastRoundArena...");
  const FastRoundArena = await ethers.getContractFactory("FastRoundArena");
  const arena = await FastRoundArena.deploy(
    collateralToken,
    feeSplitterAddr,
    300, // 3.00% fee bps
    ownerAddress // admin
  );
  await arena.waitForDeployment();
  const arenaAddr = await arena.getAddress();
  console.log(`FastRoundArena deployed to: ${arenaAddr}`);

  console.log("\n3. Deploying WeeklyBuybackVote...");
  const WeeklyBuybackVote = await ethers.getContractFactory("WeeklyBuybackVote");
  const genesisTime = Math.floor(Date.now() / 1000);
  const voteContract = await WeeklyBuybackVote.deploy(
    ownerAddress, // initialOwner
    ownerAddress, // curator
    genesisTime
  );
  await voteContract.waitForDeployment();
  const voteAddr = await voteContract.getAddress();
  console.log(`WeeklyBuybackVote deployed to: ${voteAddr}`);

  console.log("\n4. Deploying BuybackDistributor...");
  const BuybackDistributor = await ethers.getContractFactory("BuybackDistributor");
  const buybackDistributor = await BuybackDistributor.deploy(
    ownerAddress, // initialOwner
    collateralToken,
    voteAddr
  );
  await buybackDistributor.waitForDeployment();
  const buybackAddr = await buybackDistributor.getAddress();
  console.log(`BuybackDistributor deployed to: ${buybackAddr}`);

  const deployedAddresses = {
    network: network.name,
    chainId: network.config.chainId,
    ownerAddress,
    collateralToken,
    GameFeeSplitter: feeSplitterAddr,
    FastRoundArena: arenaAddr,
    WeeklyBuybackVote: voteAddr,
    BuybackDistributor: buybackAddr,
    timestamp: new Date().toISOString()
  };

  const logsDir = path.join(__dirname, "../deployment-logs");
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  const logFile = path.join(logsDir, `games-deployment-${network.name}.json`);
  fs.writeFileSync(logFile, JSON.stringify(deployedAddresses, null, 2));
  console.log(`\nDeployment manifest saved to: ${logFile}`);
  console.log("==================================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
