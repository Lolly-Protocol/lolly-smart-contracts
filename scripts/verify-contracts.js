const { run, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("==================================================");
  console.log(`Verifying LollySwap Smart Contracts on ${network.name}`);
  console.log("==================================================");

  const logsDir = path.join(__dirname, "../deployment-logs");
  const dexLogPath = path.join(logsDir, `dex-deployment-${network.name}.json`);
  const gamesLogPath = path.join(logsDir, `games-deployment-${network.name}.json`);

  if (fs.existsSync(dexLogPath)) {
    const dexData = JSON.parse(fs.readFileSync(dexLogPath, "utf8"));
    console.log("\n--- Verifying DEX Contracts ---");

    // 1. Verify LollyFeeDistributor
    try {
      console.log(`Verifying LollyFeeDistributor at ${dexData.LollyFeeDistributor}...`);
      await run("verify:verify", {
        address: dexData.LollyFeeDistributor,
        constructorArguments: [
          dexData.ownerAddress,
          dexData.ownerAddress,
          dexData.ownerAddress,
          dexData.ownerAddress,
          dexData.ownerAddress
        ],
      });
    } catch (err) {
      console.log(`LollyFeeDistributor verification note: ${err.message}`);
    }

    // 2. Verify LollySwapRouterV2
    try {
      console.log(`Verifying LollySwapRouterV2 at ${dexData.LollySwapRouterV2}...`);
      await run("verify:verify", {
        address: dexData.LollySwapRouterV2,
        constructorArguments: [
          dexData.ownerAddress,
          dexData.pancakeRouter,
          dexData.LollyFeeDistributor,
          25
        ],
      });
    } catch (err) {
      console.log(`LollySwapRouterV2 verification note: ${err.message}`);
    }

    // 3. Verify LollyFeeConverterV2
    try {
      console.log(`Verifying LollyFeeConverterV2 at ${dexData.LollyFeeConverterV2}...`);
      await run("verify:verify", {
        address: dexData.LollyFeeConverterV2,
        constructorArguments: [
          dexData.ownerAddress,
          dexData.pancakeRouter,
          dexData.wbnbAddress,
          dexData.wbnbAddress,
          dexData.ownerAddress
        ],
      });
    } catch (err) {
      console.log(`LollyFeeConverterV2 verification note: ${err.message}`);
    }

    // 4. Verify LollyStakingVault
    try {
      console.log(`Verifying LollyStakingVault at ${dexData.LollyStakingVault}...`);
      await run("verify:verify", {
        address: dexData.LollyStakingVault,
        constructorArguments: [
          dexData.ownerAddress,
          dexData.wbnbAddress,
          dexData.ownerAddress,
          dexData.ownerAddress,
          dexData.ownerAddress
        ],
      });
    } catch (err) {
      console.log(`LollyStakingVault verification note: ${err.message}`);
    }

    // 5. Verify LollyLPFarmV3
    try {
      console.log(`Verifying LollyLPFarmV3 at ${dexData.LollyLPFarmV3}...`);
      await run("verify:verify", {
        address: dexData.LollyLPFarmV3,
        constructorArguments: [dexData.ownerAddress],
      });
    } catch (err) {
      console.log(`LollyLPFarmV3 verification note: ${err.message}`);
    }

    // 6. Verify LollyRewardAutoAllocator
    try {
      console.log(`Verifying LollyRewardAutoAllocator at ${dexData.LollyRewardAutoAllocator}...`);
      await run("verify:verify", {
        address: dexData.LollyRewardAutoAllocator,
        constructorArguments: [dexData.ownerAddress],
      });
    } catch (err) {
      console.log(`LollyRewardAutoAllocator verification note: ${err.message}`);
    }
  }

  if (fs.existsSync(gamesLogPath)) {
    const gamesData = JSON.parse(fs.readFileSync(gamesLogPath, "utf8"));
    console.log("\n--- Verifying Games & Governance Contracts ---");

    // 1. Verify GameFeeSplitter
    try {
      console.log(`Verifying GameFeeSplitter at ${gamesData.GameFeeSplitter}...`);
      await run("verify:verify", {
        address: gamesData.GameFeeSplitter,
        constructorArguments: [
          gamesData.collateralToken,
          gamesData.ownerAddress,
          gamesData.ownerAddress,
          gamesData.ownerAddress
        ],
      });
    } catch (err) {
      console.log(`GameFeeSplitter verification note: ${err.message}`);
    }

    // 2. Verify FastRoundArena
    try {
      console.log(`Verifying FastRoundArena at ${gamesData.FastRoundArena}...`);
      await run("verify:verify", {
        address: gamesData.FastRoundArena,
        constructorArguments: [
          gamesData.collateralToken,
          gamesData.GameFeeSplitter,
          300,
          gamesData.ownerAddress
        ],
      });
    } catch (err) {
      console.log(`FastRoundArena verification note: ${err.message}`);
    }
  }

  console.log("\n==================================================");
  console.log("Contract verification sequence completed.");
  console.log("==================================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
