# Integration Guide: Enhanced Credential NFT System

This guide outlines how to integrate the EnhancedPropellantBadgeNFT contract with your existing backend systems to enable organization-based credential minting on CoreDAO.

## Overview of the Solution

We've developed a role-based NFT contract that addresses the key requirements:

1. **Organization-Based Minting**: Organizations can now mint credentials directly through their role in the contract
2. **Automatic Verification**: Credentials minted by organizations are automatically verified
3. **On-Chain Metadata**: All credential details are stored on-chain for transparency and verification
4. **Role System Integration**: Contract roles align with your backend role system (User, Talent, Organization, Admin)

## Key Components

1. **EnhancedPropellantBadgeNFT Contract**: The smart contract providing all credential functionality
2. **Deployment Scripts**: Scripts for deploying and testing the contract
3. **TypeScript Client**: Helper class for backend integration with ethers.js
4. **Sample Relayer Service**: Example implementation for backend integration

## Integration Steps

### 1. Deploy the Enhanced Contract

```bash
npx hardhat run scripts/deploy-enhanced-badge-nft.js --network coretest
```

This will:

- Deploy the contract to CoreDAO testnet
- Save deployment info to `deployments/coretest-enhanced-badge-nft.json`
- Attempt to verify the contract on the block explorer

### 2. Set Up Organization Accounts

Once deployed, you need to set up your organizations:

```javascript
// In your backend initialization code:
const contractAddress = "0xYourDeployedContractAddress";
const contractABI = [...]; // ABI from compilation
const adminPrivateKey = "0xYourAdminPrivateKey";

// Initialize contract with admin account
const provider = new ethers.JsonRpcProvider("https://test2.btcs.network");
const adminWallet = new ethers.Wallet(adminPrivateKey, provider);
const contract = new ethers.Contract(contractAddress, contractABI, adminWallet);

// For each organization in your database
for (const org of organizations) {
  await contract.setOrganizationRole(org.walletAddress, org.name);
  console.log(`Set organization role for ${org.name} (${org.walletAddress})`);
}
```

### 3. Update Your Relayer Service

Modify your relayer service to work with the new contract:

1. Update the private key formatting to include 0x prefix:

```javascript
const privateKey = wallet.privateKey.startsWith("0x")
  ? wallet.privateKey
  : `0x${wallet.privateKey}`;
```

2. Add proper gas estimation:

```javascript
const gasEstimate = await contract.organizationMintCredential
  .estimateGas
  // parameters...
  ();
const gasLimit = Math.floor(Number(gasEstimate) * 1.2); // Add 20% buffer
```

3. Include balance checks:

```javascript
const balance = await provider.getBalance(walletAddress);
if (balance === BigInt(0)) {
  throw new Error("Insufficient funds");
}
```

### 4. Credential Minting Process

When an organization needs to mint a credential:

1. Get the organization's wallet from your database
2. Create an instance of the contract connected to the organization's wallet
3. Call the `organizationMintCredential` function with the credential details
4. Process and save the transaction result, including the token ID

Example:

```javascript
// In your credential service:
async mintCredentialAsOrganization(organizationId, credentialData) {
  const organization = await this.organizationModel.findById(organizationId);
  if (!organization || !organization.walletId) {
    throw new Error("Organization or wallet not found");
  }

  const wallet = await this.walletModel.findById(organization.walletId);
  if (!wallet) {
    throw new Error("Wallet not found");
  }

  // Prepare data for the relayer
  const data = {
    method: "organizationMintCredential",
    abi: contractABI,
    params: {
      uri: `ipfs://${credentialData.ipfsHash}`,
      title: credentialData.title,
      recipientName: credentialData.recipientName,
      issueDate: Math.floor(Date.now() / 1000),
      expiryDate: credentialData.expiry
        ? Math.floor(new Date(credentialData.expiry).getTime() / 1000)
        : 0,
      credentialType: credentialData.type,
      evidenceHash: credentialData.evidenceHash || "",
      credentialId: credentialData._id,
    },
  };

  // Call the relayer service
  return this.relayerService.processTransaction(
    wallet._id,
    credentialData.recipientAddress,
    contractAddress,
    data,
    "core" // Chain ID
  );
}
```

### 5. Credential Verification

To verify a credential in your system:

```javascript
async verifyCredential(tokenId) {
  // Initialize contract with read-only provider
  const provider = new ethers.JsonRpcProvider("https://test2.btcs.network");
  const contract = new ethers.Contract(contractAddress, contractABI, provider);

  // Check if credential is valid
  const isValid = await contract.isCredentialValid(tokenId);
  if (!isValid) {
    return { valid: false, reason: "Credential is not valid (revoked or expired)" };
  }

  // Get details
  const details = await contract.credentialDetails(tokenId);

  return {
    valid: true,
    details: {
      title: details.title,
      issuer: details.issuer,
      recipientName: details.recipientName,
      issueDate: new Date(Number(details.issueDate) * 1000),
      expiryDate: details.expiryDate > 0 ? new Date(Number(details.expiryDate) * 1000) : null,
      credentialType: details.credentialType,
      isVerified: details.isVerified,
      evidenceHash: details.evidenceHash
    }
  };
}
```

## Troubleshooting

### Transaction Issues

If transactions are failing:

1. **Check Wallet Balance**: Ensure the wallet has sufficient CORE tokens
2. **Review Gas Settings**: CoreDAO might need different gas parameters
3. **Private Key Format**: Ensure 0x prefix is present for ethers.js v6
4. **Contract Address**: Verify the contract is deployed correctly
5. **RPC Node**: Ensure the RPC endpoint is responsive and correctly configured

### Role Issues

If organization minting fails:

1. **Role Assignment**: Verify the organization has the Organization role
2. **Permissions**: Check that the organization's wallet is correctly set up
3. **Error Messages**: Look for specific revert reasons in the transaction logs

## Additional Resources

- CoreDAO Block Explorer: https://scan.coredao.org/
- CoreDAO RPC Endpoints: https://test2.btcs.network (testnet)
- Ethers.js Documentation: https://docs.ethers.org/v6/
