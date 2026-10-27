import React from 'react';
import { LeaderboardTrainer, UserProfile, VaultCard } from '../types/pokemon';
import { getLeaderboard, getUserRankStats } from '../services/leaderboardService';
import { Trophy, Crown, Flame, ArrowUpRight, Coins, Sparkles, Shield, User, Zap } from 'lucide-react';
import { sound } from '../utils/audio';

interface LeaderboardViewProps {
  currentUser: UserProfile | null;
  vault: VaultCard[];
  packsOpened: number;
  liquidTcgFunds?: number;
  onOpenPacks: () => void;
  onOpenCoinStore: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  currentUser,
  vault,
  packsOpened,
  liquidTcgFunds = 0,
  onOpenPacks,
  onOpenCoinStore,
}) => {
  const leaderboard = getLeaderboard(currentUser, vault, packsOpened, liquidTcgFunds);
  const userRankStats = getUserRankStats(currentUser, vault, packsOpened, liquidTcgFunds);

  const top1 = leaderboard[0];
  const top2 = leaderboard[1];
  const top3 = leaderboard[2];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-8 pb-24">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <Trophy className="w-4 h-4" />
            <span>GLOBAL TRAINER RANKINGS · POKÉMINT PREMIER LEAGUE</span>
          </div>
          <h1 className="text-2xl md:text-4xl font-black text-white font-display mt-0.5">
            TCG Funds Leaderboard
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Trainers compete for the #1 spot based on total <strong className="text-emerald-400">TCG Funds & Portfolio Value</strong> accumulated from digital pack rips. Rip packs, build your collection value, and climb to the top of the world.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              sound.playCardSlide();
              onOpenPacks();
            }}
            className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs shadow-lg transition-transform active:scale-95 whitespace-nowrap"
          >
            <Flame className="w-4 h-4 fill-current" />
            <span>Rip Packs to Climb #1</span>
          </button>
        </div>
      </div>

      {/* Your Rank Active Standings Banner */}
      <div className="p-4 md:p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-emerald-500/10 border-2 border-amber-500/40 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-500 p-0.5 shadow-lg shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold text-slate-400 leading-tight">RANK</span>
              <span className="text-xl font-black text-amber-400 font-mono leading-none">
                #{userRankStats.currentRank}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                {currentUser ? currentUser.username : 'Guest Player (Login to Rank)'}
              </span>
              {currentUser && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700">
                  {currentUser.id}
                </span>
              )}
              {userRankStats.isFirstPlace && (
                <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                  <Crown className="w-3 h-3 fill-current" />
                  REIGNING CHAMPION
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-400">
                Your TCG Funds:{' '}
                <strong className="text-emerald-400 font-mono font-bold text-sm">
                  ${userRankStats.userTcgFunds.toFixed(2)} USD
                </strong>
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400 font-mono">{vault.length} Cards Owned</span>
            </div>
          </div>
        </div>

        {/* Motivational Gap Tracker */}
        <div className="flex items-center gap-3 self-end md:self-auto">
          {!userRankStats.isFirstPlace && userRankStats.nextCompetitor && (
            <div className="text-left md:text-right text-xs">
              <span className="text-slate-400 block text-[11px]">
                Gap to #{userRankStats.currentRank - 1} ({userRankStats.nextCompetitor.username}):
              </span>
              <span className="font-mono text-amber-300 font-bold text-sm">
                +${userRankStats.gapUsd.toFixed(2)} TCG Funds needed
              </span>
            </div>
          )}

          <button
            onClick={onOpenPacks}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all active:scale-95"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Overtake Next Rank</span>
          </button>
        </div>
      </div>

      {/* PODIUM TOP 3 SHOWCASE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 pt-4 items-end">
        {/* Rank #2 Silver */}
        {top2 && (
          <div className="order-2 md:order-1 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex flex-col items-center text-center space-y-3 relative hover:border-slate-700 transition-all">
            <div className="w-12 h-12 rounded-xl bg-slate-700/50 border border-slate-600 flex items-center justify-center text-slate-300 font-black text-xl shadow-md">
              #2
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                {top2.badge || 'Contender'}
              </span>
              <h3 className="text-base font-bold text-white mt-1.5">{top2.username}</h3>
              <span className="text-[11px] font-mono text-slate-500">{top2.id}</span>
            </div>

            <div className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-0.5">
              <span className="text-[10px] text-slate-400 block">TCG Portfolio Funds</span>
              <span className="text-xl font-black font-mono text-slate-200">
                ${top2.tcgFundsUsd.toFixed(2)} USD
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <img
                src={top2.bestCardImage}
                alt={top2.bestCardName}
                className="w-7 h-10 object-cover rounded border border-slate-700 shadow"
              />
              <div className="text-left">
                <span className="text-[10px] text-slate-500 block">Top Pull</span>
                <span className="font-semibold text-white truncate max-w-[120px] block">
                  {top2.bestCardName}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Rank #1 Gold Champion */}
        {top1 && (
          <div className="order-1 md:order-2 rounded-2xl bg-gradient-to-b from-amber-500/20 via-slate-900 to-slate-950 border-2 border-amber-400/80 p-6 flex flex-col items-center text-center space-y-3.5 relative shadow-2xl shadow-amber-950/40 -translate-y-2">
            <div className="absolute -top-4 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs flex items-center gap-1 shadow-lg">
              <Crown className="w-3.5 h-3.5 fill-current" />
              <span>GLOBAL #1 CHAMPION</span>
            </div>

            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-500 p-0.5 shadow-xl mt-2">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-amber-400 font-black text-2xl font-mono">
                #1
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">
                {top1.badge || 'Reigning Champion'}
              </span>
              <h3 className="text-lg font-black text-white mt-1.5">{top1.username}</h3>
              <span className="text-[11px] font-mono text-slate-500">{top1.id}</span>
            </div>

            <div className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-0.5">
              <span className="text-[10px] text-amber-300 block font-semibold">Total TCG Funds</span>
              <span className="text-2xl font-black font-mono text-emerald-400">
                ${top1.tcgFundsUsd.toFixed(2)} USD
              </span>
            </div>

            <div className="flex items-center gap-2.5 text-[11px] text-slate-400 bg-slate-950/80 p-2 rounded-xl border border-slate-800 w-full justify-center">
              <img
                src={top1.bestCardImage}
                alt={top1.bestCardName}
                className="w-8 h-11 object-cover rounded border border-amber-500/40 shadow"
              />
              <div className="text-left">
                <span className="text-[10px] text-amber-400 block font-bold">Crown Jewel Grail</span>
                <span className="font-bold text-white truncate max-w-[140px] block">
                  {top1.bestCardName}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Rank #3 Bronze */}
        {top3 && (
          <div className="order-3 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 flex flex-col items-center text-center space-y-3 relative hover:border-slate-700 transition-all">
            <div className="w-12 h-12 rounded-xl bg-amber-800/40 border border-amber-700/60 flex items-center justify-center text-amber-400 font-black text-xl shadow-md">
              #3
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400/80 px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                {top3.badge || 'Master Tier'}
              </span>
              <h3 className="text-base font-bold text-white mt-1.5">{top3.username}</h3>
              <span className="text-[11px] font-mono text-slate-500">{top3.id}</span>
            </div>

            <div className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-0.5">
              <span className="text-[10px] text-slate-400 block">TCG Portfolio Funds</span>
              <span className="text-xl font-black font-mono text-amber-300">
                ${top3.tcgFundsUsd.toFixed(2)} USD
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <img
                src={top3.bestCardImage}
                alt={top3.bestCardName}
                className="w-7 h-10 object-cover rounded border border-slate-700 shadow"
              />
              <div className="text-left">
                <span className="text-[10px] text-slate-500 block">Top Pull</span>
                <span className="font-semibold text-white truncate max-w-[120px] block">
                  {top3.bestCardName}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FULL LEADERBOARD TABLE */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span>Global Trainer Standings</span>
            <span className="text-xs text-slate-500 font-mono">({leaderboard.length} Trainers Ranked)</span>
          </h2>
          <span className="text-[11px] text-slate-400">Ranked by total TCG Market Funds</span>
        </div>

        <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/80 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-bold">Rank</th>
                  <th className="py-3 px-4 font-bold">Trainer</th>
                  <th className="py-3 px-4 font-bold text-right">TCG Funds ($ USD)</th>
                  <th className="py-3 px-4 font-bold text-center">Cards Owned</th>
                  <th className="py-3 px-4 font-bold text-center">Packs Ripped</th>
                  <th className="py-3 px-4 font-bold">Prized Pull</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {leaderboard.map((trainer) => (
                  <tr
                    key={trainer.id}
                    className={`transition-colors ${
                      trainer.isCurrentUser
                        ? 'bg-amber-500/15 border-l-4 border-l-amber-400 text-white font-semibold'
                        : 'hover:bg-slate-800/40 text-slate-300'
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3 px-4 font-mono font-bold">
                      <div className="flex items-center gap-1.5">
                        {trainer.rank === 1 ? (
                          <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-xs font-black">
                            1
                          </span>
                        ) : trainer.rank === 2 ? (
                          <span className="w-6 h-6 rounded-full bg-slate-300 text-slate-950 flex items-center justify-center text-xs font-black">
                            2
                          </span>
                        ) : trainer.rank === 3 ? (
                          <span className="w-6 h-6 rounded-full bg-amber-700 text-white flex items-center justify-center text-xs font-black">
                            3
                          </span>
                        ) : (
                          <span className="text-slate-400 w-6 text-center">{trainer.rank}</span>
                        )}
                      </div>
                    </td>

                    {/* Trainer Info */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold shrink-0">
                          {trainer.username.substring(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-white">{trainer.username}</span>
                            {trainer.isCurrentUser && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 font-black text-[9px]">
                                YOU
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">{trainer.id}</span>
                        </div>
                      </div>
                    </td>

                    {/* TCG Funds ($) */}
                    <td className="py-3 px-4 text-right">
                      <span className="font-mono text-sm font-bold text-emerald-400">
                        ${trainer.tcgFundsUsd.toFixed(2)}
                      </span>
                    </td>

                    {/* Cards */}
                    <td className="py-3 px-4 text-center font-mono text-slate-300">
                      {trainer.totalCards}
                    </td>

                    {/* Packs */}
                    <td className="py-3 px-4 text-center font-mono text-slate-400">
                      {trainer.packsRipped}
                    </td>

                    {/* Prized Card */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <img
                          src={trainer.bestCardImage}
                          alt={trainer.bestCardName}
                          className="w-5 h-7 object-cover rounded border border-slate-700 shrink-0"
                        />
                        <span className="text-[11px] truncate max-w-[130px] text-slate-300">
                          {trainer.bestCardName}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
