const hre = require("hardhat");

async function main() {
  const Factory = await hre.ethers.getContractFactory("CoreAccountFactory");
  const factory = await Factory.deploy();
  await factory.waitForDeployment();
  console.log("CoreAccountFactory deployed to:", factory.target);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
