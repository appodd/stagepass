/**
 * StagePass — Wallet Connection Module
 * Handles MetaMask connection, network switching, and state
 */

const WalletState = {
  address: null,
  provider: null,
  signer: null,
  chainId: null,
  isConnected: false,
};

/** Shorten an address like 0x1234...abcd */
function shortAddr(addr) {
  return addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : '';
}

/** Check if MetaMask is installed */
function hasMetaMask() {
  return typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask;
}

/**
 * Connect MetaMask wallet.
 * Returns { address, provider, signer, chainId } or throws.
 */
async function connectWallet() {
  if (!hasMetaMask()) {
    throw new Error('MetaMask not found. Please install the MetaMask browser extension.');
  }

  // Request accounts
  const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
  if (!accounts || accounts.length === 0) throw new Error('No accounts returned.');

  const provider = new ethers.providers.Web3Provider(window.ethereum);
  const signer   = provider.getSigner();
  const network  = await provider.getNetwork();
  const address  = accounts[0];

  WalletState.address     = address;
  WalletState.provider    = provider;
  WalletState.signer      = signer;
  WalletState.chainId     = network.chainId;
  WalletState.isConnected = true;

  return { address, provider, signer, chainId: network.chainId };
}

/**
 * Prompt the user to switch to Sepolia testnet (chainId 11155111).
 */
async function switchToSepolia() {
  if (!window.ethereum) return;
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: '0xaa36a7' }],  // 11155111 in hex
    });
  } catch (err) {
    if (err.code === 4902) {
      // Chain not added yet — add it
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: '0xaa36a7',
          chainName: 'Sepolia Testnet',
          nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
          rpcUrls: ['https://rpc.sepolia.org'],
          blockExplorerUrls: ['https://sepolia.etherscan.io'],
        }],
      });
    } else {
      throw err;
    }
  }
}

/**
 * Add STK token to MetaMask's asset list.
 */
async function addTokenToMetaMask() {
  if (!window.ethereum) return;
  if (CONFIG.TOKEN_ADDRESS === '0x0000000000000000000000000000000000000000') {
    throw new Error('Token not deployed yet. Update TOKEN_ADDRESS in contract.js first.');
  }
  await window.ethereum.request({
    method: 'wallet_watchAsset',
    params: {
      type: 'ERC20',
      options: {
        address:  CONFIG.TOKEN_ADDRESS,
        symbol:   CONFIG.TOKEN_SYMBOL,
        decimals: CONFIG.TOKEN_DECIMALS,
        image:    '',  // Add token logo URL here if desired
      },
    },
  });
}

/**
 * Listen for account / chain changes and reload the page.
 */
function setupWalletListeners(onAccountChange, onChainChange) {
  if (!window.ethereum) return;
  window.ethereum.on('accountsChanged', (accounts) => {
    WalletState.address = accounts[0] || null;
    WalletState.isConnected = !!accounts[0];
    if (onAccountChange) onAccountChange(accounts[0]);
  });
  window.ethereum.on('chainChanged', (chainId) => {
    WalletState.chainId = parseInt(chainId, 16);
    if (onChainChange) onChainChange(WalletState.chainId);
    // Best practice: reload on chain change
    window.location.reload();
  });
}

/**
 * Check if already connected (without prompting).
 * Returns address or null.
 */
async function checkExistingConnection() {
  if (!hasMetaMask()) return null;
  try {
    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
    if (accounts && accounts.length > 0) {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer   = provider.getSigner();
      const network  = await provider.getNetwork();
      WalletState.address     = accounts[0];
      WalletState.provider    = provider;
      WalletState.signer      = signer;
      WalletState.chainId     = network.chainId;
      WalletState.isConnected = true;
      return accounts[0];
    }
  } catch (e) { /* ignore */ }
  return null;
}
