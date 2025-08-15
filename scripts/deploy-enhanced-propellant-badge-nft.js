const { ethers } = require("hardhat");

async function main() {
  // Get contract factory
  const NFT = await ethers.getContractFactory("EnhancedPropellantBadgeNFT");

  // Deploy contract
  const contract = await NFT.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const network = hre.network.name;
  const chainId = hre.network.config.chainId;
  const artifact = await hre.artifacts.readArtifact(
    "EnhancedPropellantBadgeNFT"
  );

  // Prepare deployment details
  const deploymentDetails = {
    contractName: "EnhancedPropellantBadgeNFT",
    address,
    network,
    chainId,
    abi: artifact.abi,
    deployedAt: new Date().toISOString(),
  };

  // Write to JSON file
  const fs = require("fs");
  const path = require("path");
  const outPath = path.join(
    __dirname,
    "..",
    "deployments",
    `EnhancedPropellantBadgeNFT_${network}.json`
  );
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(deploymentDetails, null, 2));

  console.log("EnhancedPropellantBadgeNFT deployed to:", address);
  console.log("Deployment details written to:", outPath);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
