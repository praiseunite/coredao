import { ethers } from 'ethers';

// Helper class to interact with EnhancedPropellantBadgeNFT contract
export class EnhancedBadgeNFTClient {
  private contract: ethers.Contract;
  private provider: ethers.Provider;
  private wallet: ethers.Wallet | null = null;
  
  constructor(
    contractAddress: string, 
    contractABI: any, 
    providerUrl: string,
    privateKey?: string
  ) {
    // Setup provider
    this.provider = new ethers.JsonRpcProvider(providerUrl);
    
    // Setup wallet if private key is provided
    if (privateKey) {
      // Ensure private key has 0x prefix
      const formattedKey = privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`;
      this.wallet = new ethers.Wallet(formattedKey, this.provider);
    }
    
    // Setup contract instance
    this.contract = new ethers.Contract(
      contractAddress,
      contractABI,
      this.wallet || this.provider
    );
  }
  
  // Get wallet address
  public getAddress(): Promise<string> {
    if (!this.wallet) {
      throw new Error('No wallet initialized. Private key was not provided.');
    }
    return this.wallet.getAddress();
  }
  
  // Check if address has Organization role
  public async isOrganization(address: string): Promise<boolean> {
    return await this.contract.isOrganization(address);
  }
  
  // Get user role
  public async getUserRole(address: string): Promise<number> {
    return await this.contract.getUserRole(address);
  }
  
  // Set user as organization with name
  public async setOrganizationRole(
    address: string, 
    orgName: string
  ): Promise<ethers.TransactionResponse> {
    if (!this.wallet) {
      throw new Error('No wallet initialized. Private key was not provided.');
    }
    
    // Estimate gas for the transaction
    const gasEstimate = await this.contract.setOrganizationRole.estimateGas(
      address,
      orgName
    );
    
    // Add 20% buffer to gas estimate
    const gasLimit = Math.floor(Number(gasEstimate) * 1.2);
    
    // Submit transaction with gas limit
    return await this.contract.setOrganizationRole(
      address, 
      orgName,
      { gasLimit }
    );
  }
  
  // Mint credential as organization
  public async organizationMintCredential(
    to: string,
    uri: string,
    title: string,
    recipientName: string,
    issueDate: number = 0, // 0 will use current block timestamp
    expiryDate: number = 0, // 0 means no expiry
    credentialType: string,
    evidenceHash: string = ''
  ): Promise<ethers.TransactionResponse> {
    if (!this.wallet) {
      throw new Error('No wallet initialized. Private key was not provided.');
    }
    
    // Estimate gas for the transaction
    const gasEstimate = await this.contract.organizationMintCredential.estimateGas(
      to,
      uri,
      title,
      recipientName,
      issueDate,
      expiryDate,
      credentialType,
      evidenceHash
    );
    
    // Add 20% buffer to gas estimate
    const gasLimit = Math.floor(Number(gasEstimate) * 1.2);
    
    // Submit transaction with gas limit
    return await this.contract.organizationMintCredential(
      to,
      uri,
      title,
      recipientName,
      issueDate,
      expiryDate,
      credentialType,
      evidenceHash,
      { gasLimit }
    );
  }
  
  // Get credential details
  public async getCredentialDetails(tokenId: number): Promise<any> {
    return await this.contract.credentialDetails(tokenId);
  }
  
  // Check if a credential is valid
  public async isCredentialValid(tokenId: number): Promise<boolean> {
    return await this.contract.isCredentialValid(tokenId);
  }
  
  // Get all credentials owned by an address
  public async getCredentialsByOwner(address: string): Promise<number[]> {
    return await this.contract.getCredentialsByOwner(address);
  }
}
