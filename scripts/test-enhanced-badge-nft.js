const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Testing EnhancedPropellantBadgeNFT...");

  // Get deployment info if available
  let contractAddress;
  const deploymentPath = path.join(
    __dirname,
    "..",
    "deployments",
    `${network.name}-enhanced-badge-nft.json`
  );

  if (fs.existsSync(deploymentPath)) {
    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
    contractAddress = deploymentInfo.address;
    console.log(`Using deployed contract at: ${contractAddress}`);
  } else {
    console.log("No deployment found. Deploying new contract...");
    const EnhancedPropellantBadgeNFT = await ethers.getContractFactory(
      "EnhancedPropellantBadgeNFT"
    );
    const nft = await EnhancedPropellantBadgeNFT.deploy();
    await nft.waitForDeployment();
    contractAddress = await nft.getAddress();
    console.log(`New contract deployed at: ${contractAddress}`);
  }

  // Get contract instance
  const nft = await ethers.getContractAt(
    "EnhancedPropellantBadgeNFT",
    contractAddress
  );

  // Get signers
  const [deployer, organization, user1, user2] = await ethers.getSigners();

  console.log("Setting up organization role...");
  await nft.setOrganizationRole(organization.address, "Test Organization");
  console.log(`Organization role set for: ${organization.address}`);

  // Verify organization role was set correctly
  const isOrg = await nft.isOrganization(organization.address);
  console.log(`Is organization: ${isOrg}`);

  const orgName = await nft.getOrganizationName(organization.address);
  console.log(`Organization name: ${orgName}`);

  // Mint a credential as the organization
  console.log("Minting credential as organization...");
  const orgNft = nft.connect(organization);

  const tx = await orgNft.organizationMintCredential(
    user1.address,
    "ipfs://QmExample",
    "Software Developer Certificate",
    "John Doe",
    Math.floor(Date.now() / 1000), // Current timestamp
    Math.floor(Date.now() / 1000) + 31536000, // Valid for 1 year
    "Certificate",
    "QmExampleEvidenceHash"
  );

  const receipt = await tx.wait();
  console.log("Credential minted!", receipt.hash);

  // Get the token ID from the event
  const event = receipt.logs.find(
    (log) => log.fragment && log.fragment.name === "NftMinted"
  );

  if (!event) {
    console.error("NftMinted event not found");
    return;
  }

  const tokenId = event.args[0];
  console.log(`Token ID: ${tokenId}`);

  // Get credential details
  const credentialDetails = await nft.credentialDetails(tokenId);
  console.log("Credential details:", {
    title: credentialDetails.title,
    issuer: credentialDetails.issuer,
    recipientName: credentialDetails.recipientName,
    issueDate: new Date(
      Number(credentialDetails.issueDate) * 1000
    ).toISOString(),
    expiryDate: new Date(
      Number(credentialDetails.expiryDate) * 1000
    ).toISOString(),
    credentialType: credentialDetails.credentialType,
    isVerified: credentialDetails.isVerified,
    isRevoked: credentialDetails.isRevoked,
    evidenceHash: credentialDetails.evidenceHash,
  });

  // Check if credential is valid
  const isValid = await nft.isCredentialValid(tokenId);
  console.log(`Is credential valid: ${isValid}`);

  // Get credentials by owner
  const credentials = await nft.getCredentialsByOwner(user1.address);
  console.log(
    `Credentials owned by ${user1.address}:`,
    credentials.map((c) => c.toString())
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
