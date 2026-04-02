/**
 * StagePass — Main Application Logic
 */

// ============================================================
//  Mock Event Data
// ============================================================
const EVENTS = [
  {
    id: 1,
    title: 'Neon Horizon Music Festival',
    artist: 'Various Artists',
    date: 'May 10, 2025',
    time: '18:00 UTC',
    venue: 'Crypto Arena, Hong Kong',
    category: 'Music Festival',
    emoji: '🎪',
    gradient: 'linear-gradient(135deg,#1a0533 0%,#3d0f6b 50%,#7c1fa0 100%)',
    badge: 'live',
    badgeText: '● LIVE SALE',
    priceEth: '0.025',
    priceStk: '250',
    totalTickets: 5000,
    soldTickets: 3847,
    featured: true,
    description: 'The biggest decentralized music festival of 2025. All tickets are NFTs — truly own your experience, trade freely on secondary markets, and unlock exclusive fan perks with StageToken.',
  },
  {
    id: 2,
    title: 'Blockchain Beat Party',
    artist: 'DJ Web3 & The Validators',
    date: 'May 24, 2025',
    time: '20:00 UTC',
    venue: 'MetaClub, Singapore',
    category: 'Electronic',
    emoji: '🎧',
    gradient: 'linear-gradient(135deg,#0c1a3d 0%,#1a3a6b 50%,#2d68c4 100%)',
    badge: 'hot',
    badgeText: '🔥 TRENDING',
    priceEth: '0.015',
    priceStk: '150',
    totalTickets: 1000,
    soldTickets: 892,
    featured: false,
  },
  {
    id: 3,
    title: 'CryptoRock Unplugged',
    artist: 'The Satoshi Band',
    date: 'Jun 07, 2025',
    time: '19:30 UTC',
    venue: 'Token Theatre, Tokyo',
    category: 'Rock',
    emoji: '🎸',
    gradient: 'linear-gradient(135deg,#1a0d00 0%,#4a2500 50%,#b05a00 100%)',
    badge: 'new',
    badgeText: '✨ NEW',
    priceEth: '0.012',
    priceStk: '120',
    totalTickets: 2000,
    soldTickets: 345,
    featured: false,
  },
  {
    id: 4,
    title: 'Web3 Comedy Night',
    artist: 'Anon & Friends',
    date: 'Jun 15, 2025',
    time: '21:00 UTC',
    venue: 'Decentra Lounge, Seoul',
    category: 'Comedy',
    emoji: '😂',
    gradient: 'linear-gradient(135deg,#001a0d 0%,#004d2b 50%,#007a45 100%)',
    badge: 'new',
    badgeText: '✨ NEW',
    priceEth: '0.008',
    priceStk: '80',
    totalTickets: 500,
    soldTickets: 120,
    featured: false,
  },
  {
    id: 5,
    title: 'DAO Symphony Orchestra',
    artist: 'Ethereum Philharmonic',
    date: 'Jul 04, 2025',
    time: '19:00 UTC',
    venue: 'On-Chain Hall, London',
    category: 'Classical',
    emoji: '🎻',
    gradient: 'linear-gradient(135deg,#1a1a0d 0%,#4a4a00 50%,#9a9a00 100%)',
    badge: 'hot',
    badgeText: '🔥 TRENDING',
    priceEth: '0.02',
    priceStk: '200',
    totalTickets: 800,
    soldTickets: 611,
    featured: false,
  },
];

// ============================================================
//  Toast Notification System
// ============================================================
function showToast(type, title, msg, duration = 4500) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', loading: '⏳' };
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      ${msg ? `<div class="toast-msg">${msg}</div>` : ''}
    </div>
  `;
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 320);
    }, duration);
  }
  return toast;
}

function removeToast(toast) {
  if (!toast) return;
  toast.classList.add('removing');
  setTimeout(() => toast.remove(), 320);
}

// ============================================================
//  Wallet UI
// ============================================================
async function onConnectWallet() {
  const btn = document.getElementById('wallet-btn');
  if (WalletState.isConnected) return;

  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span> Connecting...`;

  try {
    const { address, chainId } = await connectWallet();

    // Suggest switching to Sepolia if not already there
    if (chainId !== CONFIG.CHAIN_ID) {
      showToast('info', 'Wrong Network', `Please switch to ${CONFIG.CHAIN_NAME}.`);
      try { await switchToSepolia(); } catch(e) { /* user declined */ }
    }

    updateWalletUI(address);
    showToast('success', 'Wallet Connected', shortAddr(address));
    setupWalletListeners(
      (newAddr) => { if (newAddr) updateWalletUI(newAddr); else disconnectWalletUI(); },
      () => {}
    );

    // Load balances
    await refreshBalances();
    renderMyTickets();

  } catch (err) {
    showToast('error', 'Connection Failed', err.message);
  } finally {
    btn.disabled = false;
  }
}

function updateWalletUI(address) {
  const btn = document.getElementById('wallet-btn');
  btn.className = 'btn btn-outline btn-sm connected';
  btn.innerHTML = `<span class="wallet-dot"></span> ${shortAddr(address)}`;

  // Show my-tickets section
  document.getElementById('my-tickets').classList.remove('hidden');
  document.getElementById('my-tickets-nav').classList.remove('hidden');
}

function disconnectWalletUI() {
  const btn = document.getElementById('wallet-btn');
  btn.className = 'btn btn-outline btn-sm';
  btn.innerHTML = `🔗 Connect Wallet`;
  document.getElementById('my-tickets').classList.add('hidden');
  document.getElementById('token-balance').textContent = '—';
}

async function refreshBalances() {
  if (!WalletState.isConnected || !WalletState.address) return;

  const balEl = document.getElementById('token-balance');
  const balUsdEl = document.getElementById('token-balance-usd');
  balEl.textContent = 'Loading...';

  try {
    const bal = await getTokenBalance(WalletState.address, WalletState.provider);
    balEl.textContent = bal + ' STK';
    // Mock USD price: 1 STK = $0.12
    const numBal = parseFloat(bal.replace(/,/g,'')) || 0;
    balUsdEl.textContent = '≈ $' + (numBal * 0.12).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' USD';
  } catch(e) {
    // Token not deployed yet — show demo balance
    balEl.textContent = '1,250.00 STK';
    balUsdEl.textContent = '≈ $150.00 USD (demo)';
  }
}

// ============================================================
//  Events Rendering
// ============================================================
function renderEvents() {
  const grid = document.getElementById('events-grid');
  grid.innerHTML = '';

  // Featured event first
  const featured = EVENTS.find(e => e.featured);
  if (featured) {
    grid.appendChild(buildEventCard(featured, true));
  }
  // Rest
  EVENTS.filter(e => !e.featured).forEach(ev => {
    grid.appendChild(buildEventCard(ev, false));
  });
}

function buildEventCard(ev, featured) {
  const pct = Math.round((ev.soldTickets / ev.totalTickets) * 100);
  const remaining = ev.totalTickets - ev.soldTickets;

  const card = document.createElement('div');
  card.className = `event-card${featured ? ' featured' : ''}`;

  card.innerHTML = `
    <div class="event-img">
      <div class="bg-gradient" style="background:${ev.gradient}">${ev.emoji}</div>
      <div class="overlay"></div>
      <span class="event-badge badge-${ev.badge}">${ev.badgeText}</span>
      <span class="event-nft-tag">NFT Ticket</span>
    </div>
    <div class="event-body">
      ${featured ? `<p class="section-tag">Featured Event</p>` : ''}
      <h3 class="event-title">${ev.title}</h3>
      <div class="event-meta">
        <div class="event-meta-row"><span class="icon">🎤</span> ${ev.artist}</div>
        <div class="event-meta-row"><span class="icon">📅</span> ${ev.date} · ${ev.time}</div>
        <div class="event-meta-row"><span class="icon">📍</span> ${ev.venue}</div>
        <div class="event-meta-row"><span class="icon">🏷️</span> ${ev.category}</div>
      </div>
      ${featured ? `<p style="color:var(--text2);font-size:0.88rem;margin-bottom:20px;line-height:1.6">${ev.description}</p>` : ''}

      <!-- Progress bar -->
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text2);margin-bottom:6px">
          <span>${pct}% sold</span>
          <span>${remaining.toLocaleString()} left</span>
        </div>
        <div style="height:4px;background:rgba(255,255,255,0.08);border-radius:2px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--purple),var(--pink));border-radius:2px;transition:width 0.5s"></div>
        </div>
      </div>

      <div class="event-footer">
        <div>
          <div class="event-price-label">Ticket Price</div>
          <div class="event-price-val gradient-text">${ev.priceEth} ETH</div>
          <div style="font-size:0.75rem;color:var(--text2)">or ${ev.priceStk} STK</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="openBuyModal(${ev.id})">
          🎫 Buy Ticket
        </button>
      </div>
    </div>
  `;

  return card;
}

// ============================================================
//  Buy Ticket Modal
// ============================================================
let selectedEvent = null;
let buyStep = 0;

function openBuyModal(eventId) {
  selectedEvent = EVENTS.find(e => e.id === eventId);
  if (!selectedEvent) return;
  buyStep = 0;

  const overlay = document.getElementById('buy-modal');
  const content = document.getElementById('modal-content');

  content.innerHTML = `
    <div class="modal-header">
      <div>
        <h3 style="font-size:1.3rem;margin-bottom:4px">Get Your NFT Ticket</h3>
        <p style="font-size:0.85rem;color:var(--text2)">Ticket is minted as an NFT on Sepolia</p>
      </div>
      <button class="modal-close" onclick="closeBuyModal()">✕</button>
    </div>

    <div class="modal-event-img" style="background:${selectedEvent.gradient}">
      ${selectedEvent.emoji}
    </div>

    <div class="ticket-info-rows">
      <div class="ticket-info-row">
        <span class="tir-label">Event</span>
        <span class="tir-val">${selectedEvent.title}</span>
      </div>
      <div class="ticket-info-row">
        <span class="tir-label">Date</span>
        <span class="tir-val">${selectedEvent.date}</span>
      </div>
      <div class="ticket-info-row">
        <span class="tir-label">Venue</span>
        <span class="tir-val">${selectedEvent.venue}</span>
      </div>
      <div class="ticket-info-row">
        <span class="tir-label">Price</span>
        <span class="tir-val gradient-text">${selectedEvent.priceEth} ETH</span>
      </div>
      <div class="ticket-info-row">
        <span class="tir-label">Network</span>
        <span class="tir-val" style="color:var(--green)">Sepolia Testnet</span>
      </div>
      <div class="ticket-info-row">
        <span class="tir-label">Token Type</span>
        <span class="tir-val">ERC-721 NFT</span>
      </div>
    </div>

    <div id="tx-steps" class="tx-steps hidden">
      <div class="tx-step" id="step-1">
        <div class="ts-dot">1</div>
        <span class="ts-label">Confirm in MetaMask wallet</span>
      </div>
      <div class="tx-step" id="step-2">
        <div class="ts-dot">2</div>
        <span class="ts-label">Broadcasting transaction to Sepolia</span>
      </div>
      <div class="tx-step" id="step-3">
        <div class="ts-dot">3</div>
        <span class="ts-label">NFT Ticket minted to your wallet</span>
      </div>
    </div>

    <div id="modal-actions">
      ${WalletState.isConnected
        ? `<button class="btn btn-primary" style="width:100%;justify-content:center" onclick="executeBuy()">
             🎫 Confirm Purchase · ${selectedEvent.priceEth} ETH
           </button>`
        : `<button class="btn btn-primary" style="width:100%;justify-content:center" onclick="onConnectWallet();closeBuyModal()">
             🔗 Connect Wallet to Buy
           </button>`
      }
      <p style="font-size:0.75rem;color:var(--text2);text-align:center;margin-top:10px">
        NFT ownership = proof of ticket. No refunds after mint.
      </p>
    </div>
  `;

  overlay.classList.add('open');
}

function closeBuyModal() {
  document.getElementById('buy-modal').classList.remove('open');
  selectedEvent = null;
}

async function executeBuy() {
  if (!WalletState.isConnected) {
    showToast('error', 'Wallet Required', 'Connect your wallet first.');
    return;
  }

  const actionsDiv = document.getElementById('modal-actions');
  const stepsDiv   = document.getElementById('tx-steps');
  stepsDiv.classList.remove('hidden');

  // Step 1
  setTxStep(1, 'active');
  actionsDiv.innerHTML = `<button class="btn btn-ghost" style="width:100%;justify-content:center" disabled><span class="spinner"></span> Waiting for wallet...</button>`;

  const loadingToast = showToast('loading', 'Waiting for MetaMask...', 'Please confirm in your wallet.', 0);

  try {
    const tx = await simulateBuyTicket(WalletState.signer, selectedEvent.id, selectedEvent.priceEth);

    // Step 2
    setTxStep(1, 'done');
    setTxStep(2, 'active');
    removeToast(loadingToast);
    actionsDiv.innerHTML = `<button class="btn btn-ghost" style="width:100%;justify-content:center" disabled><span class="spinner"></span> Broadcasting...</button>`;

    await tx.wait();

    // Step 3
    setTxStep(2, 'done');
    setTxStep(3, 'active');

    // Simulate NFT mint delay
    await new Promise(r => setTimeout(r, 1200));
    setTxStep(3, 'done');

    actionsDiv.innerHTML = `
      <div style="text-align:center;padding:16px 0">
        <div style="font-size:40px;margin-bottom:12px">🎉</div>
        <h3 style="margin-bottom:8px">Ticket Minted Successfully!</h3>
        <p style="font-size:0.85rem;color:var(--text2);margin-bottom:16px">
          Your NFT ticket is now in your wallet.
        </p>
        <a href="https://sepolia.etherscan.io/tx/${tx.hash}" target="_blank" class="btn btn-outline btn-sm" style="margin-bottom:10px">
          View on Etherscan ↗
        </a>
        <button class="btn btn-primary btn-sm" onclick="closeBuyModal()" style="margin-left:8px">Done</button>
      </div>
    `;

    showToast('success', 'NFT Ticket Minted!', `TX: ${tx.hash.slice(0, 14)}...`);
    renderMyTickets();

  } catch(err) {
    removeToast(loadingToast);
    setTxStep(1, '');
    setTxStep(2, '');
    setTxStep(3, '');
    stepsDiv.classList.add('hidden');

    let msg = err.message;
    if (err.code === 4001) msg = 'Transaction rejected by user.';
    else if (err.code === -32002) msg = 'MetaMask request pending. Check your wallet.';

    actionsDiv.innerHTML = `
      <div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:10px;padding:14px;margin-bottom:14px;font-size:0.85rem;color:#f87171">
        ⚠️ ${msg}
      </div>
      <button class="btn btn-primary" style="width:100%;justify-content:center" onclick="executeBuy()">Try Again</button>
    `;
    showToast('error', 'Purchase Failed', msg);
  }
}

function setTxStep(num, state) {
  const el = document.getElementById(`step-${num}`);
  if (!el) return;
  el.className = `tx-step${state ? ' ' + state : ''}`;
  if (state === 'active') el.querySelector('.ts-dot').textContent = '↻';
  if (state === 'done')   el.querySelector('.ts-dot').textContent = '✓';
  if (!state)             el.querySelector('.ts-dot').textContent = num;
}

// ============================================================
//  My Tickets
// ============================================================
function renderMyTickets() {
  const container = document.getElementById('tickets-container');
  if (!WalletState.isConnected) {
    container.innerHTML = `
      <div class="wallet-required">
        <div class="wr-icon">🎫</div>
        <h3>Connect Your Wallet</h3>
        <p>Connect your wallet to view your NFT tickets.</p>
        <button class="btn btn-primary" onclick="onConnectWallet()">🔗 Connect Wallet</button>
      </div>`;
    return;
  }

  // Show demo NFT tickets (in a real app, fetch from contract)
  const mockTickets = [
    { name: 'Neon Horizon VIP', id: '#0042', emoji: '🎪', gradient: 'linear-gradient(135deg,#1a0533,#7c1fa0)', chain: 'Sepolia' },
    { name: 'Blockchain Beat Party', id: '#0117', emoji: '🎧', gradient: 'linear-gradient(135deg,#0c1a3d,#2d68c4)', chain: 'Sepolia' },
    { name: 'CryptoRock Unplugged', id: '#0008', emoji: '🎸', gradient: 'linear-gradient(135deg,#1a0d00,#b05a00)', chain: 'Sepolia' },
  ];

  const grid = document.createElement('div');
  grid.className = 'nft-tickets-grid';

  mockTickets.forEach(t => {
    const card = document.createElement('div');
    card.className = 'nft-ticket';
    card.innerHTML = `
      <div class="nft-ticket-img" style="background:${t.gradient}">${t.emoji}</div>
      <div class="nft-ticket-body">
        <div class="nft-ticket-name">${t.name}</div>
        <div class="nft-ticket-id">Token ID ${t.id}</div>
      </div>
      <div class="nft-ticket-footer">
        <span class="chain">⛓ ${t.chain}</span>
        <span class="verify">✓ Verified</span>
      </div>
    `;
    grid.appendChild(card);
  });

  container.innerHTML = '';

  const heading = document.createElement('div');
  heading.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px';
  heading.innerHTML = `
    <div>
      <span class="addr-chip">${shortAddr(WalletState.address)}</span>
      <span style="margin-left:10px;font-size:0.85rem;color:var(--text2)">${mockTickets.length} NFT Tickets</span>
    </div>
    <button class="btn btn-ghost btn-sm" onclick="refreshBalances()">⟳ Refresh</button>
  `;

  container.appendChild(heading);
  container.appendChild(grid);
}

// ============================================================
//  Ticker
// ============================================================
function renderTicker() {
  const items = [
    { name: 'STK/ETH', price: '+12.4%', val: '0.0001 ETH' },
    { name: 'NFT Floor', price: '0.025 ETH', val: 'Neon Horizon' },
    { name: 'Total Events', price: '47', val: 'active' },
    { name: 'STK/USD', price: '$0.12', val: '+5.2%' },
    { name: 'NFTs Minted', price: '12,847', val: 'all time' },
    { name: 'Holders', price: '3,291', val: 'wallets' },
    { name: 'Volume 24h', price: '142 ETH', val: '≈ $284K' },
    { name: 'Gas', price: '12 gwei', val: 'Sepolia' },
  ];

  // Duplicate for seamless loop
  const doubled = [...items, ...items];
  const track = document.getElementById('ticker-track');
  track.innerHTML = doubled.map(it => `
    <span class="ticker-item">
      <span class="name">${it.name}</span>
      <span class="price">${it.price}</span>
      <span>${it.val}</span>
    </span>
  `).join('');
}

// ============================================================
//  Animated Counters
// ============================================================
function animateCount(el, target, duration = 1800, suffix = '') {
  const start = performance.now();
  const isFloat = target % 1 !== 0;

  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = eased * target;
    el.textContent = (isFloat ? current.toFixed(1) : Math.floor(current).toLocaleString()) + suffix;
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function startCounters() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseFloat(el.dataset.target);
        const suffix = el.dataset.suffix || '';
        animateCount(el, target, 1800, suffix);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('[data-target]').forEach(el => observer.observe(el));
}

// ============================================================
//  Scroll Effects
// ============================================================
function setupScrollEffects() {
  window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (window.scrollY > 30) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
  }, { passive: true });
}

// ============================================================
//  Add STK Token to MetaMask
// ============================================================
async function onAddToken() {
  try {
    await addTokenToMetaMask();
    showToast('success', 'Token Added', 'STK token added to MetaMask.');
  } catch(e) {
    showToast('error', 'Failed', e.message);
  }
}

// ============================================================
//  Init
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  renderEvents();
  renderTicker();
  startCounters();
  setupScrollEffects();

  // Check if wallet already connected
  const existing = await checkExistingConnection();
  if (existing) {
    updateWalletUI(existing);
    await refreshBalances();
    renderMyTickets();
    setupWalletListeners(
      (a) => { if (a) updateWalletUI(a); else disconnectWalletUI(); },
      () => {}
    );
  } else {
    renderMyTickets();  // Show "connect wallet" prompt
  }

  // Close modal on overlay click
  document.getElementById('buy-modal').addEventListener('click', function(e) {
    if (e.target === this) closeBuyModal();
  });
});
