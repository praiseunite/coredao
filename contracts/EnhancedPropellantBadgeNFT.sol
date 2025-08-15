// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.22;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
// Removed Counters import, using simple uint256 counter instead

// Note: We removed ERC721Enumerable due to compatibility issues with ERC721URIStorage in newer OpenZeppelin versions
contract EnhancedPropellantBadgeNFT is ERC721, ERC721URIStorage, Ownable {
    // Simple token ID counter
    uint256 private _nextTokenId;
    
    // Helper function to check if a token exists
    function _exists(uint256 tokenId) internal view returns (bool) {
        return _ownerOf(tokenId) != address(0);
    }
    
    // Manual tracking for enumeration functionality
    mapping(address => uint256[]) private _ownerTokens;
    mapping(uint256 => uint256) private _ownedTokensIndex;
    uint256[] private _allTokens;

    // Enhanced credential metadata
    struct CredentialMetadata {
        string title;
        string issuer;        // Organization that issued the credential
        string recipientName; // Optional: name of recipient
        uint256 issueDate;    // Timestamp when credential was issued
        uint256 expiryDate;   // Timestamp when credential expires (0 if no expiry)
        string credentialType; // Certificate, Badge, Diploma, etc.
        bool isVerified;      // Whether it's been verified by a third party
        bool isRevoked;       // Whether it's been revoked
        string evidenceHash;  // Hash of supporting evidence (could be IPFS)
    }

    // Enum for user roles - matching backend roles exactly
    enum UserRole {
        NONE,           // 0: No role
        USER,           // 1: Regular user
        TALENT,         // 2: Talent user
        ORGANIZATION,   // 3: Organization account
        ADMIN,          // 4: Admin user
        SUPER_ADMIN     // 5: Super Admin user with highest privileges
    }

    // Mappings for enhanced functionality
    mapping(uint256 => CredentialMetadata) public credentialDetails;
    mapping(uint256 => address) public approverOf;
    mapping(uint256 => address) public verifierOf;
    mapping(address => bool) public authorizedIssuers;
    mapping(address => bool) public authorizedVerifiers;
    mapping(address => UserRole) public userRoles;  // Store user roles
    mapping(address => string) public organizationNames;  // Store organization names

    // Events for better tracking on explorer
    event NftMinted(
        uint256 indexed tokenId, 
        address indexed owner, 
        address indexed approver,
        string title,
        uint256 issueDate
    );
    event CredentialVerified(uint256 indexed tokenId, address indexed verifier);
    event CredentialRevoked(uint256 indexed tokenId, address indexed revoker, string reason);
    event IssuerAuthorized(address indexed issuer, address indexed authorizedBy);
    event VerifierAuthorized(address indexed verifier, address indexed authorizedBy);
    event UserRoleAssigned(address indexed user, UserRole role);
    event OrganizationCredentialIssued(
        uint256 indexed tokenId,
        address indexed issuer,
        address indexed recipient,
        string credentialType,
        UserRole issuerRole
    );

    constructor() ERC721("PropellantBadge", "PBDG") Ownable(msg.sender) {
        // Add contract deployer as first authorized issuer, verifier and SUPER_ADMIN
        authorizedIssuers[msg.sender] = true;
        authorizedVerifiers[msg.sender] = true;
        userRoles[msg.sender] = UserRole.SUPER_ADMIN;
        
        emit UserRoleAssigned(msg.sender, UserRole.SUPER_ADMIN);
        emit IssuerAuthorized(msg.sender, msg.sender);
        emit VerifierAuthorized(msg.sender, msg.sender);
    }

    // Modifier to restrict functions to authorized issuers, organizations, admins or super admins
    modifier onlyAuthorizedIssuer() {
        require(
            authorizedIssuers[msg.sender] || 
            userRoles[msg.sender] == UserRole.ORGANIZATION ||
            userRoles[msg.sender] == UserRole.ADMIN ||
            userRoles[msg.sender] == UserRole.SUPER_ADMIN ||
            owner() == msg.sender, 
            "Not authorized to issue: must be an authorized issuer, organization, admin, or super admin"
        );
        _;
    }

    // Modifier to restrict functions to authorized verifiers, organizations, admins or super admins
    modifier onlyAuthorizedVerifier() {
        require(
            authorizedVerifiers[msg.sender] || 
            userRoles[msg.sender] == UserRole.ORGANIZATION ||
            userRoles[msg.sender] == UserRole.ADMIN ||
            userRoles[msg.sender] == UserRole.SUPER_ADMIN ||
            owner() == msg.sender, 
            "Not authorized to verify: must be an authorized verifier, organization, admin, or super admin"
        );
        _;
    }

    // Modifier for organization-only functions
    modifier onlyOrganization() {
        require(
            userRoles[msg.sender] == UserRole.ORGANIZATION || 
            userRoles[msg.sender] == UserRole.ADMIN ||
            userRoles[msg.sender] == UserRole.SUPER_ADMIN || 
            owner() == msg.sender,
            "Only organizations, admins, or super admins can perform this action"
        );
        _;
    }
    
    // Modifier for admin-only functions
    modifier onlyAdmin() {
        require(
            userRoles[msg.sender] == UserRole.ADMIN ||
            userRoles[msg.sender] == UserRole.SUPER_ADMIN ||
            owner() == msg.sender,
            "Only admins or super admins can perform this action"
        );
        _;
    }
    
    // Modifier for super admin-only functions
    modifier onlySuperAdmin() {
        require(
            userRoles[msg.sender] == UserRole.SUPER_ADMIN ||
            owner() == msg.sender,
            "Only super admins can perform this action"
        );
        _;
    }

    // Add an authorized issuer
    function addIssuer(address issuer) public onlyOwner {
        authorizedIssuers[issuer] = true;
        emit IssuerAuthorized(issuer, msg.sender);
    }

    // Add an authorized verifier
    function addVerifier(address verifier) public onlyOwner {
        authorizedVerifiers[verifier] = true;
        emit VerifierAuthorized(verifier, msg.sender);
    }
    
    // Set user role
    function setUserRole(address user, UserRole role) public onlyAdmin {
        userRoles[user] = role;
        
        // If setting to Organization role, automatically grant issuer and verifier privileges
        if (role == UserRole.ORGANIZATION) {
            authorizedIssuers[user] = true;
            authorizedVerifiers[user] = true;
            emit IssuerAuthorized(user, msg.sender);
            emit VerifierAuthorized(user, msg.sender);
        }
        // If setting to Admin role, automatically grant issuer and verifier privileges
        else if (role == UserRole.ADMIN) {
            authorizedIssuers[user] = true;
            authorizedVerifiers[user] = true;
            emit IssuerAuthorized(user, msg.sender);
            emit VerifierAuthorized(user, msg.sender);
        }
        // If setting to SuperAdmin role, automatically grant all privileges
        else if (role == UserRole.SUPER_ADMIN) {
            authorizedIssuers[user] = true;
            authorizedVerifiers[user] = true;
            emit IssuerAuthorized(user, msg.sender);
            emit VerifierAuthorized(user, msg.sender);
        }
        
        emit UserRoleAssigned(user, role);
    }
    
    // Set user role with organization name in one transaction
    function setOrganizationRole(address user, string memory orgName) public onlyAdmin {
        // Set role to Organization
        userRoles[user] = UserRole.ORGANIZATION;
        
        // Set organization name
        organizationNames[user] = orgName;
        
        // Grant issuer and verifier privileges
        authorizedIssuers[user] = true;
        authorizedVerifiers[user] = true;
        
        emit IssuerAuthorized(user, msg.sender);
        emit VerifierAuthorized(user, msg.sender);
        emit UserRoleAssigned(user, UserRole.ORGANIZATION);
    }
    
    // Set admin role
    function setAdminRole(address user) public onlySuperAdmin {
        // Set role to Admin
        userRoles[user] = UserRole.ADMIN;
        
        // Grant issuer and verifier privileges
        authorizedIssuers[user] = true;
        authorizedVerifiers[user] = true;
        
        emit IssuerAuthorized(user, msg.sender);
        emit VerifierAuthorized(user, msg.sender);
        emit UserRoleAssigned(user, UserRole.ADMIN);
    }
    
    // Set super admin role - only contract owner can do this
    function setSuperAdminRole(address user) public onlyOwner {
        // Set role to SuperAdmin
        userRoles[user] = UserRole.SUPER_ADMIN;
        
        // Grant issuer and verifier privileges
        authorizedIssuers[user] = true;
        authorizedVerifiers[user] = true;
        
        emit IssuerAuthorized(user, msg.sender);
        emit VerifierAuthorized(user, msg.sender);
        emit UserRoleAssigned(user, UserRole.SUPER_ADMIN);
    }
    
    // Get user role
    function getUserRole(address user) public view returns (UserRole) {
        return userRoles[user];
    }
    
    // Check if user is an organization
    function isOrganization(address user) public view returns (bool) {
        return userRoles[user] == UserRole.ORGANIZATION;
    }
    
    // Check if user is an admin
    function isAdmin(address user) public view returns (bool) {
        return userRoles[user] == UserRole.ADMIN;
    }
    
    // Check if user is a super admin
    function isSuperAdmin(address user) public view returns (bool) {
        return userRoles[user] == UserRole.SUPER_ADMIN;
    }
    
    // Check if user has admin privileges (either Admin or SuperAdmin)
    function hasAdminPrivileges(address user) public view returns (bool) {
        return userRoles[user] == UserRole.ADMIN || 
               userRoles[user] == UserRole.SUPER_ADMIN ||
               user == owner();
    }

    // Enhanced mint function with detailed metadata
    function mintCredential(
        address to, 
        string memory uri,
        string memory title,
        string memory issuer,
        string memory recipientName,
        uint256 issueDate,
        uint256 expiryDate,
        string memory credentialType,
        string memory evidenceHash
    ) public onlyAuthorizedIssuer returns (uint256) {
    uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        
        // Store detailed metadata on-chain
        credentialDetails[tokenId] = CredentialMetadata({
            title: title,
            issuer: issuer,
            recipientName: recipientName,
            issueDate: issueDate > 0 ? issueDate : block.timestamp,
            expiryDate: expiryDate,
            credentialType: credentialType,
            isVerified: false,
            isRevoked: false,
            evidenceHash: evidenceHash
        });
        
        approverOf[tokenId] = msg.sender;
        
        emit NftMinted(tokenId, to, msg.sender, title, credentialDetails[tokenId].issueDate);
        
        return tokenId;
    }
    
    // Set organization name
    function setOrganizationName(address organization, string memory name) public onlyOwner {
    require(userRoles[organization] == UserRole.ORGANIZATION, "Address must have Organization role");
        organizationNames[organization] = name;
    }
    
    // Get organization name
    function getOrganizationName(address organization) public view returns (string memory) {
        return organizationNames[organization];
    }
    
    // Function for organizations, admins and super admins to mint credentials
    function organizationMintCredential(
        address to, 
        string memory uri,
        string memory title,
        string memory recipientName,
        uint256 issueDate,
        uint256 expiryDate,
        string memory credentialType,
        string memory evidenceHash
    ) public onlyOrganization returns (uint256) {
        // Get issuer name based on role
        string memory issuerName;
        UserRole role = userRoles[msg.sender];
        
        if (role == UserRole.ORGANIZATION) {
            // Get organization name or use a default if not set
            issuerName = bytes(organizationNames[msg.sender]).length > 0 
                ? organizationNames[msg.sender] 
                : "Organization";
        } else if (role == UserRole.ADMIN) {
            issuerName = "Admin";
        } else if (role == UserRole.SUPER_ADMIN) {
            issuerName = "SuperAdmin";
        } else {
            issuerName = "Authorized Issuer";
        }
        
        // Record that this credential was minted by an authorized entity
        uint256 tokenId = mintCredential(
            to, 
            uri,
            title,
            issuerName,
            recipientName,
            issueDate,
            expiryDate,
            credentialType,
            evidenceHash
        );
        
        // Automatically verify credentials
        credentialDetails[tokenId].isVerified = true;
        verifierOf[tokenId] = msg.sender;
        
        emit CredentialVerified(tokenId, msg.sender);
        emit OrganizationCredentialIssued(tokenId, msg.sender, to, credentialType, role);
        
        return tokenId;
    }

    // Simplified mint function for backward compatibility
    function safeMint(address to, string memory uri) public onlyAuthorizedIssuer returns (uint256) {
    uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        
        // Initialize with minimal metadata
        credentialDetails[tokenId] = CredentialMetadata({
            title: "",
            issuer: "",
            recipientName: "",
            issueDate: block.timestamp,
            expiryDate: 0,
            credentialType: "Badge",
            isVerified: false,
            isRevoked: false,
            evidenceHash: ""
        });
        
        approverOf[tokenId] = msg.sender;
        
        emit NftMinted(tokenId, to, msg.sender, "", block.timestamp);
        
        return tokenId;
    }

    // Verify a credential
    function verifyCredential(uint256 tokenId) public onlyAuthorizedVerifier {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        require(!credentialDetails[tokenId].isRevoked, "Credential is revoked");
        
        credentialDetails[tokenId].isVerified = true;
        verifierOf[tokenId] = msg.sender;
        
        emit CredentialVerified(tokenId, msg.sender);
    }

    // Revoke a credential
    function revokeCredential(uint256 tokenId, string memory reason) public {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        require(
            owner() == msg.sender || 
            approverOf[tokenId] == msg.sender, 
            "Not authorized to revoke"
        );
        
        credentialDetails[tokenId].isRevoked = true;
        
        emit CredentialRevoked(tokenId, msg.sender, reason);
    }

    // Custom implementation to track tokens by owner
    function _addTokenToOwnerEnumeration(address to, uint256 tokenId) private {
        _ownerTokens[to].push(tokenId);
        _ownedTokensIndex[tokenId] = _ownerTokens[to].length - 1;
        _allTokens.push(tokenId);
    }
    
    // Custom implementation to remove tokens from owner
    function _removeTokenFromOwnerEnumeration(address from, uint256 tokenId) private {
        uint256 lastTokenIndex = _ownerTokens[from].length - 1;
        uint256 tokenIndex = _ownedTokensIndex[tokenId];
        
        if (tokenIndex != lastTokenIndex) {
            uint256 lastTokenId = _ownerTokens[from][lastTokenIndex];
            _ownerTokens[from][tokenIndex] = lastTokenId;
            _ownedTokensIndex[lastTokenId] = tokenIndex;
        }
        
        _ownerTokens[from].pop();
        delete _ownedTokensIndex[tokenId];
    }
    
    // Override _beforeTokenTransfer to handle our custom enumeration
    function _afterTokenTransfer(address from, address to, uint256 tokenId, uint256 /* batchSize */) 
        internal 
    {
        // batchSize is unused, comment out to silence warning
        // uint256 batchSize;
        // batchSize is unused, comment out to silence warning
        // uint256 batchSize
        
        // If minting
        if (from == address(0)) {
            _addTokenToOwnerEnumeration(to, tokenId);
        } 
        // If burning
        else if (to == address(0)) {
            _removeTokenFromOwnerEnumeration(from, tokenId);
        }
        // If transferring
        else {
            _removeTokenFromOwnerEnumeration(from, tokenId);
            _addTokenToOwnerEnumeration(to, tokenId);
        }
    }

    // Get all tokenIds owned by an address
    function getCredentialsByOwner(address owner) public view returns (uint256[] memory) {
        return _ownerTokens[owner];
    }

    // Return all credential details and URIs for a single user (owner address)
    function getAllCredentialsForUser(address user) public view returns (
        uint256[] memory tokenIds,
        CredentialMetadata[] memory credentials,
        string[] memory uris
    ) {
        uint256[] memory ownedTokens = getCredentialsByOwner(user);
        uint256 count = ownedTokens.length;
        CredentialMetadata[] memory creds = new CredentialMetadata[](count);
        string[] memory uriList = new string[](count);
        for (uint256 i = 0; i < count; i++) {
            uint256 tokenId = ownedTokens[i];
            creds[i] = credentialDetails[tokenId];
            uriList[i] = tokenURI(tokenId);
        }
        return (ownedTokens, creds, uriList);
    }

    // Allow only organization, admin, super admin, or owner to update token metadata URI
    function setTokenURI(uint256 tokenId, string memory uri) public {
        require(
            userRoles[msg.sender] == UserRole.ORGANIZATION ||
            userRoles[msg.sender] == UserRole.ADMIN ||
            userRoles[msg.sender] == UserRole.SUPER_ADMIN ||
            owner() == msg.sender,
            "Only organization, admin, super admin, or owner can set token URI"
        );
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        _setTokenURI(tokenId, uri);
    }

    // Check if a credential is valid (not expired and not revoked)
    function isCredentialValid(uint256 tokenId) public view returns (bool) {
        if (!_exists(tokenId)) {
            return false; // Token doesn't exist
        }
        
        // Check if revoked
        if (credentialDetails[tokenId].isRevoked) {
            return false;
        }
        
        // Check if expired
        if (credentialDetails[tokenId].expiryDate > 0 && 
            block.timestamp > credentialDetails[tokenId].expiryDate) {
            return false;
        }
        
        return true;
    }


        function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
            return super.tokenURI(tokenId);
        }

        function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
            return super.supportsInterface(interfaceId);
        }
}
