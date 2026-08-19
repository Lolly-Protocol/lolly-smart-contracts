const { createPublicClient, createWalletClient, http, formatEther, encodeDeployData } = require("viem");
const { mnemonicToAccount } = require("viem/accounts");
const { bsc, bscTestnet } = require("viem/chains");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const MNEMONIC = process.env.MNEMONIC || "member fashion arch escape rebel garbage rally brother trap evidence life banner";
const account = mnemonicToAccount(MNEMONIC);

const ARTIFACTS_DIR = path.join(__dirname, "../artifacts/contracts");

function getArtifact(contractPath, contractName) {
  const filePath = path.join(ARTIFACTS_DIR, contractPath, `${contractName}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Artifact for ${contractName} not found at ${filePath}. Run 'npx hardhat compile' first.`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

async function saveDeploymentRecord(networkName, chainId, deployments) {
  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const recordFile = path.join(deploymentsDir, `deployments-${networkName}.json`);
  const latestFile = path.join(deploymentsDir, `latest-${networkName}.json`);

  const data = {
    network: networkName,
    chainId,
    deployer: account.address,
    timestamp: new Date().toISOString(),
    contracts: deployments,
  };

  fs.writeFileSync(recordFile, JSON.stringify(data, (k, v) => (typeof v === "bigint" ? v.toString() : v), 2));
  fs.writeFileSync(latestFile, JSON.stringify(data, (k, v) => (typeof v === "bigint" ? v.toString() : v), 2));

  console.log(`\n✅ Contract addresses & manifests successfully saved to:`);
  console.log(`  - ${recordFile}`);
  console.log(`  - ${latestFile}`);
}

async function deployContract(publicClient, walletClient, contractName, contractPath, args) {
  console.log(`\nDeploying ${contractName}...`);
  const artifact = getArtifact(contractPath, contractName);

  const gasEstimate = await publicClient.estimateGas({
    account: account.address,
    data: encodeDeployData({
      abi: artifact.abi,
      bytecode: artifact.bytecode,
      args,
    }),
  });

  const hash = await walletClient.deployContract({
    abi: artifact.abi,
    bytecode: artifact.bytecode,
    args,
    gas: (gasEstimate * 120n) / 100n, // 20% safety margin
  });

  console.log(`  Tx Hash: ${hash}`);
  console.log(`  Waiting for transaction confirmation...`);

  const receipt = await publicClient.waitForTransactionReceipt({
    hash,
    confirmations: 1,
  });

  const contractAddress = receipt.contractAddress;
  console.log(`  ✅ ${contractName} deployed at: ${contractAddress}`);
  console.log(`  Gas Used: ${receipt.gasUsed.toString()}`);

  return {
    address: contractAddress,
    txHash: hash,
    blockNumber: receipt.blockNumber,
    gasUsed: receipt.gasUsed,
    constructorArgs: args,
  };
}

async function main() {
  const networkArg = process.argv[2] || "bscMainnet";
  const isMainnet = networkArg === "bscMainnet" || networkArg === "mainnet";

  const chain = isMainnet ? bsc : bscTestnet;
  const rpcUrl = isMainnet
    ? (process.env.BSC_MAINNET_RPC || "https://bsc-dataseed.binance.org/")
    : (process.env.BSC_TESTNET_RPC || "https://data-seed-prebsc-1-s1.binance.org:8545/");

  const publicClient = createPublicClient({ chain, transport: http(rpcUrl) });
  const walletClient = createWalletClient({ account, chain, transport: http(rpcUrl) });

  console.log("==================================================");
  console.log(`LollySwap Protocol Deployment (Powered by Viem)`);
  console.log("==================================================");
  console.log(`Network: ${chain.name} (Chain ID: ${chain.id})`);
  console.log(`Deployer: ${account.address}`);
  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`Deployer Balance: ${formatEther(balance)} BNB`);
  console.log("==================================================");

  const pancakeRouter = isMainnet
    ? (process.env.PANCAKESWAP_ROUTER_MAINNET || "0x10ED43C718714eb63d5aA57B78B54704E256024E")
    : (process.env.PANCAKESWAP_ROUTER_TESTNET || "0x9Ac64Cc6e4415144C455BD8E4837Fea55603e5c3");

  const wbnbAddress = isMainnet
    ? "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c"
    : "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd";

  const collateralToken = isMainnet
    ? "0x55d398326f99059fF775485246999027B3197955"
    : "0xc69F045446e96D0a275b72486eEA773d087532d4";

  const ownerAddress = process.env.PROTOCOL_OWNER_SAFE || account.address;
  const deployed = {};

  // 1. LollyFeeDistributor
  deployed.LollyFeeDistributor = await deployContract(
    publicClient,
    walletClient,
    "LollyFeeDistributor",
    "dex/LollyFeeDistributor.sol",
    [ownerAddress, ownerAddress, ownerAddress, ownerAddress, ownerAddress]
  );

  // 2. LollySwapRouterV2
  deployed.LollySwapRouterV2 = await deployContract(
    publicClient,
    walletClient,
    "LollySwapRouterV2",
    "dex/LollySwapRouterV2.sol",
    [ownerAddress, pancakeRouter, deployed.LollyFeeDistributor.address, 25]
  );

  // 3. LollyFeeConverterV2
  deployed.LollyFeeConverterV2 = await deployContract(
    publicClient,
    walletClient,
    "LollyFeeConverterV2",
    "dex/LollyFeeConverterV2.sol",
    [ownerAddress, pancakeRouter, wbnbAddress, wbnbAddress, ownerAddress]
  );

  // 4. LollyStakingVault
  deployed.LollyStakingVault = await deployContract(
    publicClient,
    walletClient,
    "LollyStakingVault",
    "dex/LollyStakingVault.sol",
    [ownerAddress, wbnbAddress, ownerAddress, ownerAddress, ownerAddress]
  );

  // 5. LollyLPFarmV3
  deployed.LollyLPFarmV3 = await deployContract(
    publicClient,
    walletClient,
    "LollyLPFarmV3",
    "dex/LollyLPFarmV3.sol",
    [ownerAddress]
  );

  // 6. LollyRewardAutoAllocator
  deployed.LollyRewardAutoAllocator = await deployContract(
    publicClient,
    walletClient,
    "LollyRewardAutoAllocator",
    "dex/LollyRewardAutoAllocator.sol",
    [ownerAddress]
  );

  // 7. GameFeeSplitter
  deployed.GameFeeSplitter = await deployContract(
    publicClient,
    walletClient,
    "GameFeeSplitter",
    "games/GameFeeSplitter.sol",
    [collateralToken, ownerAddress, ownerAddress, ownerAddress]
  );

  // 8. FastRoundArena
  deployed.FastRoundArena = await deployContract(
    publicClient,
    walletClient,
    "FastRoundArena",
    "games/FastRoundArena.sol",
    [collateralToken, deployed.GameFeeSplitter.address, 300, ownerAddress]
  );

  // 9. WeeklyBuybackVote
  deployed.WeeklyBuybackVote = await deployContract(
    publicClient,
    walletClient,
    "WeeklyBuybackVote",
    "governance/WeeklyBuybackVote.sol",
    [ownerAddress, ownerAddress, Math.floor(Date.now() / 1000)]
  );

  // 10. BuybackDistributor
  deployed.BuybackDistributor = await deployContract(
    publicClient,
    walletClient,
    "BuybackDistributor",
    "governance/BuybackDistributor.sol",
    [ownerAddress, collateralToken, deployed.WeeklyBuybackVote.address]
  );

  await saveDeploymentRecord(chain.name, chain.id, deployed);
  console.log("\n==================================================");
  console.log("Deployment completed successfully!");
  console.log("==================================================");
}

main().catch((err) => {
  console.error("\n❌ Deployment failed:", err);
  process.exit(1);
});
