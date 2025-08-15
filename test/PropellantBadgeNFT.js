const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PropellantBadgeNFT", function () {
  let nftContract;
  let owner;
  let addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    const NFT = await ethers.getContractFactory("PropellantBadgeNFT");
    nftContract = await NFT.deploy();
    await nftContract.waitForDeployment();
  });

  it("should mint an NFT to the specified address", async function () {
    const tokenURI = "https://example.com/metadata/1.json";
    await nftContract.safeMint(addr1.address, tokenURI);
    expect(await nftContract.ownerOf(0)).to.equal(addr1.address);
    expect(await nftContract.tokenURI(0)).to.equal(tokenURI);
  });

  it("should not allow non-owner to mint", async function () {
    const tokenURI = "https://example.com/metadata/2.json";
    await expect(
      nftContract.connect(addr1).safeMint(addr1.address, tokenURI)
    ).to.be.revertedWithCustomError(nftContract, "OwnableUnauthorizedAccount");
  });
});
