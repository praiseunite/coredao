// scripts/verify-roles.ts
import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

// Define user roles enum to match backend
enum UserRole {
  NONE = 0,
  USER = 1,
  TALENT = 2,
  ORGANIZATION = 3,
  ADMIN = 4,
  SUPER_ADMIN = 5
}

// Role names for readable output
const RoleNames: Record<number, string> = {
  0: "NONE",
  1: "USER",
  2: "TALENT",
  3: "ORGANIZATION",
  4: "ADMIN",
  5: "SUPER_ADMIN"
};

async function main() {
  // Get deployment info
  const networkName = process.env.HARDHAT_NETWORK || "localhost";
  const deploymentPath = path.join(__dirname, "..", "deployments", `${networkName}-enhanced-badge-nft.json`);
  
  if (!fs.existsSync(deploymentPath)) {
    console.error(`Deployment file not found at ${deploymentPath}`);
    console.error("Please deploy the contract first using deploy-enhanced-badge-nft-updated.ts");
    return;
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const contractAddress = deploymentInfo.address;
  
  console.log(`Using EnhancedPropellantBadgeNFT at ${contractAddress} on ${networkName}`);
  
  // Get contract instance
  const nft = await ethers.getContractAt("EnhancedPropellantBadgeNFT", contractAddress);
  
  // Get accounts
  const [deployer, user1, user2, user3] = await ethers.getSigners();
  console.log("Using accounts:");
  console.log(`- Deployer (SUPER_ADMIN): ${deployer.address}`);
  
  // Check deployer role (should be SUPER_ADMIN)
  const deployerRole = await nft.getUserRole(deployer.address);
  console.log(`Deployer role: ${RoleNames[Number(deployerRole)]} (${deployerRole})`);
  
  // Demonstrate setting and verifying different roles
  if (user1) {
    console.log(`\nSetting USER role to ${user1.address}`);
    await nft.setUserRole(user1.address, UserRole.USER);
    
    const user1Role = await nft.getUserRole(user1.address);
    console.log(`User1 role: ${RoleNames[Number(user1Role)]} (${user1Role})`);
  }
  
  if (user2) {
    console.log(`\nSetting TALENT role to ${user2.address}`);
    await nft.setUserRole(user2.address, UserRole.TALENT);
    
    const user2Role = await nft.getUserRole(user2.address);
    console.log(`User2 role: ${RoleNames[Number(user2Role)]} (${user2Role})`);
  }
  
  if (user3) {
    console.log(`\nSetting ORGANIZATION role to ${user3.address}`);
    await nft.setOrganizationRole(user3.address, "Test Organization");
    
    const user3Role = await nft.getUserRole(user3.address);
    console.log(`User3 role: ${RoleNames[Number(user3Role)]} (${user3Role})`);
    
    // For organizations, also check the organization name
    const orgName = await nft.getOrganizationName(user3.address);
    console.log(`User3 organization name: ${orgName}`);
  }
  
  // Demonstrate minting a credential
  if (user1) {
    console.log(`\nMinting credential for ${user1.address}`);
    // Pass all required arguments for mintCredential
    const tx = await nft.mintCredential(
  user1.address,
  "ipfs://metadata", // uri
  "Title",
  "Issuer",
  "Recipient Name",
  Math.floor(Date.now() / 1000), // issueDate
  0, // expiryDate
  "Badge", // credentialType
  "EvidenceHash"
    );
    const receipt = await tx.wait();
    
    console.log("Credential minted successfully!");
    if (receipt) {
      console.log(`Transaction hash: ${receipt.hash}`);
    }
  }
  
  // Check token balances
  if (user1) {
    const user1Balance = await nft.balanceOf(user1.address);
    console.log(`\nUser1 token balance: ${user1Balance.toString()}`);
  }
  
  console.log("\nRole verification complete!");
}

// Execute the script
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
