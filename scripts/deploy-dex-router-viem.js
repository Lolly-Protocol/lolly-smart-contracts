const { createPublicClient, createWalletClient, http, formatEther, encodeDeployData } = require("viem");
const { mnemonicToAccount } = require("viem/accounts");
const { bsc } = require("viem/chains");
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

  const recordFile = path.join(deploymentsDir, `dex-router-${networkName}.json`);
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

  console.log(`\n==================================================`);
  console.log(`✅ Deployment record saved:`);
  console.log(`  - Manifest: ${recordFile}`);
  console.log(`  - Latest: ${latestFile}`);
  console.log(`==================================================`);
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

  console.log(`  Estimated Gas: ${gasEstimate.toString()}`);

  const hash = await walletClient.deployContract({
    abi: artifact.abi,
    bytecode: artifact.bytecode,
    args,
    gas: (gasEstimate * 125n) / 100n, // 25% margin for safe execution
  });

  console.log(`  Tx Hash: ${hash}`);
  console.log(`  Waiting for transaction confirmation...`);

  const receipt = await publicClient.waitForTransactionReceipt({
    hash,
    confirmations: 2,
  });

  const contractAddress = receipt.contractAddress;
  console.log(`  🎉 ${contractName} successfully deployed to: ${contractAddress}`);
  console.log(`  Block Number: ${receipt.blockNumber}`);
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
  const chain = bsc;
  const rpcUrl = process.env.BSC_MAINNET_RPC || "https://bsc-dataseed.binance.org/";

  const publicClient = createPublicClient({ chain, transport: http(rpcUrl) });
  const walletClient = createWalletClient({ account, chain, transport: http(rpcUrl) });

  console.log("==================================================");
  console.log(`Deploying LollySwap DEX Core Contracts to BSC Mainnet (Viem)`);
  console.log("==================================================");
  console.log(`Network: ${chain.name} (Chain ID: ${chain.id})`);
  console.log(`Deployer: ${account.address}`);
  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`Deployer Balance: ${formatEther(balance)} BNB`);
  console.log("==================================================");

  if (balance < 2000000000000000n) {
    throw new Error("Insufficient BNB balance for deployment.");
  }

  const pancakeRouter = process.env.PANCAKESWAP_ROUTER_MAINNET || "0x10ED43C718714eb63d5aA57B78B54704E256024E";
  const ownerAddress = process.env.PROTOCOL_OWNER_SAFE || account.address;
  const swapFeeBps = 25; // 0.25% fee

  const deployed = {};

  // 1. Deploy LollyFeeDistributor
  deployed.LollyFeeDistributor = await deployContract(
    publicClient,
    walletClient,
    "LollyFeeDistributor",
    "dex/LollyFeeDistributor.sol",
    [ownerAddress, ownerAddress, ownerAddress, ownerAddress, ownerAddress]
  );

  // 2. Deploy LollySwapRouterV2
  deployed.LollySwapRouterV2 = await deployContract(
    publicClient,
    walletClient,
    "LollySwapRouterV2",
    "dex/LollySwapRouterV2.sol",
    [ownerAddress, pancakeRouter, deployed.LollyFeeDistributor.address, swapFeeBps]
  );

  await saveDeploymentRecord("bscMainnet", chain.id, deployed);

  console.log("\n==================================================");
  console.log("DEX Router Deployment Complete!");
  console.log(`LollyFeeDistributor: ${deployed.LollyFeeDistributor.address}`);
  console.log(`LollySwapRouterV2:   ${deployed.LollySwapRouterV2.address}`);
  console.log("==================================================");
}

main().catch((err) => {
  console.error("\n❌ Deployment failed:", err);
  process.exit(1);
});
