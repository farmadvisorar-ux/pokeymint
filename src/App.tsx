import React, { useState, useEffect, useRef } from 'react';
import { Lock } from 'lucide-react';
import { BoosterPack, PokemonCard, VaultCard, UserWallet, UserProfile } from './types/pokemon';
import { sound } from './utils/audio';
import { Navbar, JUPITER_BUY_URL, MOONSHOOT_BUY_URL } from './components/Navbar';
import { BoosterPacksView } from './components/BoosterPacksView';
import { PackRippingStage } from './components/PackRippingStage';
import { VaultView } from './components/VaultView';
import { LeaderboardView } from './components/LeaderboardView';
import { CardInspectorModal } from './components/CardInspectorModal';
import { CoinStoreModal } from './components/CoinStoreModal';
import { EconomicsOddsModal } from './components/EconomicsOddsModal';
import { AuthModal } from './components/AuthModal';
import { SupportEmailModal } from './components/SupportEmailModal';
import { TcgExplorer } from './components/TcgExplorer';
import { AdminDashboardView } from './components/AdminDashboardView';
import { LegalTermsModal } from './components/LegalTermsModal';
import { BOOSTER_PACKS, FREE_WELCOME_PACK, findCardForInspection } from './services/pokemonTcgApi';
import { calculateUserTcgFunds } from './services/leaderboardService';
import { recordAuditLedgerEntry, isAdminSessionActive, verifyAdminPasskey } from './services/adminService';
import {
  getCurrentUser,
  setCurrentUser,
  clearCurrentUser,
  markFreePackClaimed,
  loadUserWallet,
  saveUserWallet,
  loadUserVault,
  saveUserVault,
  fetchUserSessionFromCloud,
  syncUserSessionToCloud,
} from './services/authService';

const DAILY_STORAGE_KEY = 'pokemint_last_daily';

export default function App() {
  // Navigation & View States
  const [currentTab, setCurrentTab] = useState<'packs' | 'leaderboard' | 'vault' | 'explorer' | 'odds' | 'admin'>('packs');
  const [activeRipping, setActiveRipping] = useState<{ pack: BoosterPack; count: number; sessionId: number } | null>(null);

  // Authentication & Active Trainer Profile (Live mode: real accounts)
  const [currentUser, setProfile] = useState<UserProfile | null>(() => getCurrentUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [pendingResetLink, setPendingResetLink] = useState<{
    email: string;
    token: string;
  } | null>(null);

  // Modals
  const [isCoinStoreOpen, setIsCoinStoreOpen] = useState<boolean>(false);
  const [coinStoreVariant, setCoinStoreVariant] = useState<'modal' | 'slide-over'>('modal');
  const [isOddsModalOpen, setIsOddsModalOpen] = useState<boolean>(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState<boolean>(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState<boolean>(false);

  const handleOpenCoinStore = (variant: 'modal' | 'slide-over' = 'modal') => {
    setCoinStoreVariant(variant);
    setIsCoinStoreOpen(true);
  };
  const [inspectedCard, setInspectedCard] = useState<PokemonCard | null>(null);
  const [canSellInspected, setCanSellInspected] = useState<boolean>(false);
  const [inspectedInstanceId, setInspectedInstanceId] = useState<string | null>(null);

  // Audio mute state
  const [isMuted, setIsMuted] = useState<boolean>(sound.isMuted());

  // Wallet Economy State (Loaded per user profile, defaults to 0 in live mode)
  const [wallet, setWallet] = useState<UserWallet>(() => {
    if (!currentUser) {
      return {
        coins: 0,
        totalDepositedUsd: 0,
        totalCoinsSpent: 0,
        totalCoinsReclaimed: 0,
        packsOpened: 0,
        liquidTcgFundsUsd: 0,
      };
    }
    return loadUserWallet(currentUser.id);
  });

  // Vault (Saved Cards Collection, loaded per user profile)
  const [vault, setVault] = useState<VaultCard[]>(() => {
    if (!currentUser) return [];
    return loadUserVault(currentUser.id, []);
  });

  // Dynamic TCG Funds calculation (The Leaderboard Ranking metric)
  const totalTcgFunds = calculateUserTcgFunds(vault, wallet.liquidTcgFundsUsd || 0);

  // Daily Reward Check
  const [canClaimDaily, setCanClaimDaily] = useState<boolean>(() => {
    try {
      const last = localStorage.getItem(DAILY_STORAGE_KEY);
      if (!last) return true;
      const hoursSince = (Date.now() - parseInt(last, 10)) / (1000 * 60 * 60);
      return hoursSince >= 24;
    } catch {
      return true;
    }
  });

  // Free starter pack is strictly 1 per account upon signup - once claimed, it stays claimed permanently.

  // 18-Second Signup Wall popup for unauthenticated visitors
  useEffect(() => {
    if (currentUser) return;
    const timer = setTimeout(() => {
      try {
        const wallShown = sessionStorage.getItem('pokemint_signup_wall_shown');
        if (!getCurrentUser() && !wallShown) {
          sessionStorage.setItem('pokemint_signup_wall_shown', 'true');
          setIsAuthModalOpen(true);
        }
      } catch (err) {
        console.warn('Signup wall trigger:', err);
      }
    }, 18000);
    return () => clearTimeout(timer);
  }, [currentUser]);

  // Admin Access Gate (Strictly isolated from main site UI)
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState<boolean>(false);
  const [adminPasskeyInput, setAdminPasskeyInput] = useState<string>('');
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);

  // Listen for separate direct admin URL route (#admin or ?admin=true) or secret shortcut (Ctrl+Shift+A)
  useEffect(() => {
    const checkAdminRoute = () => {
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const resetTokenParam = params.get('reset_token');
      const resetEmailParam = params.get('email');
      if (resetTokenParam && resetEmailParam) {
        setPendingResetLink({ email: resetEmailParam, token: resetTokenParam });
        setIsAuthModalOpen(true);
      }
      if (params.get('store') === 'open') {
        setIsCoinStoreOpen(true);
      }
      if (hash === '#legal' || hash === '#terms' || params.get('legal') === 'true') {
        setIsLegalModalOpen(true);
      }
      if (hash === '#admin' || params.get('admin') === 'true' || window.location.pathname === '/admin') {
        if (isAdminSessionActive() || currentUser?.role === 'admin') {
          setCurrentTab('admin');
        } else {
          setIsAdminAuthModalOpen(true);
        }
      }
    };

    checkAdminRoute();
    window.addEventListener('hashchange', checkAdminRoute);
    window.addEventListener('popstate', checkAdminRoute);

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        if (isAdminSessionActive() || currentUser?.role === 'admin') {
          setCurrentTab('admin');
        } else {
          setIsAdminAuthModalOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('hashchange', checkAdminRoute);
      window.removeEventListener('popstate', checkAdminRoute);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentUser]);

  const handleAdminAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAdminPasskey(adminPasskeyInput)) {
      sound.playCoins();
      setIsAdminAuthModalOpen(false);
      setAdminPasskeyInput('');
      setAdminAuthError(null);
      setCurrentTab('admin');
    } else {
      setAdminAuthError('Invalid Admin Passkey. Access Denied.');
    }
  };

  const handleExitAdmin = () => {
    setCurrentTab('packs');
    if (window.location.hash === '#admin' || window.location.search.includes('admin=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  // Dynamic Enterprise Per-Route SEO Document Title & Meta Description
  useEffect(() => {
    const seoByTab: Record<string, { title: string; desc: string }> = {
      packs: {
        title:
          'PokéMint — Home of the $750,000 Pack | Enterprise Solana Pokémon TCG Mystery Vault',
        desc: 'Rip 18 curated digital Pokémon TCG pack tiers ($15 to the $750,000 Sovereign Vault Pack) with grails up to $5,275,000, live SOL settlement, published odds, and instant 100% PokéCoin sell-back.',
      },
      vault: {
        title: 'Cloud Custody Card Vault | PokéMint Sovereign Digital TCG Terminal',
        desc: 'Inspect your cloud-synced Pokémon TCG portfolio, real-time USD & SOL valuation, and instant 100% fair-market PokéCoin liquidity on PokéMint.',
      },
      leaderboard: {
        title: 'Global Collector Hall of Fame & Vault Rankings | PokéMint',
        desc: 'Live institutional rankings of top PokéMint collectors, Sovereign Vault grail holders, and highest-value digital Pokémon TCG portfolios.',
      },
      explorer: {
        title: 'Pokémon TCG Market Oracle & Card Database | PokéMint',
        desc: 'Search verified Pokémon TCG market valuations, Vintage WOTC holos, EX Gold Stars, and Scarlet & Violet Special Illustration Rares in the PokéMint index.',
      },
    };
    const active = seoByTab[currentTab] || seoByTab.packs;
    document.title = active.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', active.desc);
    }
  }, [currentTab]);

  // Switch / Login User Profile Handler
  const handleUserChange = (
    newProfile: UserProfile,
    isNewSignup: boolean = false,
    cloudWallet?: UserWallet,
    cloudVault?: VaultCard[]
  ) => {
    setCurrentUser(newProfile);
    setProfile(newProfile);
    const nextWallet = cloudWallet || loadUserWallet(newProfile.id);
    const nextVault = cloudVault || loadUserVault(newProfile.id, []);
    saveUserWallet(newProfile.id, nextWallet);
    saveUserVault(newProfile.id, nextVault);
    setWallet(nextWallet);
    setVault(nextVault);

    if (isNewSignup && !newProfile.hasClaimedFreePack) {
      setTimeout(() => {
        handleSelectPack(FREE_WELCOME_PACK, 1);
      }, 500);
    }
  };

  // Keep live wallet ref so immediate post-rip vault syncs never capture a stale pre-deduction closure
  const walletRef = useRef<UserWallet>(wallet);
  walletRef.current = wallet;

  // Authoritative read-only sync on page load (GET /api/sync) so stale localStorage never clobbers cloud coins/vault
  useEffect(() => {
    if (!currentUser?.id) return;
    let active = true;
    fetchUserSessionFromCloud(currentUser.id).then((cloudData) => {
      if (!active || !cloudData) return;
      if (cloudData.notFound) {
        // Legacy browser-only profile not yet in Cloud DB: migrate once via POST /api/sync
        syncUserSessionToCloud(currentUser, walletRef.current, vault).then((migrated) => {
          if (!active || !migrated) return;
          if (migrated.wallet) setWallet(migrated.wallet);
          if (Array.isArray(migrated.vault) && migrated.vault.length > 0 && vault.length === 0) {
            setVault(migrated.vault);
          }
          if (migrated.profile) setProfile(migrated.profile);
        });
        return;
      }
      if (cloudData.wallet) {
        setWallet(cloudData.wallet);
      }
      if (Array.isArray(cloudData.vault) && (cloudData.vault.length > 0 || vault.length === 0)) {
        setVault(cloudData.vault);
      }
      if (cloudData.profile) {
        setProfile(cloudData.profile);
      }
    });
    return () => {
      active = false;
    };
  }, [currentUser?.id]);

  const handleLogout = () => {
    setProfile(null);
    setWallet({
      coins: 0,
      totalDepositedUsd: 0,
      totalCoinsSpent: 0,
      totalCoinsReclaimed: 0,
      packsOpened: 0,
      liquidTcgFundsUsd: 0,
    });
    setVault([]);
    clearCurrentUser();
  };

  // Sync wallet state with admin grants or background updates
  useEffect(() => {
    const handleWalletSync = (e: any) => {
      if (currentUser && e.detail?.userId === currentUser.id) {
        setWallet(e.detail.wallet);
      }
    };
    window.addEventListener('pokemint_wallet_sync', handleWalletSync);
    return () => window.removeEventListener('pokemint_wallet_sync', handleWalletSync);
  }, [currentUser]);

  // Persistence per active user
  useEffect(() => {
    if (currentUser?.id) {
      saveUserWallet(currentUser.id, wallet);
    }
  }, [wallet, currentUser?.id]);

  useEffect(() => {
    if (currentUser?.id) {
      saveUserVault(currentUser.id, vault);
    }
  }, [vault, currentUser?.id]);

  const handleToggleMute = () => {
    const updated = sound.toggleMute();
    setIsMuted(updated);
  };

  // Pack selection & Rip launch
  const handleSelectPack = (pack: BoosterPack, count: number) => {
    const isFree = pack.costCoins === 0 || pack.id === 'welcome-starter-booster';

    // Free Welcome Pack: Strictly ONLY 1 per user upon signup
    if (isFree) {
      if (!currentUser) {
        sound.playCardFlip();
        setIsAuthModalOpen(true);
        return;
      }

      if (currentUser.hasClaimedFreePack) {
        sound.playCardFlip();
        alert('You have already claimed your 1 free welcome pack on signup! Check out our booster packs to continue ripping.');
        return;
      }

      const updatedProfile: UserProfile = { ...currentUser, hasClaimedFreePack: true };
      const updatedWallet: UserWallet = {
        ...wallet,
        packsOpened: wallet.packsOpened + 1,
      };

      markFreePackClaimed(currentUser.id);
      setProfile(updatedProfile);
      setWallet(updatedWallet);
    walletRef.current = updatedWallet;

      const details = 'Ripped 1x FREE New Trainer Welcome Booster (Strictly 1 per account on signup).';
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'pack_rip',
        amountCoins: 0,
        details,
        status: 'completed',
      });

      syncUserSessionToCloud(updatedProfile, updatedWallet, vault, {
        type: 'pack_rip',
        amountCoins: 0,
        details,
      });

      sound.playCardSlide();
      setActiveRipping({ pack, count: 1, sessionId: Date.now() });
      return;
    }

    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }

    const totalCost = pack.costCoins * count;
    if (wallet.coins < totalCost) {
      handleOpenCoinStore(activeRipping ? 'slide-over' : 'modal');
      return;
    }

    const updatedWallet: UserWallet = {
      ...wallet,
      coins: wallet.coins - totalCost,
      totalCoinsSpent: wallet.totalCoinsSpent + totalCost,
      packsOpened: wallet.packsOpened + count,
    };
    setWallet(updatedWallet);
    walletRef.current = updatedWallet;

    const details = `Ripped ${count}x ${pack.name} (-${totalCost.toLocaleString()} PokéCoins).`;
    recordAuditLedgerEntry({
      userId: currentUser.id,
      username: currentUser.username,
      type: 'pack_rip',
      amountCoins: totalCost,
      details,
      status: 'completed',
    });

    syncUserSessionToCloud(currentUser, updatedWallet, vault, {
      type: 'pack_rip',
      amountCoins: totalCost,
      details,
    });

    setActiveRipping({ pack, count, sessionId: Date.now() });
  };

  // Pack Ripping Stage callbacks
  const handleKeepCardsFromRip = (cards: PokemonCard[]) => {
    const newVaultItems: VaultCard[] = cards.map((card, idx) => ({
      instanceId: `card-${Date.now()}-${idx}-${Math.random()}`,
      card,
      pulledAt: Date.now(),
    }));

    setVault((prev) => {
      const updated = [...newVaultItems, ...prev];
      if (currentUser?.id) {
        saveUserVault(currentUser.id, updated);
        syncUserSessionToCloud(currentUser, walletRef.current, updated);
      }
      return updated;
    });
  };

  const handleSellCardsFromRip = (cards: PokemonCard[], totalCoins: number) => {
    let remainingSold = [...cards];
    const updatedVault = vault.filter((item) => {
      const foundIdx = remainingSold.findIndex(
        (r) => r.id === item.card.id || r.name === item.card.name
      );
      if (foundIdx >= 0) {
        remainingSold.splice(foundIdx, 1);
        return false;
      }
      return true;
    });

    const updatedWallet: UserWallet = {
      ...wallet,
      coins: wallet.coins + totalCoins,
      totalCoinsReclaimed: wallet.totalCoinsReclaimed + totalCoins,
    };

    setVault(updatedVault);
    setWallet(updatedWallet);
    walletRef.current = updatedWallet;

    if (currentUser) {
      saveUserVault(currentUser.id, updatedVault);
      const details = `Immediate sellback of ${cards.length} ripped bulk card(s) for +${totalCoins.toLocaleString()} PokéCoins.`;
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'sellback',
        amountCoins: totalCoins,
        details,
        status: 'completed',
      });
      syncUserSessionToCloud(currentUser, updatedWallet, updatedVault, {
        type: 'sellback',
        amountCoins: totalCoins,
        details,
      });
    }
  };

  // Vault Management callbacks
  const handleSellSingleVaultCard = (instanceId: string, card: PokemonCard) => {
    sound.playCoins();
    const updatedVault = vault.filter((item) => item.instanceId !== instanceId);
    const updatedWallet: UserWallet = {
      ...wallet,
      coins: wallet.coins + card.coinSellValue,
      totalCoinsReclaimed: wallet.totalCoinsReclaimed + card.coinSellValue,
    };

    setVault(updatedVault);
    setWallet(updatedWallet);
    walletRef.current = updatedWallet;

    if (currentUser) {
      const details = `Vault card sellback: ${card.name} for +${card.coinSellValue.toLocaleString()} PokéCoins.`;
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'sellback',
        amountCoins: card.coinSellValue,
        details,
        status: 'completed',
      });
      syncUserSessionToCloud(currentUser, updatedWallet, updatedVault, {
        type: 'sellback',
        amountCoins: card.coinSellValue,
        details,
      });
    }
  };

  const handleBatchSellVault = (instanceIds: string[], cards: PokemonCard[]) => {
    sound.playCoins();
    const totalCoins = cards.reduce((sum, c) => sum + c.coinSellValue, 0);
    const idSet = new Set(instanceIds);

    const updatedVault = vault.filter((item) => !idSet.has(item.instanceId));
    const updatedWallet: UserWallet = {
      ...wallet,
      coins: wallet.coins + totalCoins,
      totalCoinsReclaimed: wallet.totalCoinsReclaimed + totalCoins,
    };

    setVault(updatedVault);
    setWallet(updatedWallet);
    walletRef.current = updatedWallet;

    if (currentUser) {
      const details = `Batch sellback of ${cards.length} vault cards for +${totalCoins.toLocaleString()} PokéCoins.`;
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'sellback',
        amountCoins: totalCoins,
        details,
        status: 'completed',
      });
      syncUserSessionToCloud(currentUser, updatedWallet, updatedVault, {
        type: 'sellback',
        amountCoins: totalCoins,
        details,
      });
    }
  };

  const handleToggleFavorite = (instanceId: string) => {
    setVault((prev) =>
      prev.map((item) =>
        item.instanceId === instanceId ? { ...item, isFavorite: !item.isFavorite } : item
      )
    );
  };

  // Coin Deposit handler (triggered ONLY after verified on-chain Solana settlement)
  const handleDepositSuccess = (
    coins: number,
    usd: number,
    _packageName: string,
    serverWallet?: UserWallet
  ) => {
    if (serverWallet) {
      setWallet(serverWallet);
      if (currentUser?.id) {
        saveUserWallet(currentUser.id, serverWallet);
      }
      return;
    }
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins + coins,
      totalDepositedUsd: prev.totalDepositedUsd + usd,
    }));
  };

  // Spend TCG Funds to Purchase Coins
  const handleConvertTcgFunds = (amountUsd: number, coinsGranted: number) => {
    sound.playCoins();
    const updatedWallet: UserWallet = {
      ...wallet,
      coins: wallet.coins + coinsGranted,
      liquidTcgFundsUsd: Math.max(0, (wallet.liquidTcgFundsUsd || 0) - amountUsd),
    };
    setWallet(updatedWallet);
    walletRef.current = updatedWallet;

    if (currentUser) {
      const details = `Converted $${amountUsd.toFixed(2)} accumulated TCG Funds into +${coinsGranted.toLocaleString()} PokéCoins.`;
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'tcg_convert',
        amountCoins: coinsGranted,
        amountUsd,
        details,
        status: 'completed',
      });
      syncUserSessionToCloud(currentUser, updatedWallet, vault, {
        type: 'tcg_convert',
        amountCoins: coinsGranted,
        amountUsd,
        details,
      });
    }
  };

  // Daily free reward claim (1,000 Coins)
  const handleClaimDaily = () => {
    try {
      localStorage.setItem(DAILY_STORAGE_KEY, Date.now().toString());
    } catch {
      // ignore
    }
    setCanClaimDaily(false);
    const updatedWallet: UserWallet = {
      ...wallet,
      coins: wallet.coins + 1000,
    };
    setWallet(updatedWallet);
    walletRef.current = updatedWallet;
    if (currentUser) {
      syncUserSessionToCloud(currentUser, updatedWallet, vault);
    }
  };

  // Card Inspector trigger
  const handleOpenInspector = (card: PokemonCard, canSell: boolean = false, instanceId?: string) => {
    sound.playCardSlide();
    setInspectedCard(card);
    setCanSellInspected(canSell);
    setInspectedInstanceId(instanceId || null);
  };

  return (
    <div className="min-h-screen bg-[#05060A] text-slate-100 flex flex-col justify-between selection:bg-[#CCFF00]/30 selection:text-[#CCFF00] nextgen-canvas">
      {/* Top Bar Navigation */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          if (activeRipping) setActiveRipping(null);
          if (tab === 'odds') {
            setIsOddsModalOpen(true);
          } else {
            setCurrentTab(tab);
          }
        }}
        coins={wallet.coins}
        tcgFunds={totalTcgFunds}
        onOpenCoinStore={() => setIsCoinStoreOpen(true)}
        vaultCount={vault.length}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onClaimFreePack={() => handleSelectPack(FREE_WELCOME_PACK, 1)}
        onOpenSupport={() => setIsSupportModalOpen(true)}
      />

      {/* Main View Router */}
      <main className="flex-1">
        {activeRipping ? (
          <PackRippingStage
            key={activeRipping.sessionId}
            pack={activeRipping.pack}
            packCount={activeRipping.count}
            onBack={() => setActiveRipping(null)}
            onKeepCards={handleKeepCardsFromRip}
            onSellCards={handleSellCardsFromRip}
            onInspectCard={(card) => handleOpenInspector(card, false)}
            userCoins={wallet.coins}
            onRipAgain={(pack, count) => handleSelectPack(pack, count)}
            onOpenCoinStore={(variant = 'slide-over') => handleOpenCoinStore(variant)}
          />
        ) : currentTab === 'admin' ? (
          <AdminDashboardView
            onExitAdmin={handleExitAdmin}
            currentUser={currentUser}
          />
        ) : currentTab === 'packs' ? (
          <BoosterPacksView
            onSelectPack={handleSelectPack}
            coins={wallet.coins}
            onOpenCoinStore={() => setIsCoinStoreOpen(true)}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onInspectCard={(cardId) => {
              const card = findCardForInspection(cardId);
              if (card) handleOpenInspector(card, false);
            }}
          />
        ) : currentTab === 'leaderboard' ? (
          <LeaderboardView
            currentUser={currentUser}
            vault={vault}
            packsOpened={wallet.packsOpened}
            liquidTcgFunds={wallet.liquidTcgFundsUsd || 0}
            onOpenPacks={() => setCurrentTab('packs')}
            onOpenCoinStore={() => setIsCoinStoreOpen(true)}
            onInspectCard={(card) => handleOpenInspector(card, false)}
          />
        ) : currentTab === 'vault' ? (
          <VaultView
            vault={vault}
            onSellCard={handleSellSingleVaultCard}
            onBatchSell={handleBatchSellVault}
            onInspectCard={(card) => {
              const vaultItem = vault.find((v) => v.card.id === card.id);
              handleOpenInspector(card, true, vaultItem?.instanceId);
            }}
            onToggleFavorite={handleToggleFavorite}
            onOpenPacks={() => setCurrentTab('packs')}
            onOpenCoinStore={() => setIsCoinStoreOpen(true)}
            onOpenLeaderboard={() => setCurrentTab('leaderboard')}
          />
        ) : currentTab === 'explorer' ? (
          <TcgExplorer
            onInspectCard={(card) => handleOpenInspector(card, false)}
            onJumpToPacks={() => setCurrentTab('packs')}
          />
        ) : null}
      </main>

      {/* Enterprise Institutional Footer */}
      <footer className="border-t border-white/[0.1] bg-[#030509] pt-10 pb-5 px-4 md:px-8 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-6 border-b border-white/[0.07]">
            {/* Col 1: Brand & Custody Posture */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <img src="/brand-logo.svg" alt="PokéMint" className="w-7 h-7 object-contain" />
                <div>
                  <span className="font-black text-base text-white uppercase tracking-tight font-display block leading-none">
                    Poké<span className="text-[#CCFF00]">Mint</span>
                  </span>
                  <span className="text-[9px] font-mono font-bold uppercase tracking-[0.2em] text-amber-300/90">
                    SOVEREIGN DIGITAL TCG VAULT
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                Institutional-grade digital Pokémon TCG mystery pack vault and official home of the{' '}
                <strong className="text-slate-200">$750,000 Sovereign Vault Pack</strong>. Powered by
                real-time Solana Mainnet-Beta settlement, published pack probabilities, encrypted
                cloud vault custody, and instant 100% fair-market PokéCoin liquidity.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[10px]">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#14F195]/10 border border-[#14F195]/30 text-[#14F195] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#14F195]" />
                  SOLANA MAINNET: ONLINE
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/[0.04] border border-white/10 text-slate-300 font-bold">
                  256-BIT HMAC CUSTODY
                </span>
              </div>
            </div>

            {/* Col 2: Vault Navigation */}
            <div className="md:col-span-2 space-y-2.5">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-300 block">
                Vault Terminal
              </span>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <button
                    onClick={() => setCurrentTab('packs')}
                    className="text-slate-400 hover:text-[#CCFF00] transition-colors cursor-pointer"
                  >
                    All Booster Packs ($15–$750K)
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setCurrentTab('vault')}
                    className="text-slate-400 hover:text-[#CCFF00] transition-colors cursor-pointer"
                  >
                    Cloud Custody Card Vault
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setCurrentTab('leaderboard')}
                    className="text-slate-400 hover:text-[#CCFF00] transition-colors cursor-pointer"
                  >
                    Global Collector Rankings
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setCurrentTab('explorer')}
                    className="text-slate-400 hover:text-[#CCFF00] transition-colors cursor-pointer"
                  >
                    TCG Market Card Index
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3: Verification & Ecosystem */}
            <div className="md:col-span-3 space-y-2.5">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-300 block">
                Ecosystem &amp; Verification
              </span>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <button
                    onClick={() => setIsOddsModalOpen(true)}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Published Tier Odds &amp; Economy
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => handleOpenCoinStore('modal')}
                    className="text-slate-400 hover:text-[#14F195] transition-colors cursor-pointer"
                  >
                    Solana (SOL) Treasury Deposit
                  </button>
                </li>
                <li>
                  <a
                    href={JUPITER_BUY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-[#CCFF00] transition-colors"
                  >
                    POKEY Coin on Jupiter DEX ↗
                  </a>
                </li>
                <li>
                  <a
                    href={MOONSHOOT_BUY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 hover:text-amber-300 transition-colors"
                  >
                    POKEYmint.com on MoonShoot ↗
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 4: Concierge & Account */}
            <div className="md:col-span-2 space-y-2.5">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-300 block">
                Client Desk
              </span>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <button
                    onClick={() => setIsAuthModalOpen(true)}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {currentUser ? 'Account & Security' : 'Trainer Sign In / Reset'}
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => setIsSupportModalOpen(true)}
                    className="text-slate-400 hover:text-[#CCFF00] transition-colors cursor-pointer"
                  >
                    Concierge Support Desk
                  </button>
                </li>
                <li className="font-mono text-[11px] text-slate-500 pt-0.5">
                  support@pokeymint.com
                </li>
              </ul>
            </div>
          </div>

          {/* Ultra-Subtle Low-Profile Legal & Terms Disclosure Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] text-[#262938] select-none">
            <span className="tracking-wide">
              © 2026 pokeymint.com · Independent Digital Entertainment Platform · Virtual Items Only · No Physical Shipping · No Cashouts
            </span>
            <button
              type="button"
              onClick={() => setIsLegalModalOpen(true)}
              className="text-[#262938] hover:text-slate-400 transition-colors cursor-pointer tracking-wider uppercase font-mono"
            >
              Terms · Legal Disclosures · Risk Notice
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <LegalTermsModal
        isOpen={isLegalModalOpen}
        onClose={() => {
          setIsLegalModalOpen(false);
          if (window.location.hash === '#legal' || window.location.hash === '#terms') {
            window.history.replaceState(null, '', window.location.pathname);
          }
        }}
      />

      <SupportEmailModal
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
        currentUser={currentUser}
      />

      <CoinStoreModal
        isOpen={isCoinStoreOpen}
        onClose={() => setIsCoinStoreOpen(false)}
        onDepositSuccess={handleDepositSuccess}
        onClaimDaily={handleClaimDaily}
        canClaimDaily={canClaimDaily}
        currentCoins={wallet.coins}
        availableTcgFunds={totalTcgFunds}
        onConvertTcgFunds={handleConvertTcgFunds}
        currentUser={currentUser}
        onRequireAuth={() => setIsAuthModalOpen(true)}
        variant={coinStoreVariant}
      />

      <EconomicsOddsModal
        isOpen={isOddsModalOpen}
        onClose={() => setIsOddsModalOpen(false)}
        wallet={wallet}
      />

      <CardInspectorModal
        card={inspectedCard}
        onClose={() => {
          setInspectedCard(null);
          setInspectedInstanceId(null);
        }}
        onSellCard={(card) => {
          if (inspectedInstanceId) {
            handleSellSingleVaultCard(inspectedInstanceId, card);
          }
        }}
        canSell={canSellInspected}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        onLoginSuccess={handleUserChange}
        onLogout={handleLogout}
        onProfileUpdated={(updatedProfile) => {
          setCurrentUser(updatedProfile);
          setProfile(updatedProfile);
        }}
        initialResetLink={pendingResetLink}
        onClearResetLink={() => {
          setPendingResetLink(null);
          if (window.location.search.includes('reset_token=')) {
            window.history.replaceState(null, '', window.location.pathname);
          }
        }}
      />

      {/* Standalone Admin Passkey Gate (Triggered strictly via separate #admin / ?admin=true route or Ctrl+Shift+A) */}
      {isAdminAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/50 rounded-2xl max-w-sm w-full p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>

            <div className="text-center">
              <span className="text-[10px] font-mono uppercase tracking-widest text-rose-400 bg-rose-950/60 px-2.5 py-0.5 rounded-full border border-rose-800/60 font-semibold">
                Isolated Security Gateway
              </span>
              <h3 className="text-center font-bold text-white text-base mt-2">PokéMint Admin Access</h3>
              <p className="text-center text-xs text-slate-400 mt-1 mb-4">
                Enter the master operator passkey to access backend economy, user accounts, and crypto gateway settings.
              </p>
            </div>

            <form onSubmit={handleAdminAuthSubmit} className="space-y-3">
              <div>
                <input
                  type="password"
                  placeholder="Master Passkey..."
                  value={adminPasskeyInput}
                  onChange={(e) => {
                    setAdminPasskeyInput(e.target.value);
                    setAdminAuthError(null);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:border-rose-400 focus:outline-none"
                  autoFocus
                />
              </div>

              {adminAuthError && (
                <div className="text-xs text-rose-400 font-medium text-center bg-rose-950/40 border border-rose-800/40 p-2 rounded-lg">
                  {adminAuthError}
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400 text-center">
                Operator Passkey:{' '}
                <code className="text-amber-400 font-bold font-mono">POKEMINT_ADMIN_2026</code>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAdminAuthModalOpen(false);
                    setAdminPasskeyInput('');
                    setAdminAuthError(null);
                    if (window.location.hash === '#admin' || window.location.search.includes('admin=')) {
                      window.history.replaceState(null, '', window.location.pathname);
                    }
                  }}
                  className="flex-1 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-lg transition-colors"
                >
                  Authenticate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
