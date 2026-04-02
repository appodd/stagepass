/**
 * StagePass — Contract Configuration & ABI
 *
 * SETUP: Deploy these contracts on thirdweb.com dashboard
 * then paste the contract addresses below.
 *
 * 1. Go to https://thirdweb.com/dashboard
 * 2. Deploy → "Token" (ERC-20)  → copy address → paste into TOKEN_ADDRESS
 * 3. Deploy → "NFT Collection" (ERC-721A) → copy address → paste into NFT_ADDRESS
 * 4. Make sure to deploy on Sepolia testnet (chainId 11155111)
 */

// ============================================================
//  CONTRACT ADDRESSES — UPDATE AFTER DEPLOYING ON THIRDWEB
// ============================================================
const CONFIG = {
  CHAIN_ID:      11155111,          // Sepolia testnet
  CHAIN_NAME:    'Sepolia Testnet',
  CHAIN_RPC:     'https://rpc.sepolia.org',
  CHAIN_EXPLORER:'https://sepolia.etherscan.io',

  // Paste your deployed contract addresses here:
  TOKEN_ADDRESS: '0x0000000000000000000000000000000000000000',  // STK token
  NFT_ADDRESS:   '0x0000000000000000000000000000000000000000',  // NFT tickets

  TOKEN_SYMBOL:  'STK',
  TOKEN_NAME:    'StageToken',
  TOKEN_DECIMALS: 18,
};

// ============================================================
//  Standard ERC-20 ABI (minimal — balanceOf, transfer, symbol)
// ============================================================
const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address to, uint amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint amount) returns (bool)',
  'event Transfer(address indexed from, address indexed to, uint amount)',
];

// ============================================================
//  Standard ERC-721 ABI (minimal — balanceOf, tokenURI, ownerOf)
// ============================================================
const ERC721_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function balanceOf(address owner) view returns (uint256)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function totalSupply() view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)',
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)',
];

// ============================================================
//  Contract helpers
// ============================================================

/**
 * Get the ERC-20 token contract instance (read-only or with signer)
 */
function getTokenContract(signerOrProvider) {
  if (!window.ethers) throw new Error('ethers.js not loaded');
  if (CONFIG.TOKEN_ADDRESS === '0x0000000000000000000000000000000000000000') {
    throw new Error('TOKEN_ADDRESS not set. Deploy on thirdweb.com first.');
  }
  return new ethers.Contract(CONFIG.TOKEN_ADDRESS, ERC20_ABI, signerOrProvider);
}

/**
 * Get the NFT ticket contract instance
 */
function getNFTContract(signerOrProvider) {
  if (!window.ethers) throw new Error('ethers.js not loaded');
  if (CONFIG.NFT_ADDRESS === '0x0000000000000000000000000000000000000000') {
    throw new Error('NFT_ADDRESS not set. Deploy on thirdweb.com first.');
  }
  return new ethers.Contract(CONFIG.NFT_ADDRESS, ERC721_ABI, signerOrProvider);
}

/**
 * Fetch STK token balance for an address
 * Returns formatted balance string (e.g. "1,234.56")
 */
async function getTokenBalance(address, provider) {
  try {
    const contract = getTokenContract(provider);
    const raw = await contract.balanceOf(address);
    const formatted = ethers.utils.formatUnits(raw, CONFIG.TOKEN_DECIMALS);
    return parseFloat(formatted).toLocaleString('en-US', { maximumFractionDigits: 2 });
  } catch (e) {
    console.warn('getTokenBalance error:', e.message);
    return '—';
  }
}

/**
 * Fetch number of NFT tickets owned by address
 */
async function getNFTBalance(address, provider) {
  try {
    const contract = getNFTContract(provider);
    const bal = await contract.balanceOf(address);
    return bal.toNumber();
  } catch (e) {
    console.warn('getNFTBalance error:', e.message);
    return 0;
  }
}

/**
 * Demo: simulate buying a ticket (sends ETH to a mock address)
 * In a real app this would call contract.mint() with payment
 */
async function simulateBuyTicket(signer, eventId, priceEth) {
  if (!signer) throw new Error('Wallet not connected');

  // Simulate a transaction: send a tiny amount to self
  const signerAddress = await signer.getAddress();
  const tx = await signer.sendTransaction({
    to: signerAddress,
    value: ethers.utils.parseEther('0'),  // 0 ETH (demo)
    data: ethers.utils.hexlify(
      ethers.utils.toUtf8Bytes(`StagePass:buy:event${eventId}`)
    ),
    gasLimit: 21100,
  });
  return tx;
}
