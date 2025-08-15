// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.22;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PropellantBadgeNFT is ERC721, ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;
    // Mapping from tokenId to approver address
    mapping(uint256 => address) public approverOf;

    // Event emitted when NFT is minted
    event NftMinted(uint256 indexed tokenId, address indexed owner, address indexed approver);

    constructor() ERC721("PropellantBadge", "PBDG") Ownable(msg.sender) {}

    function safeMint(address to, string memory uri) public onlyOwner {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        approverOf[tokenId] = msg.sender;
        emit NftMinted(tokenId, to, msg.sender);
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
