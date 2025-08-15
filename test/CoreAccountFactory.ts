const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CoreAccountFactory", function () {
  let factory: any, owner: any, addr1: any;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("CoreAccountFactory");
    factory = await Factory.deploy();
    // await factory.deployed(); // Not needed in ethers v6
  });

  it("should create an account with profile and emit event", async function () {
    const salt = 123;
    const name = "Alice";
    const bio = "Blockchain dev";
    const email = "alice@example.com";
    const avatar = "avatar.png";

    const tx = await factory.createAccountWithProfile(
      addr1.address,
      salt,
      name,
      bio,
      email,
      avatar
    );

    const receipt = await tx.wait();
    // Parse logs for the AccountCreated event (ethers v6)
    const iface = factory.interface;
    const log = receipt.logs.find((log: any) => {
      try {
        return iface.parseLog(log).name === "AccountCreated";
      } catch {
        return false;
      }
    });
    const event = log ? iface.parseLog(log) : undefined;
    expect(event).to.not.be.undefined;
    expect(event.args.owner).to.equal(addr1.address);
    expect(event.args.salt).to.equal(salt);
    expect(event.args.name).to.equal(name);
    expect(event.args.bio).to.equal(bio);
    expect(event.args.email).to.equal(email);
    expect(event.args.avatar).to.equal(avatar);

    // Check mapping
    const accountAddr = await factory.accounts(addr1.address);
    expect(accountAddr).to.not.equal(ethers.ZeroAddress);
  });

  it("should predict the same account address as getAccount", async function () {
    const salt = 456;
    const name = "Bob";
    const bio = "Tester";
    const email = "bob@example.com";
    const avatar = "bob.png";

    const predicted = await factory.getAccount(
      addr1.address,
      salt,
      name,
      bio,
      email,
      avatar
    );
    await factory.createAccountWithProfile(
      addr1.address,
      salt,
      name,
      bio,
      email,
      avatar
    );
    const actual = await factory.accounts(addr1.address);
    expect(actual).to.equal(predicted);
  });
});