# EnhancedPropellantBadgeNFT

A role-based NFT contract for issuing and verifying credentials on the CoreDAO blockchain.

## Overview

This enhanced NFT contract provides a comprehensive solution for credential issuance and verification with role-based access control. It allows organizations to mint credentials (certificates, badges, diplomas, etc.) for talents, with built-in verification mechanisms.

## Key Features

- **Role-Based Access Control**: Different roles (User, Talent, Organization, Admin) with specific permissions
- **Organization-Specific Minting**: Organizations can mint credentials directly
- **On-Chain Credential Metadata**: Store all credential details directly on the blockchain
- **Automatic Verification**: Credentials minted by organizations are automatically verified
- **Revocation Support**: Allows credentials to be revoked if needed

## Contract Structure

The contract implements:

- **ERC721** standard for NFT functionality
- **Role management** for different user types
- **Credential lifecycle management** (issuance, verification, revocation)
- **Ownership tracking** for enumeration capabilities

## User Roles

- `None (0)`: Default state with no special permissions
- `User (1)`: Regular user with basic permissions
- `Talent (2)`: Talent user who can receive credentials
- `Organization (3)`: Can issue and verify credentials
- `Admin (4)`: Administrative role with all permissions

## Setup and Deployment

### Prerequisites

- Node.js and npm/yarn
- Hardhat development environment
- CoreDAO RPC endpoint

### Installation

1. Install dependencies:

```
npm install
```

2. Compile the contract:

```
npx hardhat compile
```

3. Deploy to CoreDAO test network:

```
npx hardhat run scripts/deploy-enhanced-badge-nft.js --network coretest
```

## Usage Examples

### Setting Up an Organization

```javascript
// Connect to contract
const nft = await ethers.getContractAt(
  "EnhancedPropellantBadgeNFT",
  contractAddress
);

// Set organization role with name
await nft.setOrganizationRole(organizationAddress, "Example Organization");
```

### Minting Credential as Organization

```javascript
// Connect as organization
const orgNft = nft.connect(organizationSigner);

// Mint credential
const tx = await orgNft.organizationMintCredential(
  recipientAddress,
  "ipfs://metadata-uri",
  "Software Developer Certificate",
  "Recipient Name",
  issueTimestamp,
  expiryTimestamp,
  "Certificate",
  "ipfs://evidence-hash"
);

// Get transaction receipt
const receipt = await tx.wait();
```

### Verifying a Credential

```javascript
// Check if credential is valid
const isValid = await nft.isCredentialValid(tokenId);

// Get credential details
const details = await nft.credentialDetails(tokenId);
```

## Integration with Backend

To integrate this contract with a backend service (NestJS example):

1. Initialize the contract client using ethers.js
2. Set up organization accounts by calling `setOrganizationRole`
3. Create a service to mint credentials when requested
4. Implement verification logic to check credential validity

## Troubleshooting Common Issues

### Transaction Failures

- **Private Key Format**: Ensure private keys have 0x prefix for ethers.js v6
- **Gas Estimation**: Use proper gas estimation with buffer for complex operations
- **Balance Checks**: Always check wallet balance before sending transactions

### Contract Role Assignment

- Ensure the account calling `setOrganizationRole` is the contract owner
- Verify role assignment with `getUserRole` and `isOrganization` functions

## Testing

Run the test suite:

```
npx hardhat test
```

## License

UNLICENSED
