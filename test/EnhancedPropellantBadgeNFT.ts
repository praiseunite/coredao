import { expect } from "chai";
import { ethers } from "hardhat";

describe("EnhancedPropellantBadgeNFT", function () {
  // Using any type to avoid TypeScript errors since we don't have typings for this contract yet
  let nft: any;
  let owner: any;
  let organization: any;
  let user1: any;
  let user2: any;
  
  // User role enum from contract
  enum UserRole {
    None,
    User,
    Talent,
    Organization,
    Admin
  }

  beforeEach(async function () {
    // Deploy the contract before each test
    [owner, organization, user1, user2] = await ethers.getSigners();
    
    const NFTFactory = await ethers.getContractFactory("EnhancedPropellantBadgeNFT");
    nft = await NFTFactory.deploy();
  });

  describe("Role Management", function () {
    it("Should set user roles correctly", async function () {
      // Set user1 as Talent
      await nft.setUserRole(user1.address, UserRole.Talent);
      
      // Set organization as Organization
      await nft.setUserRole(organization.address, UserRole.Organization);
      
      // Verify roles
      expect(await nft.getUserRole(user1.address)).to.equal(UserRole.Talent);
      expect(await nft.getUserRole(organization.address)).to.equal(UserRole.Organization);
      
      // Verify organization check
      expect(await nft.isOrganization(organization.address)).to.be.true;
      expect(await nft.isOrganization(user1.address)).to.be.false;
    });
    
    it("Should set organization name", async function () {
      // Set organization role with name
      await nft.setOrganizationRole(organization.address, "Test Organization");
      
      // Verify role and name
      expect(await nft.getUserRole(organization.address)).to.equal(UserRole.Organization);
      expect(await nft.getOrganizationName(organization.address)).to.equal("Test Organization");
    });
  });
  
  describe("Credential Minting", function () {
    beforeEach(async function () {
      // Set up organization
      await nft.setOrganizationRole(organization.address, "Test Organization");
    });
    
    it("Should mint credential as organization", async function () {
      const orgNft = nft.connect(organization);
      
      // Mint credential
      const tx = await orgNft.organizationMintCredential(
        user1.address,
        "ipfs://QmTest",
        "Software Developer Certificate",
        "John Doe",
        Math.floor(Date.now() / 1000),  // Current timestamp
        Math.floor(Date.now() / 1000) + 31536000,  // Valid for 1 year
        "Certificate",
        "QmTestEvidence"
      );
      
      const receipt = await tx.wait();
      
      // Find event
      const events = receipt?.logs.filter(
        (x: any) => x.fragment && x.fragment.name === 'NftMinted'
      );
      
      // Ensure event exists
      expect(events.length).to.be.greaterThan(0);
      
      // Get token ID from event
      const tokenId = events[0].args[0];
      
      // Check ownership
      expect(await nft.ownerOf(tokenId)).to.equal(user1.address);
      
      // Check credential details
      const details = await nft.credentialDetails(tokenId);
      expect(details.title).to.equal("Software Developer Certificate");
      expect(details.issuer).to.equal("Test Organization");
      expect(details.isVerified).to.be.true; // Should be automatically verified
    });
    
    it("Should not allow non-organizations to mint organization credentials", async function () {
      const userNft = nft.connect(user1);
      
      // Try to mint credential as non-organization
      await expect(
        userNft.organizationMintCredential(
          user2.address,
          "ipfs://QmTest",
          "Invalid Certificate",
          "Jane Doe",
          Math.floor(Date.now() / 1000),
          Math.floor(Date.now() / 1000) + 31536000,
          "Certificate",
          "QmTestEvidence"
        )
  ).to.be.revertedWith("Only organizations, admins, or super admins can perform this action");
    });
  });
  
  describe("Credential Verification", function () {
    let tokenId: any;
    
    beforeEach(async function () {
      // Set up organization and mint a credential
      await nft.setOrganizationRole(organization.address, "Test Organization");
      
      const orgNft = nft.connect(organization);
      const tx = await orgNft.organizationMintCredential(
        user1.address,
        "ipfs://QmTest",
        "Software Developer Certificate",
        "John Doe",
        Math.floor(Date.now() / 1000),  // Current timestamp
        Math.floor(Date.now() / 1000) + 31536000,  // Valid for 1 year
        "Certificate",
        "QmTestEvidence"
      );
      
      const receipt = await tx.wait();
      const events = receipt?.logs.filter(
        (x: any) => x.fragment && x.fragment.name === 'NftMinted'
      );
      tokenId = events[0].args[0];
    });
    
    it("Should verify credentials are valid", async function () {
      // Check if credential is valid
      expect(await nft.isCredentialValid(tokenId)).to.be.true;
    });
    
    it("Should allow revoking credentials", async function () {
      // Organization revokes credential
      const orgNft = nft.connect(organization);
      await orgNft.revokeCredential(tokenId, "Testing revocation");
      
      // Check if credential is still valid
      expect(await nft.isCredentialValid(tokenId)).to.be.false;
    });
  });
});
