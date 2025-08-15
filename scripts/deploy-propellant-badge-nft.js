const hre = require("hardhat");

async function main() {
  const NFT = await hre.ethers.getContractFactory("PropellantBadgeNFT");
  const nft = await NFT.deploy();
  await nft.waitForDeployment();
  console.log("PropellantBadgeNFT deployed to:", nft.target);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
