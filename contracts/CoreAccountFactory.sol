// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

contract CoreAccount {
    address public owner;
    uint256 public salt;
    string public name;
    string public bio;
    string public email;
    string public avatar;

    constructor(
        address _owner,
        uint256 _salt,
        string memory _name,
        string memory _bio,
        string memory _email,
        string memory _avatar
    ) {
        owner = _owner;
        salt = _salt;
        name = _name;
        bio = _bio;
        email = _email;
        avatar = _avatar;
    }
}

contract CoreAccountFactory {
    event AccountCreated(address indexed owner, address account, uint256 salt, string name, string bio, string email, string avatar);

    mapping(address => address) public accounts;

    function createAccountWithProfile(
        address owner,
        uint256 salt,
        string memory name,
        string memory bio,
        string memory email,
        string memory avatar
    ) external returns (address account) {
        require(owner != address(0), "Invalid owner");
        bytes32 saltHash = keccak256(abi.encodePacked(owner, salt, name, bio, email, avatar));
        bytes memory bytecode = abi.encodePacked(type(CoreAccount).creationCode, abi.encode(owner, salt, name, bio, email, avatar));
        assembly {
            account := create2(0, add(bytecode, 0x20), mload(bytecode), saltHash)
            if iszero(account) { revert(0, 0) }
        }
        accounts[owner] = account;
        emit AccountCreated(owner, account, salt, name, bio, email, avatar);
    }

    function getAccount(
        address owner,
        uint256 salt,
        string memory name,
        string memory bio,
        string memory email,
        string memory avatar
    ) public view returns (address predicted) {
        bytes32 saltHash = keccak256(abi.encodePacked(owner, salt, name, bio, email, avatar));
        bytes memory bytecode = abi.encodePacked(type(CoreAccount).creationCode, abi.encode(owner, salt, name, bio, email, avatar));
        bytes32 hash = keccak256(
            abi.encodePacked(
                bytes1(0xff),
                address(this),
                saltHash,
                keccak256(bytecode)
            )
        );
        predicted = address(uint160(uint256(hash)));
    }
}
