const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("EnhancedPropellantBadgeNFT: setTokenURI", function () {
  let contract, owner, org, admin, user;

  beforeEach(async function () {
    [owner, org, admin, user] = await ethers.getSigners();
    const NFT = await ethers.getContractFactory("EnhancedPropellantBadgeNFT");
    contract = await NFT.deploy();
    // await contract.deployed();
    // Set org and admin roles
    await contract.setOrganizationRole(org.address, "OrgName");
    await contract.setAdminRole(admin.address);
  });

  it("should allow organization to set token URI", async function () {
    // Mint as org
    await contract
      .connect(org)
      .organizationMintCredential(
        user.address,
        "ipfs://oldcid",
        "Title",
        "Recipient",
        Math.floor(Date.now() / 1000),
        0,
        "Certificate",
        "EvidenceHash"
      );
    const tokenId = 0; // First minted token
    // Set new URI
    await contract.connect(org).setTokenURI(tokenId, "ipfs://newcid");
    expect(await contract.tokenURI(tokenId)).to.equal("ipfs://newcid");
  });

  it("should allow admin to set token URI", async function () {
    await contract
      .connect(org)
      .organizationMintCredential(
        user.address,
        "ipfs://oldcid",
        "Title",
        "Recipient",
        Math.floor(Date.now() / 1000),
        0,
        "Certificate",
        "EvidenceHash"
      );
    const tokenId = 0;
    await contract.connect(admin).setTokenURI(tokenId, "ipfs://admincid");
    expect(await contract.tokenURI(tokenId)).to.equal("ipfs://admincid");
  });

  it("should revert if unauthorized user tries to set token URI", async function () {
    await contract
      .connect(org)
      .organizationMintCredential(
        user.address,
        "ipfs://oldcid",
        "Title",
        "Recipient",
        Math.floor(Date.now() / 1000),
        0,
        "Certificate",
        "EvidenceHash"
      );
    const tokenId = 0;
    await expect(
      contract.connect(user).setTokenURI(tokenId, "ipfs://badcid")
    ).to.be.revertedWith(
      "Only organization, admin, super admin, or owner can set token URI"
    );
  });
});
