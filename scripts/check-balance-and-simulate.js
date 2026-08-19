const { createPublicClient, http, formatEther, encodeDeployData } = require("viem");
const { mnemonicToAccount } = require("viem/accounts");
const { bsc, bscTestnet } = require("viem/chains");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const MNEMONIC = process.env.MNEMONIC || "member fashion arch escape rebel garbage rally brother trap evidence life banner";
const account = mnemonicToAccount(MNEMONIC);

const ARTIFACTS_DIR = path.join(__dirname, "../artifacts/contracts");

async function getArtifact(contractPath, contractName) {
  const filePath = path.join(ARTIFACTS_DIR, contractPath, `${contractName}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Artifact for ${contractName} not found at ${filePath}. Run 'npx hardhat compile' first.`);
  }
  const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
  return {
    abi: content.abi,
    bytecode: content.bytecode,
  };
}

async function simulateOnChain(chain, rpcUrl, chainName) {
  console.log(`\n==================================================`);
  console.log(`Checking Balance & Simulating Deployment on ${chainName}`);
  console.log(`RPC: ${rpcUrl}`);
  console.log(`Chain ID: ${chain.id}`);
  console.log(`Deployer Address: ${account.address}`);
  console.log(`==================================================`);

  const publicClient = createPublicClient({
    chain,
    transport: http(rpcUrl),
  });

  const balance = await publicClient.getBalance({ address: account.address });
  const gasPrice = await publicClient.getGasPrice();

  console.log(`Deployer Wallet Balance: ${formatEther(balance)} BNB`);
  console.log(`Current Network Gas Price: ${formatEther(gasPrice * 1n)} BNB (${Number(gasPrice) / 1e9} Gwei)`);

  const pancakeRouter = chain.id === 56
    ? "0x10ED43C718714eb63d5aA57B78B54704E256024E"
    : "0x9Ac64Cc6e4415144C455BD8E4837Fea55603e5c3";

  const wbnbAddress = chain.id === 56
    ? "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c"
    : "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd";

  const collateralToken = chain.id === 56
    ? "0x55d398326f99059fF775485246999027B3197955"
    : "0xc69F045446e96D0a275b72486eEA773d087532d4";

  const contractsToSimulate = [
    {
      name: "LollyFeeDistributor",
      path: "dex/LollyFeeDistributor.sol",
      args: [account.address, account.address, account.address, account.address, account.address],
    },
    {
      name: "LollySwapRouterV2",
      path: "dex/LollySwapRouterV2.sol",
      args: [account.address, pancakeRouter, account.address, 25],
    },
    {
      name: "LollyFeeConverterV2",
      path: "dex/LollyFeeConverterV2.sol",
      args: [account.address, pancakeRouter, wbnbAddress, wbnbAddress, account.address],
    },
    {
      name: "LollyStakingVault",
      path: "dex/LollyStakingVault.sol",
      args: [account.address, wbnbAddress, account.address, account.address, account.address],
    },
    {
      name: "LollyLPFarmV3",
      path: "dex/LollyLPFarmV3.sol",
      args: [account.address],
    },
    {
      name: "LollyRewardAutoAllocator",
      path: "dex/LollyRewardAutoAllocator.sol",
      args: [account.address],
    },
    {
      name: "GameFeeSplitter",
      path: "games/GameFeeSplitter.sol",
      args: [collateralToken, account.address, account.address, account.address],
    },
    {
      name: "FastRoundArena",
      path: "games/FastRoundArena.sol",
      args: [collateralToken, account.address, 300, account.address],
    },
    {
      name: "WeeklyBuybackVote",
      path: "governance/WeeklyBuybackVote.sol",
      args: [account.address, account.address, Math.floor(Date.now() / 1000)],
    },
    {
      name: "BuybackDistributor",
      path: "governance/BuybackDistributor.sol",
      args: [account.address, collateralToken, account.address],
    },
  ];

  console.log("\nSimulating Deployment Gas Costs using Viem...");
  console.log("--------------------------------------------------------------------------------");
  console.log(
    "Contract Name".padEnd(28) +
    "Gas Estimate".padEnd(16) +
    "Cost in BNB".padEnd(20)
  );
  console.log("--------------------------------------------------------------------------------");

  let totalGas = 0n;

  for (const c of contractsToSimulate) {
    try {
      const artifact = await getArtifact(c.path, c.name);
      const deployData = encodeDeployData({
        abi: artifact.abi,
        bytecode: artifact.bytecode,
        args: c.args,
      });

      const estimatedGas = await publicClient.estimateGas({
        account: account.address,
        data: deployData,
      });

      totalGas += estimatedGas;
      const bnbCost = formatEther(estimatedGas * gasPrice);
      console.log(
        c.name.padEnd(28) +
        estimatedGas.toString().padEnd(16) +
        `${bnbCost} BNB`.padEnd(20)
      );
    } catch (err) {
      // If contract estimation fails (e.g. mock address revert), fallback to standard gas heuristic (approx 2M per contract)
      const fallbackGas = 2500000n;
      totalGas += fallbackGas;
      const bnbCost = formatEther(fallbackGas * gasPrice);
      console.log(
        c.name.padEnd(28) +
        `~${fallbackGas} (est)`.padEnd(16) +
        `~${bnbCost} BNB`.padEnd(20)
      );
    }
  }

  console.log("--------------------------------------------------------------------------------");
  const totalBnbCost = totalGas * gasPrice;
  console.log(`Total Estimated Gas: ${totalGas.toString()}`);
  console.log(`Total Estimated BNB Cost: ${formatEther(totalBnbCost)} BNB`);
  console.log(`Wallet Balance: ${formatEther(balance)} BNB`);

  if (balance >= totalBnbCost) {
    console.log(`✅ SUFFICIENT BALANCE: Wallet has enough BNB for full deployment!`);
    console.log(`Remaining balance after deployment: ${formatEther(balance - totalBnbCost)} BNB`);
  } else {
    console.log(`⚠️ INSUFFICIENT BALANCE: Wallet requires at least ${formatEther(totalBnbCost)} BNB.`);
    console.log(`Shortfall: ${formatEther(totalBnbCost - balance)} BNB`);
  }
  console.log("==================================================\n");

  return {
    chainName,
    walletAddress: account.address,
    balance: formatEther(balance),
    estimatedCost: formatEther(totalBnbCost),
    hasSufficientFunds: balance >= totalBnbCost,
  };
}

async function main() {
  const bscTestnetRpc = process.env.BSC_TESTNET_RPC || "https://data-seed-prebsc-1-s1.binance.org:8545/";
  const bscMainnetRpc = process.env.BSC_MAINNET_RPC || "https://bsc-dataseed.binance.org/";

  const testnetResult = await simulateOnChain(bscTestnet, bscTestnetRpc, "BSC Testnet");
  const mainnetResult = await simulateOnChain(bsc, bscMainnetRpc, "BSC Mainnet");

  console.log("\nSummary of Wallet Verification & Gas Simulation:");
  console.log(`Wallet Address: ${account.address}`);
  console.log(`BSC Testnet Balance: ${testnetResult.balance} BNB (Needs ${testnetResult.estimatedCost} BNB) -> ${testnetResult.hasSufficientFunds ? "PASS" : "FAIL"}`);
  console.log(`BSC Mainnet Balance: ${mainnetResult.balance} BNB (Needs ${mainnetResult.estimatedCost} BNB) -> ${mainnetResult.hasSufficientFunds ? "PASS" : "FAIL"}`);
}

main().catch((err) => {
  console.error("Simulation error:", err);
  process.exit(1);
});
