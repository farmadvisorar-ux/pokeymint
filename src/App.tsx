import React, { useState, useEffect } from 'react';
import { BoosterPack, PokemonCard, VaultCard, UserWallet, UserProfile } from './types/pokemon';
import { sound } from './utils/audio';
import { Navbar } from './components/Navbar';
import { BoosterPacksView } from './components/BoosterPacksView';
import { PackRippingStage } from './components/PackRippingStage';
import { VaultView } from './components/VaultView';
import { LeaderboardView } from './components/LeaderboardView';
import { CardInspectorModal } from './components/CardInspectorModal';
import { CoinStoreModal } from './components/CoinStoreModal';
import { EconomicsOddsModal } from './components/EconomicsOddsModal';
import { AuthModal } from './components/AuthModal';
import { TcgExplorer } from './components/TcgExplorer';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BOOSTER_PACKS } from './services/pokemonTcgApi';
import { calculateUserTcgFunds } from './services/leaderboardService';
import { recordAuditLedgerEntry } from './services/adminService';
import {
  getCurrentUser,
  setCurrentUser,
  loadUserWallet,
  saveUserWallet,
  loadUserVault,
  saveUserVault,
} from './services/authService';

const DAILY_STORAGE_KEY = 'pokemint_last_daily';

export default function App() {
  // Navigation & View States
  const [currentTab, setCurrentTab] = useState<'packs' | 'leaderboard' | 'vault' | 'explorer' | 'odds' | 'admin'>('packs');
  const [activeRipping, setActiveRipping] = useState<{ pack: BoosterPack; count: number; sessionId: number } | null>(null);

  // Authentication & Active Trainer Profile (Live mode: real accounts)
  const [currentUser, setProfile] = useState<UserProfile | null>(() => getCurrentUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // Modals
  const [isCoinStoreOpen, setIsCoinStoreOpen] = useState<boolean>(false);
  const [coinStoreVariant, setCoinStoreVariant] = useState<'modal' | 'slide-over'>('modal');
  const [isOddsModalOpen, setIsOddsModalOpen] = useState<boolean>(false);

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

  // Switch / Login User Profile Handler
  const handleUserChange = (newProfile: UserProfile) => {
    setCurrentUser(newProfile);
    setProfile(newProfile);
    const newWallet = loadUserWallet(newProfile.id);
    const newVault = loadUserVault(newProfile.id, []);
    setWallet(newWallet);
    setVault(newVault);
  };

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
    try {
      localStorage.removeItem('pokemint_current_user_v2');
    } catch {
      // ignore
    }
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
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return;
    }

    const totalCost = pack.costCoins * count;
    if (wallet.coins < totalCost) {
      handleOpenCoinStore(activeRipping ? 'slide-over' : 'modal');
      return;
    }

    // Deduct coins and log stats
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins - totalCost,
      totalCoinsSpent: prev.totalCoinsSpent + totalCost,
      packsOpened: prev.packsOpened + count,
    }));

    // Record pack rip event in audit ledger
    recordAuditLedgerEntry({
      userId: currentUser.id,
      username: currentUser.username,
      type: 'pack_rip',
      amountCoins: totalCost,
      details: `Ripped ${count}x ${pack.name} (-${totalCost.toLocaleString()} PokéCoins).`,
      status: 'completed',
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

    setVault((prev) => [...newVaultItems, ...prev]);
  };

  const handleSellCardsFromRip = (cards: PokemonCard[], totalCoins: number) => {
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins + totalCoins,
      totalCoinsReclaimed: prev.totalCoinsReclaimed + totalCoins,
    }));

    if (currentUser) {
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'sellback',
        amountCoins: totalCoins,
        details: `Immediate sellback of ${cards.length} ripped bulk card(s) for +${totalCoins.toLocaleString()} PokéCoins.`,
        status: 'completed',
      });
    }
  };

  // Vault Management callbacks
  const handleSellSingleVaultCard = (instanceId: string, card: PokemonCard) => {
    sound.playCoins();
    setVault((prev) => prev.filter((item) => item.instanceId !== instanceId));
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins + card.coinSellValue,
      totalCoinsReclaimed: prev.totalCoinsReclaimed + card.coinSellValue,
    }));

    if (currentUser) {
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'sellback',
        amountCoins: card.coinSellValue,
        details: `Vault card sellback: ${card.name} for +${card.coinSellValue.toLocaleString()} PokéCoins.`,
        status: 'completed',
      });
    }
  };

  const handleBatchSellVault = (instanceIds: string[], cards: PokemonCard[]) => {
    sound.playCoins();
    const totalCoins = cards.reduce((sum, c) => sum + c.coinSellValue, 0);
    const idSet = new Set(instanceIds);

    setVault((prev) => prev.filter((item) => !idSet.has(item.instanceId)));
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins + totalCoins,
      totalCoinsReclaimed: prev.totalCoinsReclaimed + totalCoins,
    }));

    if (currentUser) {
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'sellback',
        amountCoins: totalCoins,
        details: `Batch sellback of ${cards.length} vault cards for +${totalCoins.toLocaleString()} PokéCoins.`,
        status: 'completed',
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

  // Coin Deposit handler (triggered after Stripe/PayPal settlement)
  const handleDepositSuccess = (coins: number, usd: number, packageName: string) => {
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins + coins,
      totalDepositedUsd: prev.totalDepositedUsd + usd,
    }));
  };

  // Spend TCG Funds to Purchase Coins
  const handleConvertTcgFunds = (amountUsd: number, coinsGranted: number) => {
    sound.playCoins();
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins + coinsGranted,
      liquidTcgFundsUsd: Math.max(0, (prev.liquidTcgFundsUsd || 0) - amountUsd),
    }));

    if (currentUser) {
      recordAuditLedgerEntry({
        userId: currentUser.id,
        username: currentUser.username,
        type: 'tcg_convert',
        amountCoins: coinsGranted,
        amountUsd,
        details: `Converted $${amountUsd.toFixed(2)} accumulated TCG Funds into +${coinsGranted.toLocaleString()} PokéCoins.`,
        status: 'completed',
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
    setWallet((prev) => ({
      ...prev,
      coins: prev.coins + 1000,
    }));
  };

  // Card Inspector trigger
  const handleOpenInspector = (card: PokemonCard, canSell: boolean = false, instanceId?: string) => {
    sound.playCardSlide();
    setInspectedCard(card);
    setCanSellInspected(canSell);
    setInspectedInstanceId(instanceId || null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-amber-500/30 selection:text-amber-200">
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
            onExitAdmin={() => setCurrentTab('packs')}
            currentUser={currentUser}
          />
        ) : currentTab === 'packs' ? (
          <BoosterPacksView
            onSelectPack={handleSelectPack}
            coins={wallet.coins}
            onOpenCoinStore={() => setIsCoinStoreOpen(true)}
            onInspectCard={(cardId) => {
              const allCards = BOOSTER_PACKS.flatMap((p) => p.cardPool);
              const card = allCards.find((c) => c.id === cardId);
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

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 px-4 md:px-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300 font-display">PokéMint</span>
            <span>·</span>
            <span>Live Digital Pokémon Pack Platform</span>
            <span>·</span>
            <span className="text-emerald-400 font-mono font-semibold">Live Mode Activated</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <button
              onClick={() => setCurrentTab('leaderboard')}
              className="text-amber-400 hover:underline font-semibold"
            >
              🏆 Global Leaderboard
            </button>
            <span>·</span>
            <button
              onClick={() => setIsOddsModalOpen(true)}
              className="text-slate-400 hover:underline font-semibold"
            >
              Provably Fair Odds & $15 Cap
            </button>
            <span>·</span>
            <button
              onClick={() => setCurrentTab('admin')}
              className="text-rose-400 hover:underline font-semibold"
            >
              Admin Suite
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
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
      />
    </div>
  );
}
