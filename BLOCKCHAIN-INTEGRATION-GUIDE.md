# Propellant HR Blockchain Integration Guide

This guide explains how to integrate the CoreDAO blockchain with the Propellant HR backend using role-based NFT credentials.

## Overview

The system uses the EnhancedPropellantBadgeNFT smart contract to manage role-based credentials on the CoreDAO blockchain. These credentials align with the role system in the Propellant HR backend.

## Role System

The smart contract's role system matches exactly with the backend's role constants:

```solidity
enum UserRole {
    NONE,
    USER,
    TALENT,
    ORGANIZATION,
    ADMIN,
    SUPER_ADMIN
}
```

These correspond to the backend role constants:

```typescript
export const ROLE_NONE = 0;
export const ROLE_USER = 1;
export const ROLE_TALENT = 2;
export const ROLE_ORGANIZATION = 3;
export const ROLE_ADMIN = 4;
export const ROLE_SUPER_ADMIN = 5;
```

## Deployment

### Smart Contract Deployment

1. Navigate to the corechain directory:

   ```bash
   cd c:\Projects\CORE\corechain
   ```

2. Compile the contract:

   ```bash
   npx hardhat compile
   ```

3. Deploy the contract to your target network (local, testnet, or mainnet):

   ```bash
   # For local development
   npx hardhat run scripts/deploy-enhanced-badge-nft-updated.js --network localhost

   # For testnet
   npx hardhat run scripts/deploy-enhanced-badge-nft-updated.js --network coreTestnet

   # For mainnet
   npx hardhat run scripts/deploy-enhanced-badge-nft-updated.js --network coreMainnet
   ```

4. The deployment script will save the contract address and other information in the `deployments` folder.

### Backend Integration

1. Install required dependencies in your NestJS backend:

   ```bash
   npm install ethers@^6.0.0
   ```

2. Create a relayer service that communicates with the blockchain:

   ```typescript
   // src/blockchain/blockchain-relayer.service.ts
   import { Injectable } from "@nestjs/common";
   import { ethers } from "ethers";

   @Injectable()
   export class BlockchainRelayerService {
     private provider: ethers.JsonRpcProvider;
     private wallet: ethers.Wallet;
     private contract: ethers.Contract;

     constructor() {
       // Initialize provider, wallet, and contract
       this.initializeBlockchain();
     }

     async initializeBlockchain() {
       // Connect to CoreDAO network
       this.provider = new ethers.JsonRpcProvider("CORE_DAO_RPC_URL");

       // Load private key from secure storage or environment variables
       const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;
       this.wallet = new ethers.Wallet(privateKey, this.provider);

       // Load contract ABI and address from deployment
       const contractAbi = require("./abi/EnhancedPropellantBadgeNFT.json");
       const contractAddress = process.env.NFT_CONTRACT_ADDRESS;

       // Create contract instance
       this.contract = new ethers.Contract(
         contractAddress,
         contractAbi,
         this.wallet
       );
     }

     // Method to issue credential to a user
     async issueCredential(
       userAddress: string,
       role: number,
       metadata: string
     ): Promise<string> {
       try {
         // Call the appropriate mint function based on the role
         let tx;

         switch (role) {
           case 3: // ORGANIZATION
             const orgName = metadata || "Default Organization";
             tx = await this.contract.organizationMintCredential(
               userAddress,
               orgName
             );
             break;

           case 2: // TALENT
           case 4: // ADMIN
           case 5: // SUPER_ADMIN
           default:
             tx = await this.contract.mintCredential(
               userAddress,
               role,
               metadata
             );
             break;
         }

         // Wait for transaction to be mined
         const receipt = await tx.wait();

         // Get tokenId from events (implementation depends on contract events)
         const tokenId = this.extractTokenIdFromReceipt(receipt);

         return tokenId;
       } catch (error) {
         console.error("Error issuing credential:", error);
         throw new Error(
           `Failed to issue blockchain credential: ${error.message}`
         );
       }
     }

     // Method to verify a user's role
     async verifyUserRole(userAddress: string): Promise<number> {
       try {
         const role = await this.contract.getUserRole(userAddress);
         return role;
       } catch (error) {
         console.error("Error verifying user role:", error);
         throw new Error(`Failed to verify user role: ${error.message}`);
       }
     }

     // Helper method to extract token ID from transaction receipt
     private extractTokenIdFromReceipt(
       receipt: ethers.TransactionReceipt
     ): string {
       // Implementation depends on your contract's event structure
       // This is a placeholder
       return "0";
     }
   }
   ```

3. Register the service in your NestJS module:

   ```typescript
   // src/blockchain/blockchain.module.ts
   import { Module } from "@nestjs/common";
   import { BlockchainRelayerService } from "./blockchain-relayer.service";

   @Module({
     providers: [BlockchainRelayerService],
     exports: [BlockchainRelayerService],
   })
   export class BlockchainModule {}
   ```

4. Use the service in your authentication or user management service:

   ```typescript
   // src/auth/auth.service.ts
   import { Injectable } from "@nestjs/common";
   import { BlockchainRelayerService } from "../blockchain/blockchain-relayer.service";

   @Injectable()
   export class AuthService {
     constructor(
       private readonly blockchainRelayerService: BlockchainRelayerService
     ) // other dependencies
     {}

     async assignRoleToUser(
       userId: string,
       walletAddress: string,
       role: number
     ): Promise<void> {
       // First update role in your database
       await this.userRepository.updateRole(userId, role);

       // Then issue blockchain credential
       let metadata = "";

       // For organizations, you may want to include organization name
       if (role === 3) {
         // ORGANIZATION
         const orgInfo = await this.organizationRepository.findById(userId);
         metadata = orgInfo.name;
       }

       // Issue credential on blockchain
       await this.blockchainRelayerService.issueCredential(
         walletAddress,
         role,
         metadata
       );
     }

     async validateBlockchainRole(
       userId: string,
       walletAddress: string
     ): Promise<boolean> {
       // Get user's expected role from database
       const user = await this.userRepository.findById(userId);
       const expectedRole = user.role;

       // Verify role on blockchain
       const blockchainRole =
         await this.blockchainRelayerService.verifyUserRole(walletAddress);

       // Check if roles match
       return blockchainRole === expectedRole;
     }
   }
   ```

## Security Considerations

1. **Private Key Management**: Store the blockchain private key securely using environment variables, a secrets management service, or a dedicated HSM.

2. **Gas Management**: Implement proper error handling and retry mechanisms for blockchain transactions.

3. **Role Synchronization**: Implement a process to keep database roles and blockchain roles in sync.

4. **Access Control**: Ensure only authorized services can trigger blockchain transactions.

## Testing

1. **Unit Testing**: Test the relayer service with mock blockchain responses.

2. **Integration Testing**: Test the entire flow from user registration to credential issuance.

3. **Role Verification**: Test that the system correctly verifies roles for various user types.

## Troubleshooting

1. **Transaction Failures**: Check gas price, network congestion, and contract state.

2. **Role Mismatch**: Verify that the role constants in the backend exactly match the enum values in the smart contract.

3. **Network Issues**: Ensure the CoreDAO RPC endpoint is accessible and responding correctly.

4. **Contract ABI**: Make sure you're using the correct ABI from the compiled contract.

## References

- [CoreDAO Documentation](https://docs.coredao.org/)
- [Ethers.js Documentation](https://docs.ethers.org/v6/)
