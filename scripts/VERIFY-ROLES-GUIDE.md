# Role Verification Script for EnhancedPropellantBadgeNFT

This script demonstrates how to verify a user's role using the EnhancedPropellantBadgeNFT contract.

```javascript
// scripts/verify-roles.js
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// Define user roles enum to match backend
const UserRole = {
  NONE: 0,
  USER: 1,
  TALENT: 2,
  ORGANIZATION: 3,
  ADMIN: 4,
  SUPER_ADMIN: 5,
};

// Role names for readable output
const RoleNames = {
  0: "NONE",
  1: "USER",
  2: "TALENT",
  3: "ORGANIZATION",
  4: "ADMIN",
  5: "SUPER_ADMIN",
};

async function main() {
  // Get deployment info
  const networkName = process.env.HARDHAT_NETWORK || "localhost";
  const deploymentPath = path.join(
    __dirname,
    "..",
    "deployments",
    `${networkName}-enhanced-badge-nft.json`
  );

  if (!fs.existsSync(deploymentPath)) {
    console.error(`Deployment file not found at ${deploymentPath}`);
    console.error(
      "Please deploy the contract first using deploy-enhanced-badge-nft-updated.js"
    );
    return;
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const contractAddress = deploymentInfo.address;

  console.log(
    `Using EnhancedPropellantBadgeNFT at ${contractAddress} on ${networkName}`
  );

  // Get contract instance
  const nft = await ethers.getContractAt(
    "EnhancedPropellantBadgeNFT",
    contractAddress
  );

  // Get accounts
  const [deployer, user1, user2, user3] = await ethers.getSigners();
  console.log("Using accounts:");
  console.log(`- Deployer (SUPER_ADMIN): ${deployer.address}`);

  // Check deployer role (should be SUPER_ADMIN)
  const deployerRole = await nft.getUserRole(deployer.address);
  console.log(`Deployer role: ${RoleNames[deployerRole]} (${deployerRole})`);

  // Demonstrate setting and verifying different roles
  if (user1) {
    console.log(`\nSetting USER role to ${user1.address}`);
    await nft.setUserRole(user1.address, UserRole.USER);

    const user1Role = await nft.getUserRole(user1.address);
    console.log(`User1 role: ${RoleNames[user1Role]} (${user1Role})`);
  }

  if (user2) {
    console.log(`\nSetting TALENT role to ${user2.address}`);
    await nft.setUserRole(user2.address, UserRole.TALENT);

    const user2Role = await nft.getUserRole(user2.address);
    console.log(`User2 role: ${RoleNames[user2Role]} (${user2Role})`);
  }

  if (user3) {
    console.log(`\nSetting ORGANIZATION role to ${user3.address}`);
    await nft.setOrganizationRole(user3.address, "Test Organization");

    const user3Role = await nft.getUserRole(user3.address);
    console.log(`User3 role: ${RoleNames[user3Role]} (${user3Role})`);

    // For organizations, also check the organization name
    const orgName = await nft.getOrganizationName(user3.address);
    console.log(`User3 organization name: ${orgName}`);
  }

  // Demonstrate minting a credential
  if (user1) {
    console.log(`\nMinting credential for ${user1.address}`);
    const tx = await nft.mintCredential(
      user1.address,
      UserRole.USER,
      "Sample Metadata"
    );
    const receipt = await tx.wait();

    console.log("Credential minted successfully!");
    console.log(`Transaction hash: ${receipt.hash}`);
  }

  // Check token balances
  if (user1) {
    const user1Balance = await nft.balanceOf(user1.address);
    console.log(`\nUser1 token balance: ${user1Balance}`);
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
```

To run this script:

```bash
# Run on local network
npx hardhat run scripts/verify-roles.js --network localhost

# Run on CoreDAO testnet
npx hardhat run scripts/verify-roles.js --network coreTestnet
```

The script demonstrates:

1. Reading the deployed contract address
2. Checking and setting user roles
3. Minting credentials
4. Verifying organization names
5. Checking token balances

This can be used as a basis for backend integration testing.
