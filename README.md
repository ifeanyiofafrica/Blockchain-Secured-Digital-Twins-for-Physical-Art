# 🎨 Blockchain-Secured Digital Twins for Physical Art

Welcome to a revolutionary Web3 project that tackles the pervasive issues of art forgery, provenance tracking, and ownership disputes in the global art market! By creating blockchain-secured digital twins of physical artworks (like paintings, sculptures, or artifacts), this project ensures immutable authenticity, transparent history, and seamless digital representation. Built on the Stacks blockchain using Clarity smart contracts, it empowers artists, collectors, and galleries to protect and monetize physical art in a decentralized way.

The real-world problem: The art industry loses billions annually to fakes and unclear ownership chains. Traditional certificates can be forged, and provenance records are often lost or manipulated. This project solves it by linking physical art to verifiable digital twins on the blockchain, enabling instant verification, fractional ownership, and secure transfers without intermediaries.

This project involves 8 smart contracts in Clarity to handle registration, ownership, verification, and more—keeping everything modular, secure, and scalable.

## ✨ Features

🔐 Create digital twins: Register physical art with unique identifiers (e.g., RFID hashes or photo metadata) to mint a corresponding NFT.  
📜 Immutable provenance: Automatically log every ownership transfer, loan, or exhibition event on-chain.  
✅ Authenticity verification: Use oracles to confirm the physical-digital link and prevent duplicates.  
💰 Fractional ownership: Split art into shares for collective investment without dividing the physical piece.  
🛒 Marketplace integration: Buy, sell, or auction digital twins, with royalties auto-distributed to artists.  
🏦 Collateralized loans: Use digital twins as collateral for DeFi-style loans while retaining physical possession.  
🔍 Query and audit: Instantly retrieve full history, ownership details, and verification status.  
🚫 Anti-fraud measures: Blacklist stolen art and enforce unique registrations to combat forgeries.

## 🛠 How It Works

The system uses 8 Clarity smart contracts for a robust architecture:

1. **ArtRegistryContract**: Handles initial registration of physical art, storing details like description, artist info, and a unique hash (e.g., from a secure scan). It mints the digital twin NFT and ensures no duplicates.
2. **OwnershipNFTContract**: An SIP-009 compliant NFT contract for the digital twin, managing minting, burning, and basic transfers.
3. **ProvenanceTrackerContract**: Logs all events (transfers, loans, exhibitions) in an immutable chain, queryable by art ID.
4. **VerificationOracleContract**: Integrates with off-chain oracles (e.g., via Stacks' Clarity extensions) to verify physical art matches the digital twin, using hashes or third-party attestations.
5. **FractionalSharesContract**: Allows splitting the digital twin into fungible tokens (SIP-010) for shared ownership, with voting on decisions like sales.
6. **MarketplaceContract**: Facilitates listings, bids, and sales of digital twins or fractions, with built-in escrow for secure transactions.
7. **RoyaltyDistributorContract**: Automatically enforces and distributes artist royalties (e.g., 10% on resales) using on-chain logic.
8. **LoanCollateralContract**: Enables locking digital twins as collateral for loans, integrating with Stacks' DeFi primitives for borrowing against art value.

**For Artists/Creators**  
- Scan or hash your physical artwork (e.g., using a secure app to generate a unique identifier).  
- Call the ArtRegistryContract's `register-art` function with the hash, title, description, and artist details.  
- Boom! A digital twin NFT is minted, and provenance starts tracking. Set royalties via RoyaltyDistributorContract.

**For Collectors/Owners**  
- Transfer ownership by calling `transfer-nft` in OwnershipNFTContract—provenance auto-updates.  
- Fractionalize via FractionalSharesContract to invite co-owners.  
- List on the MarketplaceContract for sales or auctions, or use LoanCollateralContract to borrow against it.

**For Buyers/Investors**  
- Browse listings in MarketplaceContract and bid securely.  
- Invest in fractions without needing the physical piece—earn from resales or exhibitions.  
- Use ProvenanceTrackerContract to audit history before purchase.

**For Verifiers (e.g., Galleries or Insurers)**  
- Call `verify-authenticity` in VerificationOracleContract with the art's hash to confirm legitimacy.  
- Query `get-provenance-history` for a full, tamper-proof timeline.  

This setup ensures physical art remains in the real world while its digital twin unlocks Web3 benefits like liquidity and global access. Deploy on Stacks testnet to start experimenting—Clarity's safety features make it perfect for high-value assets!