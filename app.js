const LEGACY_STORAGE_KEY = "nft-wallet-tracker:v1";
const AUTH_STORAGE_KEY = "nft-wallet-tracker:auth:v1";
const PROFILE_STORAGE_PREFIX = "nft-wallet-tracker:profile:";
const MAX_NFT_PAGES = 10;
const PAGE_SIZE = 100;

const CHAINS = {
  ethereum: {
    label: "Ethereum",
    shortLabel: "ETH",
    symbol: "ETH",
    priceId: "ethereum",
    color: "#3454d1",
  },
  solana: {
    label: "Solana",
    shortLabel: "SOL",
    symbol: "SOL",
    priceId: "solana",
    color: "#11875d",
  },
};

const DEFAULT_SETTINGS = {
  alchemyKey: "",
  heliusKey: "",
  autoRefresh: false,
  refreshSeconds: 120,
  demoMode: true,
};

const FALLBACK_PRICES = {
  ethereum: { usd: 3500, change24h: 0, source: "fallback" },
  solana: { usd: 150, change24h: 0, source: "fallback" },
};

const DEMO_WALLETS = [
  {
    id: "demo-eth",
    chain: "ethereum",
    address: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
    label: "ETH Vault",
  },
  {
    id: "demo-sol",
    chain: "solana",
    address: "9xQeWvG816bUx9EPjHmaT23yvVM2ZWce5W8Tfpt4QPsW",
    label: "SOL Vault",
  },
];

const DEMO_NFTS = [
  {
    chain: "ethereum",
    ownerAddress: DEMO_WALLETS[0].address,
    ownerLabel: DEMO_WALLETS[0].label,
    contractAddress: "0xb47e3cd837ddf8e4c57f05d70ab865de6e193bbb",
    tokenId: "7804",
    name: "Punk #7804",
    collectionName: "CryptoPunks",
    collectionId: "ethereum:cryptopunks",
    floorNative: 42.2,
    floorSource: "demo floor",
  },
  {
    chain: "ethereum",
    ownerAddress: DEMO_WALLETS[0].address,
    ownerLabel: DEMO_WALLETS[0].label,
    contractAddress: "0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d",
    tokenId: "8817",
    name: "Ape #8817",
    collectionName: "Bored Ape Yacht Club",
    collectionId: "ethereum:bayc",
    floorNative: 11.8,
    floorSource: "demo floor",
  },
  {
    chain: "ethereum",
    ownerAddress: DEMO_WALLETS[0].address,
    ownerLabel: DEMO_WALLETS[0].label,
    contractAddress: "0xed5af388653567af2f388e6224dc7c4b3241c544",
    tokenId: "9605",
    name: "Azuki #9605",
    collectionName: "Azuki",
    collectionId: "ethereum:azuki",
    floorNative: 3.4,
    floorSource: "demo floor",
  },
  {
    chain: "solana",
    ownerAddress: DEMO_WALLETS[1].address,
    ownerLabel: DEMO_WALLETS[1].label,
    contractAddress: "SMBH3wE2snU27gHc87Mt8z6wa2n9MscuUj9MYjQRNw7",
    tokenId: "SMBH Demo Mint",
    name: "Solana Monkey #1321",
    collectionName: "Solana Monkey Business",
    collectionId: "solana:smb",
    floorNative: 48.5,
    floorSource: "demo floor",
  },
  {
    chain: "solana",
    ownerAddress: DEMO_WALLETS[1].address,
    ownerLabel: DEMO_WALLETS[1].label,
    contractAddress: "DeGodsDemoCollection",
    tokenId: "DeGod Demo Mint",
    name: "DeGod #4528",
    collectionName: "DeGods",
    collectionId: "solana:degods",
    floorNative: 29.2,
    floorSource: "demo floor",
  },
];

const state = {
  auth: {
    user: null,
    googleClientId: "",
    googleReady: false,
  },
  addresses: [],
  settings: { ...DEFAULT_SETTINGS },
  prices: structuredCloneSafe(FALLBACK_PRICES),
  assets: [],
  balances: [],
  events: [],
  activeTab: "nfts",
  filters: {
    chain: "all",
    search: "",
    sort: "value-desc",
  },
  lastUpdated: null,
  loading: false,
  refreshTimer: null,
};

const DOM = {
  lastUpdated: document.getElementById("last-updated"),
  connectionState: document.getElementById("connection-state"),
  refreshButton: document.getElementById("refresh-button"),
  profileScope: document.getElementById("profile-scope"),
  accountCard: document.getElementById("account-card"),
  accountAvatar: document.getElementById("account-avatar"),
  accountName: document.getElementById("account-name"),
  accountEmail: document.getElementById("account-email"),
  signOutButton: document.getElementById("sign-out-button"),
  googleClientId: document.getElementById("google-client-id"),
  googleButton: document.getElementById("google-button"),
  authMessage: document.getElementById("auth-message"),
  addressForm: document.getElementById("address-form"),
  chainInput: document.getElementById("chain-input"),
  addressInput: document.getElementById("address-input"),
  labelInput: document.getElementById("label-input"),
  formMessage: document.getElementById("form-message"),
  addressList: document.getElementById("address-list"),
  addressCount: document.getElementById("address-count"),
  alchemyKey: document.getElementById("alchemy-key"),
  heliusKey: document.getElementById("helius-key"),
  refreshSeconds: document.getElementById("refresh-seconds"),
  autoRefresh: document.getElementById("auto-refresh"),
  demoMode: document.getElementById("demo-mode"),
  metricNfts: document.getElementById("metric-nfts"),
  metricUnpriced: document.getElementById("metric-unpriced"),
  metricCollections: document.getElementById("metric-collections"),
  metricWallets: document.getElementById("metric-wallets"),
  metricNftValue: document.getElementById("metric-nft-value"),
  metricNativeValue: document.getElementById("metric-native-value"),
  metricNativeDetail: document.getElementById("metric-native-detail"),
  searchInput: document.getElementById("search-input"),
  clearSearch: document.getElementById("clear-search"),
  sortInput: document.getElementById("sort-input"),
  nftGrid: document.getElementById("nft-grid"),
  collectionTable: document.getElementById("collection-table"),
  walletTable: document.getElementById("wallet-table"),
  activityList: document.getElementById("activity-list"),
};

init();

function init() {
  hydrate();
  syncSettingsToDom();
  bindEvents();
  initializeGoogleIdentity();
  scheduleAutoRefresh();
  render();
  refreshPortfolio();
}

function bindEvents() {
  DOM.addressForm.addEventListener("submit", handleAddressSubmit);
  DOM.refreshButton.addEventListener("click", () => refreshPortfolio());
  DOM.searchInput.addEventListener("input", (event) => {
    state.filters.search = event.target.value.trim();
    saveStorage();
    renderContentViews();
  });
  DOM.clearSearch.addEventListener("click", () => {
    DOM.searchInput.value = "";
    state.filters.search = "";
    saveStorage();
    renderContentViews();
  });
  DOM.sortInput.addEventListener("change", (event) => {
    state.filters.sort = event.target.value;
    saveStorage();
    renderContentViews();
  });
  DOM.googleClientId.addEventListener("change", handleGoogleClientIdChange);
  DOM.googleClientId.addEventListener("blur", handleGoogleClientIdChange);
  DOM.signOutButton.addEventListener("click", handleSignOut);

  for (const input of [
    DOM.alchemyKey,
    DOM.heliusKey,
    DOM.refreshSeconds,
    DOM.autoRefresh,
    DOM.demoMode,
  ]) {
    input.addEventListener("input", handleSettingsChange);
    input.addEventListener("change", handleSettingsChange);
  }

  document.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove-address]");
    if (removeButton) {
      removeAddress(removeButton.dataset.removeAddress);
      return;
    }

    const tabButton = event.target.closest("[data-tab]");
    if (tabButton) {
      state.activeTab = tabButton.dataset.tab;
      renderTabs();
      return;
    }

    const chainButton = event.target.closest("[data-chain-filter]");
    if (chainButton) {
      state.filters.chain = chainButton.dataset.chainFilter;
      saveStorage();
      renderChainSegments();
      renderContentViews();
    }
  });

  DOM.nftGrid.addEventListener(
    "error",
    (event) => {
      if (event.target instanceof HTMLImageElement && !event.target.dataset.fallbackApplied) {
        event.target.dataset.fallbackApplied = "true";
        event.target.src = createArtworkDataUrl(
          event.target.dataset.seed || "fallback",
          event.target.alt || "NFT",
          event.target.dataset.chain || "ethereum",
        );
      }
    },
    true,
  );
}

function hydrate() {
  migrateLegacyStorage();
  const auth = readAuthStorage();
  state.auth.user = auth.user || null;
  state.auth.googleClientId = auth.googleClientId || "";
  applyProfileData(readStorage());
}

function readStorage() {
  return readProfileStorage(getActiveProfileId());
}

function readProfileStorage(profileId) {
  try {
    return JSON.parse(localStorage.getItem(getProfileStorageKey(profileId)) || "{}");
  } catch {
    return {};
  }
}

function saveStorage() {
  writeProfileStorage(getActiveProfileId(), createProfileSnapshot());
  saveAuthStorage();
}

function writeProfileStorage(profileId, data) {
  try {
    localStorage.setItem(getProfileStorageKey(profileId), JSON.stringify(data));
  } catch (error) {
    setAuthMessage(`本地存储失败：${error.message || "浏览器容量不足。"}`, true);
  }
}

function readAuthStorage() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveAuthStorage() {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      user: state.auth.user,
      googleClientId: state.auth.googleClientId,
    }),
  );
}

function createProfileSnapshot() {
  return {
    addresses: state.addresses,
    settings: state.settings,
    filters: state.filters,
    assets: state.assets,
    balances: state.balances,
    prices: state.prices,
    lastUpdated: state.lastUpdated,
    savedAt: Date.now(),
  };
}

function applyProfileData(saved = {}) {
  state.addresses = Array.isArray(saved.addresses)
    ? saved.addresses.filter((wallet) => isKnownChain(wallet.chain) && wallet.address)
    : [];
  state.settings = {
    ...DEFAULT_SETTINGS,
    ...(saved.settings || {}),
  };
  state.settings.refreshSeconds = clampRefreshSeconds(state.settings.refreshSeconds);
  state.filters = {
    chain: "all",
    search: "",
    sort: "value-desc",
    ...(saved.filters || {}),
  };
  state.prices = saved.prices || structuredCloneSafe(FALLBACK_PRICES);
  state.assets = Array.isArray(saved.assets) ? saved.assets : [];
  state.balances = Array.isArray(saved.balances) ? saved.balances : [];
  state.events = [];
  state.lastUpdated = saved.lastUpdated || null;
  state.loading = false;
}

function migrateLegacyStorage() {
  const anonymousKey = getProfileStorageKey("anonymous");
  if (localStorage.getItem(anonymousKey)) return;

  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || "{}");
    if (legacy && Object.keys(legacy).length > 0) {
      localStorage.setItem(anonymousKey, JSON.stringify(legacy));
    }
  } catch {
    localStorage.setItem(anonymousKey, JSON.stringify({}));
  }
}

function getActiveProfileId(user = state.auth.user) {
  return user?.sub ? `google:${user.sub}` : "anonymous";
}

function getProfileStorageKey(profileId) {
  return `${PROFILE_STORAGE_PREFIX}${profileId}`;
}

function hasProfileData(profile) {
  return Boolean(
    profile &&
      ((Array.isArray(profile.addresses) && profile.addresses.length > 0) ||
        (Array.isArray(profile.assets) && profile.assets.length > 0) ||
        (Array.isArray(profile.balances) && profile.balances.length > 0) ||
        profile.lastUpdated),
  );
}

function syncSettingsToDom() {
  DOM.googleClientId.value = state.auth.googleClientId || "";
  DOM.alchemyKey.value = state.settings.alchemyKey || "";
  DOM.heliusKey.value = state.settings.heliusKey || "";
  DOM.refreshSeconds.value = String(state.settings.refreshSeconds);
  DOM.autoRefresh.checked = Boolean(state.settings.autoRefresh);
  DOM.demoMode.checked = Boolean(state.settings.demoMode);
  DOM.searchInput.value = state.filters.search;
  DOM.sortInput.value = state.filters.sort;
}

function handleSettingsChange() {
  state.settings = {
    alchemyKey: DOM.alchemyKey.value.trim(),
    heliusKey: DOM.heliusKey.value.trim(),
    refreshSeconds: clampRefreshSeconds(DOM.refreshSeconds.value),
    autoRefresh: DOM.autoRefresh.checked,
    demoMode: DOM.demoMode.checked,
  };
  saveStorage();
  scheduleAutoRefresh();
  renderStatus();
}

function handleGoogleClientIdChange() {
  const nextClientId = DOM.googleClientId.value.trim();
  if (nextClientId === state.auth.googleClientId) return;

  state.auth.googleClientId = nextClientId;
  state.auth.googleReady = false;
  saveAuthStorage();
  initializeGoogleIdentity();
  renderAuth();
}

async function initializeGoogleIdentity() {
  DOM.googleButton.innerHTML = "";
  state.auth.googleReady = false;

  if (!state.auth.googleClientId) {
    setAuthMessage("填入 Google OAuth Client ID 后显示登录按钮。");
    renderAuth();
    return;
  }

  setAuthMessage("正在加载 Google 登录。");

  try {
    await loadGoogleIdentityScript();
    if (!window.google?.accounts?.id) {
      throw new Error("Google Identity Services 未就绪。");
    }

    window.google.accounts.id.initialize({
      client_id: state.auth.googleClientId,
      callback: handleGoogleCredentialResponse,
      auto_select: false,
    });
    window.google.accounts.id.renderButton(DOM.googleButton, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "signin_with",
      shape: "rectangular",
      logo_alignment: "left",
      locale: "zh-CN",
      width: 280,
    });
    state.auth.googleReady = true;
    setAuthMessage(
      state.auth.user
        ? "已登录，数据按 Google ID 本地保存。"
        : "请选择 Google 账号登录，数据将按 Google ID 分区保存。",
    );
  } catch (error) {
    setAuthMessage(`Google 登录不可用：${error.message || "脚本加载失败。"}`, true);
  }

  renderAuth();
}

function loadGoogleIdentityScript() {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  const existing = document.querySelector('script[data-google-identity="true"]');
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", () => reject(new Error("无法加载 Google 登录脚本。")), {
        once: true,
      });
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentity = "true";
    script.onload = resolve;
    script.onerror = () => reject(new Error("无法加载 Google 登录脚本。"));
    document.head.appendChild(script);
  });
}

function handleGoogleCredentialResponse(response) {
  try {
    const payload = decodeJwtPayload(response.credential);
    if (!payload?.sub) {
      throw new Error("Google ID token 缺少 sub。");
    }

    const previousSnapshot = createProfileSnapshot();
    saveStorage();

    const nextUser = {
      sub: String(payload.sub),
      email: payload.email || "",
      name: payload.name || payload.email || "Google User",
      picture: payload.picture || "",
      emailVerified: Boolean(payload.email_verified),
      signedInAt: Date.now(),
    };
    const nextProfileId = getActiveProfileId(nextUser);
    const nextProfile = readProfileStorage(nextProfileId);

    if (!hasProfileData(nextProfile) && hasProfileData(previousSnapshot)) {
      writeProfileStorage(nextProfileId, previousSnapshot);
    }

    state.auth.user = nextUser;
    saveAuthStorage();
    applyProfileData(readProfileStorage(nextProfileId));
    syncSettingsToDom();
    scheduleAutoRefresh();
    setAuthMessage("登录成功，已切换到该 Google ID 的资产数据。");
    render();
    refreshPortfolio();
  } catch (error) {
    setAuthMessage(`Google 登录失败：${error.message || "无法读取账号信息。"}`, true);
  }
}

function handleSignOut() {
  saveStorage();

  if (window.google?.accounts?.id?.disableAutoSelect) {
    window.google.accounts.id.disableAutoSelect();
  }

  state.auth.user = null;
  saveAuthStorage();
  applyProfileData(readProfileStorage("anonymous"));
  syncSettingsToDom();
  scheduleAutoRefresh();
  setAuthMessage("已退出，当前使用匿名本地数据。");
  render();
  refreshPortfolio();
}

function decodeJwtPayload(jwt) {
  const [, payload] = String(jwt || "").split(".");
  if (!payload) {
    throw new Error("无效的 Google ID token。");
  }

  const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const json = decodeURIComponent(
    Array.from(atob(padded), (character) =>
      `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`,
    ).join(""),
  );
  return JSON.parse(json);
}

function setAuthMessage(message, isError = false) {
  DOM.authMessage.textContent = message || "";
  DOM.authMessage.classList.toggle("error", Boolean(isError));
}

function handleAddressSubmit(event) {
  event.preventDefault();
  DOM.formMessage.textContent = "";

  const chain = DOM.chainInput.value;
  const address = DOM.addressInput.value.trim();
  const label = DOM.labelInput.value.trim();
  const validation = validateAddress(chain, address);

  if (!validation.valid) {
    DOM.formMessage.textContent = validation.message;
    return;
  }

  const duplicate = state.addresses.some(
    (wallet) => wallet.chain === chain && wallet.address.toLowerCase() === address.toLowerCase(),
  );

  if (duplicate) {
    DOM.formMessage.textContent = "该地址已经在列表中。";
    return;
  }

  state.addresses.push({
    id: createId(),
    chain,
    address,
    label: label || `${CHAINS[chain].shortLabel} Wallet`,
  });

  if (state.settings.demoMode) {
    state.settings.demoMode = false;
    syncSettingsToDom();
  }

  DOM.addressInput.value = "";
  DOM.labelInput.value = "";
  saveStorage();
  renderAddresses();
  refreshPortfolio();
}

function removeAddress(id) {
  state.addresses = state.addresses.filter((wallet) => wallet.id !== id);
  state.assets = state.assets.filter((asset) => asset.walletId !== id);
  state.balances = state.balances.filter((balance) => balance.walletId !== id);
  saveStorage();
  render();
}

async function refreshPortfolio() {
  if (state.loading) return;

  const previousAssets = state.assets;
  const previousBalances = state.balances;
  state.loading = true;
  state.events = [
    {
      level: "info",
      title: "同步中",
      message: "正在读取链上资产与价格。",
      time: Date.now(),
    },
  ];
  render();

  try {
    const priceResult = await fetchPrices();
    state.prices = priceResult.prices;

    const assets = [];
    const balances = [];
    const events = [...priceResult.events];

    if (state.settings.demoMode || state.addresses.length === 0) {
      const demo = buildDemoPortfolio(state.prices);
      assets.push(...demo.assets);
      balances.push(...demo.balances);
      events.push({
        level: "warn",
        title: "演示模式",
        message:
          state.addresses.length === 0
            ? "未添加地址，当前展示样例资产。"
            : "演示数据已开启，当前结果不代表真实地址资产。",
        time: Date.now(),
      });
    } else {
      const walletResults = await Promise.allSettled(
        state.addresses.map((wallet) => loadWalletPortfolio(wallet)),
      );

      walletResults.forEach((result, index) => {
        const wallet = state.addresses[index];
        if (result.status === "fulfilled") {
          assets.push(...result.value.assets);
          balances.push(...result.value.balances);
          events.push(...result.value.events);
        } else {
          events.push({
            level: "error",
            title: `${wallet.label || shortAddress(wallet.address)} 同步失败`,
            message: result.reason?.message || "未知错误。",
            time: Date.now(),
          });
        }
      });
    }

    const hasSyncProblem = events.some((event) => event.level === "warn" || event.level === "error");
    const preserveAssets = assets.length === 0 && previousAssets.length > 0 && hasSyncProblem;
    const preserveBalances = balances.length === 0 && previousBalances.length > 0 && hasSyncProblem;
    state.assets = preserveAssets
      ? previousAssets.map((asset) => enrichAsset(asset, state.prices))
      : assets.map((asset) => enrichAsset(asset, state.prices));
    state.balances = preserveBalances
      ? previousBalances.map((balance) => enrichBalance(balance, state.prices))
      : balances.map((balance) => enrichBalance(balance, state.prices));
    state.events = normalizeEvents(events);
    state.lastUpdated = Date.now();
  } catch (error) {
    state.events = [
      {
        level: "error",
        title: "同步失败",
        message: error?.message || "未知错误。",
        time: Date.now(),
      },
    ];
  } finally {
    state.loading = false;
    saveStorage();
    render();
  }
}

async function loadWalletPortfolio(wallet) {
  if (wallet.chain === "ethereum") {
    return loadEthereumWallet(wallet);
  }

  if (wallet.chain === "solana") {
    return loadSolanaWallet(wallet);
  }

  return {
    assets: [],
    balances: [],
    events: [
      {
        level: "error",
        title: "不支持的链",
        message: `${wallet.chain} 尚未配置。`,
        time: Date.now(),
      },
    ],
  };
}

async function loadEthereumWallet(wallet) {
  const events = [];

  if (!state.settings.alchemyKey) {
    return {
      assets: [],
      balances: [],
      events: [
        {
          level: "warn",
          title: `${wallet.label} 缺少 Alchemy Key`,
          message: "Ethereum NFT 与 ETH 余额需要 Alchemy API key。",
          time: Date.now(),
        },
      ],
    };
  }

  const [nftResult, balanceResult] = await Promise.allSettled([
    fetchAlchemyNfts(wallet),
    fetchEthBalance(wallet),
  ]);

  const assets = nftResult.status === "fulfilled" ? nftResult.value : [];
  const balances = balanceResult.status === "fulfilled" ? [balanceResult.value] : [];

  if (nftResult.status === "rejected") {
    events.push({
      level: "error",
      title: `${wallet.label} NFT 读取失败`,
      message: nftResult.reason?.message || "Alchemy NFT API 请求失败。",
      time: Date.now(),
    });
  }

  if (balanceResult.status === "rejected") {
    events.push({
      level: "error",
      title: `${wallet.label} ETH 余额读取失败`,
      message: balanceResult.reason?.message || "Alchemy JSON-RPC 请求失败。",
      time: Date.now(),
    });
  }

  return { assets, balances, events };
}

async function loadSolanaWallet(wallet) {
  const events = [];
  const tasks = [fetchSolBalance(wallet)];

  if (state.settings.heliusKey) {
    tasks.push(fetchHeliusNfts(wallet));
  } else {
    events.push({
      level: "warn",
      title: `${wallet.label} 缺少 Helius Key`,
      message: "Solana NFT 需要 Helius DAS API key；SOL 余额仍会尝试通过公开 RPC 读取。",
      time: Date.now(),
    });
  }

  const [balanceResult, nftResult] = await Promise.allSettled(tasks);
  const balances = balanceResult.status === "fulfilled" ? [balanceResult.value] : [];
  const assets = nftResult?.status === "fulfilled" ? nftResult.value : [];

  if (balanceResult.status === "rejected") {
    events.push({
      level: "error",
      title: `${wallet.label} SOL 余额读取失败`,
      message: balanceResult.reason?.message || "Solana RPC 请求失败。",
      time: Date.now(),
    });
  }

  if (nftResult?.status === "rejected") {
    events.push({
      level: "error",
      title: `${wallet.label} NFT 读取失败`,
      message: nftResult.reason?.message || "Helius DAS 请求失败。",
      time: Date.now(),
    });
  }

  return { assets, balances, events };
}

async function fetchPrices() {
  const events = [];
  const url =
    "https://api.coingecko.com/api/v3/simple/price?ids=ethereum,solana&vs_currencies=usd&include_24hr_change=true";

  try {
    const data = await fetchJson(url, {}, 9000);
    const prices = {
      ethereum: {
        usd: Number(data.ethereum?.usd) || FALLBACK_PRICES.ethereum.usd,
        change24h: Number(data.ethereum?.usd_24h_change) || 0,
        source: "coingecko",
      },
      solana: {
        usd: Number(data.solana?.usd) || FALLBACK_PRICES.solana.usd,
        change24h: Number(data.solana?.usd_24h_change) || 0,
        source: "coingecko",
      },
    };
    return { prices, events };
  } catch (error) {
    events.push({
      level: "warn",
      title: "价格源不可用",
      message: `CoinGecko 请求失败，已使用本地兜底价格。${error.message ? ` ${error.message}` : ""}`,
      time: Date.now(),
    });
    return { prices: structuredCloneSafe(FALLBACK_PRICES), events };
  }
}

async function fetchAlchemyNfts(wallet) {
  const key = encodeURIComponent(state.settings.alchemyKey);
  const endpoint = `https://eth-mainnet.g.alchemy.com/nft/v3/${key}/getNFTsForOwner`;
  const assets = [];
  let pageKey = "";

  for (let page = 0; page < MAX_NFT_PAGES; page += 1) {
    const params = new URLSearchParams({
      owner: wallet.address,
      withMetadata: "true",
      pageSize: String(PAGE_SIZE),
    });

    if (pageKey) params.set("pageKey", pageKey);

    const data = await fetchJson(`${endpoint}?${params.toString()}`);
    const ownedNfts = Array.isArray(data.ownedNfts)
      ? data.ownedNfts
      : Array.isArray(data.nfts)
        ? data.nfts
        : [];

    assets.push(...ownedNfts.map((nft) => mapAlchemyNft(nft, wallet)));
    pageKey = data.pageKey || data.nextToken || data.nextPageKey || "";

    if (!pageKey || ownedNfts.length < PAGE_SIZE) break;
  }

  return assets;
}

async function fetchEthBalance(wallet) {
  const key = encodeURIComponent(state.settings.alchemyKey);
  const data = await fetchJson(`https://eth-mainnet.g.alchemy.com/v2/${key}`, {
    method: "POST",
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: `eth-balance-${wallet.id}`,
      method: "eth_getBalance",
      params: [wallet.address, "latest"],
    }),
  });

  if (data.error) {
    throw new Error(data.error.message || "eth_getBalance returned an error.");
  }

  return {
    id: `${wallet.id}:native`,
    walletId: wallet.id,
    chain: wallet.chain,
    address: wallet.address,
    label: wallet.label,
    symbol: "ETH",
    amount: hexToEth(data.result),
  };
}

async function fetchHeliusNfts(wallet) {
  const endpoint = `https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(
    state.settings.heliusKey,
  )}`;
  const assets = [];

  for (let page = 1; page <= MAX_NFT_PAGES; page += 1) {
    const data = await fetchJson(endpoint, {
      method: "POST",
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: `helius-assets-${wallet.id}-${page}`,
        method: "getAssetsByOwner",
        params: {
          ownerAddress: wallet.address,
          page,
          limit: PAGE_SIZE,
          displayOptions: {
            showCollectionMetadata: true,
            showFungible: false,
            showNativeBalance: false,
          },
        },
      }),
    });

    if (data.error) {
      throw new Error(data.error.message || "getAssetsByOwner returned an error.");
    }

    const items = Array.isArray(data.result?.items) ? data.result.items : [];
    assets.push(...items.map((asset) => mapHeliusNft(asset, wallet)));

    const total = Number(data.result?.total) || 0;
    if (items.length < PAGE_SIZE || (total > 0 && page * PAGE_SIZE >= total)) break;
  }

  return assets;
}

async function fetchSolBalance(wallet) {
  const endpoint = state.settings.heliusKey
    ? `https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(state.settings.heliusKey)}`
    : "https://api.mainnet-beta.solana.com";
  const data = await fetchJson(endpoint, {
    method: "POST",
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: `sol-balance-${wallet.id}`,
      method: "getBalance",
      params: [wallet.address],
    }),
  });

  if (data.error) {
    throw new Error(data.error.message || "getBalance returned an error.");
  }

  return {
    id: `${wallet.id}:native`,
    walletId: wallet.id,
    chain: wallet.chain,
    address: wallet.address,
    label: wallet.label,
    symbol: "SOL",
    amount: (Number(data.result?.value) || 0) / 1_000_000_000,
  };
}

function mapAlchemyNft(nft, wallet) {
  const metadata = nft.raw?.metadata || nft.metadata || {};
  const contract = nft.contract || {};
  const collection = nft.collection || {};
  const contractAddress = contract.address || nft.contractAddress || "unknown-contract";
  const tokenId = normalizeTokenId(nft.tokenId || nft.id?.tokenId || nft.token_id || "unknown");
  const collectionName =
    collection.name ||
    contract.name ||
    contract.openSeaMetadata?.collectionName ||
    metadata.collection?.name ||
    "Unknown Collection";
  const floorNative = firstPositiveNumber(
    collection.floorPrice?.amount,
    collection.floorPrice?.value,
    collection.floorPrice?.floorPrice,
    contract.openSeaMetadata?.floorPrice,
    collection.openSeaMetadata?.floorPrice,
    nft.floorPrice?.amount,
    nft.floorPrice,
  );

  return {
    id: `${wallet.chain}:${contractAddress}:${tokenId}:${wallet.id}`,
    walletId: wallet.id,
    chain: wallet.chain,
    ownerAddress: wallet.address,
    ownerLabel: wallet.label,
    contractAddress,
    tokenId,
    name: nft.name || nft.title || metadata.name || `Token #${tokenId}`,
    collectionName,
    collectionId: `${wallet.chain}:${contractAddress.toLowerCase()}`,
    image: cleanImageUrl(
      nft.image?.cachedUrl ||
        nft.image?.thumbnailUrl ||
        nft.image?.pngUrl ||
        nft.image?.originalUrl ||
        metadata.image_url ||
        metadata.image ||
        nft.media?.[0]?.gateway ||
        nft.media?.[0]?.raw,
    ),
    floorNative,
    floorSource: floorNative ? "Alchemy floor" : "",
    tokenStandard: nft.tokenType || contract.tokenType || "NFT",
  };
}

function mapHeliusNft(asset, wallet) {
  const metadata = asset.content?.metadata || {};
  const grouping = Array.isArray(asset.grouping)
    ? asset.grouping.find((item) => item.group_key === "collection") || asset.grouping[0]
    : null;
  const imageFile = Array.isArray(asset.content?.files)
    ? asset.content.files.find((file) => String(file.mime || "").startsWith("image/")) ||
      asset.content.files[0]
    : null;
  const collectionId = grouping?.group_value || asset.grouping?.[0]?.group_value || "unverified";
  const collectionName =
    metadata.collection?.name ||
    asset.content?.metadata?.symbol ||
    asset.grouping?.[0]?.collection_metadata?.name ||
    shortAddress(collectionId);
  const floorNative = firstPositiveNumber(asset.market?.floorPrice, asset.market?.floor_price);

  return {
    id: `${wallet.chain}:${asset.id}:${wallet.id}`,
    walletId: wallet.id,
    chain: wallet.chain,
    ownerAddress: wallet.address,
    ownerLabel: wallet.label,
    contractAddress: collectionId,
    tokenId: asset.id,
    name: metadata.name || `Solana NFT ${shortAddress(asset.id || "")}`,
    collectionName,
    collectionId: `${wallet.chain}:${collectionId}`,
    image: cleanImageUrl(asset.content?.links?.image || imageFile?.uri),
    floorNative,
    floorSource: floorNative ? "Helius market" : "",
    tokenStandard: asset.compression?.compressed ? "cNFT" : "NFT",
  };
}

function buildDemoPortfolio(prices) {
  const assets = DEMO_NFTS.map((asset, index) =>
    enrichAsset(
      {
        ...asset,
        id: `${asset.chain}:demo:${index}`,
        walletId: asset.chain === "ethereum" ? DEMO_WALLETS[0].id : DEMO_WALLETS[1].id,
        image: createArtworkDataUrl(`${asset.collectionName}-${asset.tokenId}`, asset.name, asset.chain),
        tokenStandard: "NFT",
      },
      prices,
    ),
  );

  const balances = [
    {
      id: "demo-eth:native",
      walletId: DEMO_WALLETS[0].id,
      chain: "ethereum",
      address: DEMO_WALLETS[0].address,
      label: DEMO_WALLETS[0].label,
      symbol: "ETH",
      amount: 8.42,
    },
    {
      id: "demo-sol:native",
      walletId: DEMO_WALLETS[1].id,
      chain: "solana",
      address: DEMO_WALLETS[1].address,
      label: DEMO_WALLETS[1].label,
      symbol: "SOL",
      amount: 420.5,
    },
  ].map((balance) => enrichBalance(balance, prices));

  return { assets, balances };
}

function enrichAsset(asset, prices) {
  const chainPrice = prices[asset.chain]?.usd || 0;
  const floorNative = firstPositiveNumber(asset.floorNative);
  return {
    ...asset,
    floorNative: floorNative || null,
    nativeSymbol: CHAINS[asset.chain]?.symbol || "",
    usdValue: floorNative ? floorNative * chainPrice : null,
    image: cleanImageUrl(asset.image),
  };
}

function enrichBalance(balance, prices) {
  const chainPrice = prices[balance.chain]?.usd || 0;
  return {
    ...balance,
    usdValue: balance.amount * chainPrice,
    priceUsd: chainPrice,
  };
}

function render() {
  renderAuth();
  renderStatus();
  renderAddresses();
  renderMetrics();
  renderTabs();
  renderChainSegments();
  renderContentViews();
}

function renderAuth() {
  const user = state.auth.user;
  DOM.profileScope.textContent = user ? "Google" : "匿名";
  DOM.accountCard.hidden = !user;
  DOM.signOutButton.hidden = !user;

  if (user) {
    DOM.accountName.textContent = user.name || "Google User";
    DOM.accountEmail.textContent = user.email || `ID ${shortGoogleId(user.sub)}`;
    DOM.accountAvatar.src = user.picture || createAvatarDataUrl(user.name || user.email || user.sub);
  }

  if (!state.auth.googleClientId) {
    DOM.googleButton.innerHTML = "";
  }

  if (user && !DOM.authMessage.textContent) {
    setAuthMessage("已登录，数据按 Google ID 本地保存。");
  }
}

function renderStatus() {
  DOM.refreshButton.disabled = state.loading;

  if (state.loading) {
    DOM.connectionState.textContent = "同步中";
    DOM.connectionState.className = "status-pill";
  } else if (state.events.some((event) => event.level === "error")) {
    DOM.connectionState.textContent = "部分失败";
    DOM.connectionState.className = "status-pill error";
  } else if (state.settings.demoMode || state.addresses.length === 0) {
    DOM.connectionState.textContent = "演示";
    DOM.connectionState.className = "status-pill demo";
  } else {
    DOM.connectionState.textContent = "实时";
    DOM.connectionState.className = "status-pill live";
  }

  DOM.lastUpdated.textContent = state.lastUpdated
    ? `上次同步 ${formatDateTime(state.lastUpdated)}`
    : "等待同步";
}

function renderAddresses() {
  DOM.addressCount.textContent = String(state.addresses.length);

  if (state.addresses.length === 0) {
    DOM.addressList.innerHTML = `<div class="address-empty">暂无地址</div>`;
    return;
  }

  DOM.addressList.innerHTML = state.addresses
    .map(
      (wallet) => `
        <div class="address-item">
          <div class="address-meta">
            <div class="address-label">
              <span class="chain-dot" style="color:${CHAINS[wallet.chain].color}">●</span>
              <span>${escapeHtml(wallet.label || CHAINS[wallet.chain].label)}</span>
            </div>
            <div class="address-value">${escapeHtml(shortAddress(wallet.address))}</div>
          </div>
          <button class="icon-button" type="button" data-remove-address="${escapeAttr(wallet.id)}" aria-label="移除地址">×</button>
        </div>
      `,
    )
    .join("");
}

function renderMetrics() {
  const summary = getPortfolioSummary();
  DOM.metricNfts.textContent = formatInteger(summary.nftCount);
  DOM.metricUnpriced.textContent = `${formatInteger(summary.unpricedCount)} 个未估值`;
  DOM.metricCollections.textContent = formatInteger(summary.collectionCount);
  DOM.metricWallets.textContent = `${formatInteger(summary.walletCount)} 个钱包`;
  DOM.metricNftValue.textContent = formatUsd(summary.nftUsd);
  DOM.metricNativeValue.textContent = formatUsd(summary.nativeUsd);
  DOM.metricNativeDetail.textContent = formatNativeSummary(summary.nativeByChain);
}

function renderTabs() {
  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === state.activeTab);
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `${state.activeTab}-panel`);
  });
}

function renderChainSegments() {
  document.querySelectorAll("[data-chain-filter]").forEach((button) => {
    button.classList.toggle("active", button.dataset.chainFilter === state.filters.chain);
  });
}

function renderContentViews() {
  if (state.loading && state.assets.length === 0) {
    DOM.nftGrid.innerHTML = Array.from({ length: 8 }, () => `<div class="skeleton"></div>`).join("");
    DOM.collectionTable.innerHTML = emptyState("正在同步集合");
    DOM.walletTable.innerHTML = emptyState("正在同步钱包");
    DOM.activityList.innerHTML = renderActivityItems(state.events);
    return;
  }

  renderNfts();
  renderCollections();
  renderWallets();
  renderActivity();
}

function renderNfts() {
  const assets = getVisibleAssets();

  if (assets.length === 0) {
    DOM.nftGrid.innerHTML = emptyState("没有匹配的 NFT");
    return;
  }

  DOM.nftGrid.innerHTML = assets
    .map((asset) => {
      const chain = CHAINS[asset.chain];
      const image = asset.image || createArtworkDataUrl(asset.id, asset.name, asset.chain);
      return `
        <article class="nft-card">
          <div class="nft-image-wrap">
            <img
              src="${escapeAttr(image)}"
              alt="${escapeAttr(asset.name)}"
              loading="lazy"
              data-seed="${escapeAttr(asset.id)}"
              data-chain="${escapeAttr(asset.chain)}"
            >
            <span class="chain-badge ${escapeAttr(asset.chain)}">${escapeHtml(chain.shortLabel)}</span>
          </div>
          <div class="nft-body">
            <h3 class="nft-title" title="${escapeAttr(asset.name)}">${escapeHtml(asset.name)}</h3>
            <div class="collection-name" title="${escapeAttr(asset.collectionName)}">${escapeHtml(asset.collectionName)}</div>
            <div class="nft-meta">
              <div class="meta-box">
                <span>Floor</span>
                <strong>${asset.floorNative ? formatNative(asset.floorNative, chain.symbol) : "待估值"}</strong>
              </div>
              <div class="meta-box">
                <span>USD</span>
                <strong>${formatUsd(asset.usdValue)}</strong>
              </div>
            </div>
            <div class="nft-footer">
              <span title="${escapeAttr(asset.ownerAddress)}">${escapeHtml(asset.ownerLabel || shortAddress(asset.ownerAddress))}</span>
              <span class="price-badge ${asset.usdValue ? "" : "pending"}">${escapeHtml(formatToken(asset.tokenId))}</span>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderCollections() {
  const rows = getCollectionRows(getVisibleAssets());

  if (rows.length === 0) {
    DOM.collectionTable.innerHTML = emptyState("没有集合数据");
    return;
  }

  DOM.collectionTable.innerHTML = `
    <div class="table-head">
      <div>集合</div>
      <div>链</div>
      <div>NFT</div>
      <div>Floor</div>
      <div>估值</div>
    </div>
    ${rows
      .map(
        (row) => `
          <div class="table-row">
            <div class="table-primary">
              <strong>${escapeHtml(row.name)}</strong>
              <span>${escapeHtml(row.walletCount)} wallets</span>
            </div>
            <div>${escapeHtml(CHAINS[row.chain].label)}</div>
            <div>${formatInteger(row.count)}</div>
            <div>${row.floorNative ? formatNative(row.floorNative, CHAINS[row.chain].symbol) : "待估值"}</div>
            <div>${formatUsd(row.usdValue)}</div>
          </div>
        `,
      )
      .join("")}
  `;
}

function renderWallets() {
  const rows = getWalletRows();
  DOM.walletTable.classList.add("wallet-table");

  if (rows.length === 0) {
    DOM.walletTable.innerHTML = emptyState("没有钱包数据");
    return;
  }

  DOM.walletTable.innerHTML = `
    <div class="table-head">
      <div>钱包</div>
      <div>链</div>
      <div>NFT</div>
      <div>原生资产</div>
      <div>总估值</div>
    </div>
    ${rows
      .map(
        (row) => `
          <div class="table-row">
            <div class="table-primary">
              <strong>${escapeHtml(row.label)}</strong>
              <span>${escapeHtml(shortAddress(row.address))}</span>
            </div>
            <div>${escapeHtml(CHAINS[row.chain].label)}</div>
            <div>${formatInteger(row.nftCount)}</div>
            <div>${formatNative(row.nativeAmount, CHAINS[row.chain].symbol)}</div>
            <div>${formatUsd(row.totalUsd)}</div>
          </div>
        `,
      )
      .join("")}
  `;
}

function renderActivity() {
  DOM.activityList.innerHTML = renderActivityItems(state.events);
}

function renderActivityItems(events) {
  const items = normalizeEvents(events);

  return items
    .map(
      (event) => `
        <div class="activity-item ${escapeAttr(event.level)}">
          <strong>${escapeHtml(event.title)}</strong>
          <span>${escapeHtml(event.message)}</span>
        </div>
      `,
    )
    .join("");
}

function getVisibleAssets() {
  const search = state.filters.search.toLowerCase();
  const chain = state.filters.chain;

  return [...state.assets]
    .filter((asset) => chain === "all" || asset.chain === chain)
    .filter((asset) => {
      if (!search) return true;
      return [
        asset.name,
        asset.collectionName,
        asset.ownerLabel,
        asset.ownerAddress,
        asset.contractAddress,
        asset.tokenId,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search));
    })
    .sort(sortAssets);
}

function sortAssets(a, b) {
  if (state.filters.sort === "collection") {
    return a.collectionName.localeCompare(b.collectionName) || a.name.localeCompare(b.name);
  }

  if (state.filters.sort === "name") {
    return a.name.localeCompare(b.name);
  }

  if (state.filters.sort === "chain") {
    return a.chain.localeCompare(b.chain) || a.collectionName.localeCompare(b.collectionName);
  }

  return (b.usdValue || 0) - (a.usdValue || 0);
}

function getPortfolioSummary() {
  const collectionIds = new Set(state.assets.map((asset) => asset.collectionId));
  const walletIds = new Set([
    ...state.assets.map((asset) => asset.walletId),
    ...state.balances.map((balance) => balance.walletId),
  ]);
  const nativeByChain = state.balances.reduce(
    (result, balance) => {
      result[balance.chain] = (result[balance.chain] || 0) + balance.amount;
      return result;
    },
    { ethereum: 0, solana: 0 },
  );

  return {
    nftCount: state.assets.length,
    collectionCount: collectionIds.size,
    walletCount: walletIds.size,
    nftUsd: sumBy(state.assets, (asset) => asset.usdValue || 0),
    nativeUsd: sumBy(state.balances, (balance) => balance.usdValue || 0),
    nativeByChain,
    unpricedCount: state.assets.filter((asset) => !asset.usdValue).length,
  };
}

function getCollectionRows(assets) {
  const rows = new Map();

  for (const asset of assets) {
    const key = asset.collectionId;
    if (!rows.has(key)) {
      rows.set(key, {
        id: key,
        chain: asset.chain,
        name: asset.collectionName,
        count: 0,
        walletIds: new Set(),
        floorNative: asset.floorNative || null,
        usdValue: 0,
      });
    }

    const row = rows.get(key);
    row.count += 1;
    row.walletIds.add(asset.walletId);
    row.floorNative = row.floorNative || asset.floorNative || null;
    row.usdValue += asset.usdValue || 0;
  }

  return [...rows.values()]
    .map((row) => ({ ...row, walletCount: row.walletIds.size }))
    .sort((a, b) => (b.usdValue || 0) - (a.usdValue || 0) || b.count - a.count);
}

function getWalletRows() {
  const search = state.filters.search.toLowerCase();
  const chain = state.filters.chain;
  const rows = new Map();

  const seedWallets = state.settings.demoMode || state.addresses.length === 0 ? DEMO_WALLETS : state.addresses;
  for (const wallet of seedWallets) {
    if (chain !== "all" && wallet.chain !== chain) continue;
    if (search && ![wallet.label, wallet.address].some((value) => value.toLowerCase().includes(search))) {
      continue;
    }
    rows.set(walletKey(wallet.chain, wallet.address), {
      walletId: wallet.id,
      chain: wallet.chain,
      address: wallet.address,
      label: wallet.label,
      nftCount: 0,
      nftUsd: 0,
      nativeAmount: 0,
      nativeUsd: 0,
      totalUsd: 0,
    });
  }

  for (const asset of getVisibleAssets()) {
    const key = walletKey(asset.chain, asset.ownerAddress);
    if (!rows.has(key)) {
      rows.set(key, {
        walletId: asset.walletId,
        chain: asset.chain,
        address: asset.ownerAddress,
        label: asset.ownerLabel || shortAddress(asset.ownerAddress),
        nftCount: 0,
        nftUsd: 0,
        nativeAmount: 0,
        nativeUsd: 0,
        totalUsd: 0,
      });
    }
    const row = rows.get(key);
    row.nftCount += 1;
    row.nftUsd += asset.usdValue || 0;
  }

  for (const balance of state.balances) {
    if (chain !== "all" && balance.chain !== chain) continue;
    const key = walletKey(balance.chain, balance.address);
    if (!rows.has(key)) {
      rows.set(key, {
        walletId: balance.walletId,
        chain: balance.chain,
        address: balance.address,
        label: balance.label || shortAddress(balance.address),
        nftCount: 0,
        nftUsd: 0,
        nativeAmount: 0,
        nativeUsd: 0,
        totalUsd: 0,
      });
    }
    const row = rows.get(key);
    row.nativeAmount += balance.amount;
    row.nativeUsd += balance.usdValue || 0;
  }

  return [...rows.values()]
    .map((row) => ({ ...row, totalUsd: row.nftUsd + row.nativeUsd }))
    .sort((a, b) => (b.totalUsd || 0) - (a.totalUsd || 0));
}

function validateAddress(chain, address) {
  if (!isKnownChain(chain)) {
    return { valid: false, message: "请选择支持的链。" };
  }

  if (chain === "ethereum" && /^0x[a-fA-F0-9]{40}$/.test(address)) {
    return { valid: true };
  }

  if (chain === "solana" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
    return { valid: true };
  }

  return {
    valid: false,
    message: chain === "ethereum" ? "请输入有效的 Ethereum 地址。" : "请输入有效的 Solana 地址。",
  };
}

function scheduleAutoRefresh() {
  if (state.refreshTimer) {
    clearInterval(state.refreshTimer);
    state.refreshTimer = null;
  }

  if (!state.settings.autoRefresh) return;

  state.refreshTimer = window.setInterval(() => {
    if (!state.loading) refreshPortfolio();
  }, state.settings.refreshSeconds * 1000);
}

async function fetchJson(url, options = {}, timeout = 14000) {
  const headers = {
    Accept: "application/json",
    ...(options.method === "POST" ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };
  const response = await fetchWithTimeout(url, { ...options, headers }, timeout);
  const text = await response.text();

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}${text ? `: ${text.slice(0, 160)}` : ""}`);
  }

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error("API 返回的不是 JSON。");
  }
}

async function fetchWithTimeout(url, options = {}, timeout = 14000) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("请求超时。");
    }
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

function normalizeEvents(events) {
  const normalized = (Array.isArray(events) ? events : []).filter(Boolean);
  if (normalized.length === 0) {
    return [
      {
        level: "info",
        title: "同步完成",
        message: "当前没有错误或告警。",
        time: Date.now(),
      },
    ];
  }
  return normalized;
}

function cleanImageUrl(value) {
  if (!value || typeof value !== "string") return "";
  const url = value.trim();

  if (url.startsWith("ipfs://ipfs/")) {
    return `https://ipfs.io/ipfs/${url.slice("ipfs://ipfs/".length)}`;
  }

  if (url.startsWith("ipfs://")) {
    return `https://ipfs.io/ipfs/${url.slice("ipfs://".length)}`;
  }

  if (url.startsWith("ar://")) {
    return `https://arweave.net/${url.slice("ar://".length)}`;
  }

  return url;
}

function createArtworkDataUrl(seed, label, chain) {
  const hash = hashString(`${seed}:${label}:${chain}`);
  const palettes = [
    ["#103f31", "#8fd9ad", "#f2d37a", "#ffffff"],
    ["#263b73", "#77a7ff", "#f5a65b", "#ffffff"],
    ["#25332b", "#dad7cd", "#5f8a76", "#ffffff"],
    ["#5b2d63", "#e7a5c6", "#78d5cc", "#ffffff"],
    ["#543b1c", "#e4b363", "#8bc0a9", "#ffffff"],
  ];
  const palette = palettes[hash % palettes.length];
  const safeLabel = escapeXml(label || "NFT").slice(0, 24);
  const mark = escapeXml(String(hash % 9999).padStart(4, "0"));
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
      <rect width="640" height="640" fill="${palette[0]}"/>
      <circle cx="${140 + (hash % 90)}" cy="${150 + (hash % 120)}" r="172" fill="${palette[1]}" opacity="0.84"/>
      <rect x="${250 + (hash % 42)}" y="96" width="300" height="300" rx="42" fill="${palette[2]}" opacity="0.9"/>
      <path d="M0 480 C160 400 250 610 420 500 C500 450 560 420 640 440 L640 640 L0 640 Z" fill="${palette[3]}" opacity="0.9"/>
      <text x="42" y="542" fill="${palette[0]}" font-family="Inter, Arial, sans-serif" font-size="42" font-weight="800">${safeLabel}</text>
      <text x="44" y="590" fill="${palette[0]}" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" opacity="0.72">#${mark}</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function firstPositiveNumber(...values) {
  for (const value of values) {
    const number = Number(value);
    if (Number.isFinite(number) && number > 0) {
      return number;
    }
  }
  return null;
}

function hexToEth(hex) {
  if (!hex || hex === "0x") return 0;
  try {
    return Number(BigInt(hex)) / 1e18;
  } catch {
    return 0;
  }
}

function normalizeTokenId(value) {
  const raw = String(value || "");
  if (raw.startsWith("0x")) {
    try {
      return BigInt(raw).toString(10);
    } catch {
      return raw;
    }
  }
  return raw;
}

function clampRefreshSeconds(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return DEFAULT_SETTINGS.refreshSeconds;
  return Math.max(30, Math.round(number));
}

function isKnownChain(chain) {
  return Boolean(CHAINS[chain]);
}

function createId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function walletKey(chain, address) {
  return `${chain}:${String(address || "").toLowerCase()}`;
}

function shortAddress(address) {
  const value = String(address || "");
  if (value.length <= 14) return value;
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

function shortGoogleId(value) {
  const id = String(value || "");
  if (id.length <= 12) return id;
  return `${id.slice(0, 4)}…${id.slice(-4)}`;
}

function createAvatarDataUrl(value) {
  const label = String(value || "G").trim();
  const initials = label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const hash = hashString(label);
  const colors = [
    ["#1d7f5f", "#e9f8ef"],
    ["#2563eb", "#eef4ff"],
    ["#b87312", "#fff6e5"],
    ["#5b3f8c", "#f4efff"],
  ][hash % 4];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <rect width="96" height="96" rx="48" fill="${colors[1]}"/>
      <text x="48" y="57" text-anchor="middle" fill="${colors[0]}" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="800">${escapeXml(initials || "G")}</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function formatToken(tokenId) {
  const value = String(tokenId || "");
  if (!value) return "NFT";
  if (value.length <= 12) return `#${value}`;
  return `#${value.slice(0, 5)}…${value.slice(-4)}`;
}

function formatInteger(value) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value || 0);
}

function formatUsd(value) {
  if (!Number.isFinite(Number(value)) || Number(value) <= 0) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Number(value) >= 1000 ? 0 : 2,
  }).format(value);
}

function formatNative(value, symbol) {
  const number = Number(value) || 0;
  const digits = number >= 10 ? 2 : 4;
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(number)} ${symbol}`;
}

function formatNativeSummary(nativeByChain) {
  const eth = formatNative(nativeByChain.ethereum || 0, "ETH");
  const sol = formatNative(nativeByChain.solana || 0, "SOL");
  return `${eth} · ${sol}`;
}

function formatDateTime(timestamp) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(timestamp));
}

function sumBy(items, selector) {
  return items.reduce((total, item) => total + selector(item), 0);
}

function emptyState(text) {
  return `<div class="empty-state">${escapeHtml(text)}</div>`;
}

function hashString(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function structuredCloneSafe(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function escapeXml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&apos;",
    };
    return entities[character];
  });
}
