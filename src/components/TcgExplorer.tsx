import React, { useState, useEffect } from 'react';
import { PokemonCard } from '../types/pokemon';
import { searchPokemonTcgLive, POKEMON_CARD_BACK } from '../services/pokemonTcgApi';
import { Search, Sparkles, Layers, Eye, Coins, Flame } from 'lucide-react';
import { sound } from '../utils/audio';

interface TcgExplorerProps {
  onInspectCard: (card: PokemonCard) => void;
  onJumpToPacks: () => void;
}

const QUICK_TAGS = ['Charizard', 'Pikachu', 'Mewtwo', 'Umbreon', 'Gengar', 'Rayquaza', 'Eevee', 'Arceus'];

export const TcgExplorer: React.FC<TcgExplorerProps> = ({
  onInspectCard,
  onJumpToPacks,
}) => {
  const [query, setQuery] = useState<string>('Charizard');
  const [cards, setCards] = useState<PokemonCard[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchCards = async (searchTerm: string) => {
    if (!searchTerm.trim()) return;
    setLoading(true);
    try {
      const results = await searchPokemonTcgLive(searchTerm);
      setCards(results);
    } catch {
      // Handled in api service
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCards('Charizard');
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playCardFlip();
    fetchCards(query);
  };

  const handleTagClick = (tag: string) => {
    setQuery(tag);
    sound.playCardFlip();
    fetchCards(tag);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6 pb-20">
      {/* Enterprise Market Oracle & Card Index Header */}
      <div className="enterprise-command-deck rounded-3xl p-6 sm:p-8 space-y-2 relative overflow-hidden">
        <span className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-[#14F195]/60" />
        <span className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-[#14F195]/60" />
        <div className="flex items-center gap-2 text-[11px] font-mono font-black uppercase tracking-widest text-[#14F195]">
          <Layers className="w-3.5 h-3.5" />
          <span>SYS.ORACLE // POKÉMON TCG MARKET VALUATION INDEX</span>
        </div>
        <h1 className="text-2xl md:text-4xl font-black text-white uppercase tracking-tight font-display">
          Enterprise Pokémon TCG Card Index
        </h1>
        <p className="text-xs text-slate-300 max-w-2xl">
          Query authenticated reference cards across Vintage WOTC, EX Gold Star, and Modern Scarlet &amp; Violet sets with live PokéCoin liquidity valuations.
        </p>
      </div>

      {/* Search Input & Quick Tags */}
      <div className="obsidian-panel rounded-2xl p-4 sm:p-5 space-y-3">
        <form onSubmit={handleSearch} className="flex gap-2 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Pokémon name (e.g., Charizard, Umbreon, Pikachu)..."
              className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#CCFF00] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="lastpack-btn-lime font-black uppercase px-5 py-2.5 rounded-xl text-xs shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Quick Filter Search Tags */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-slate-500 mr-1">Popular:</span>
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => handleTagClick(tag)}
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                query.toLowerCase() === tag.toLowerCase()
                  ? 'bg-[#CCFF00]/15 border-[#CCFF00]/60 text-[#CCFF00] font-bold'
                  : 'bg-black/50 border-white/10 text-slate-400 hover:text-white hover:border-white/25'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin mx-auto" />
          <span className="text-xs text-slate-400 block">
            Querying Pokémon TCG catalog...
          </span>
        </div>
      ) : cards.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Found <strong className="text-white">{cards.length}</strong> cards for &ldquo;{query}&rdquo;
            </span>
            <button
              onClick={onJumpToPacks}
              className="text-[#CCFF00] hover:underline font-bold flex items-center gap-1 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Rip Packs to Hunt These</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {cards.map((card) => {
              const price = card.tcgplayer?.marketPrice || 1.0;
              const isSecret =
                price >= 100 ||
                card.rarity?.includes('Secret') ||
                card.rarity?.includes('Special') ||
                card.rarity?.includes('Gold');
              const isHolo = card.rarity?.includes('Holo') || card.rarity?.includes('Illustration');

              return (
                <div
                  key={card.id}
                  onClick={() => onInspectCard(card)}
                  className="group relative rounded-2xl pack-card-obsidian border border-white/10 hover:border-[#CCFF00]/60 p-2.5 flex flex-col justify-between space-y-2 cursor-pointer transition-all duration-200 hover:-translate-y-1.5"
                >
                  {/* Card Image */}
                  <div className="relative w-full aspect-[2.5/3.5] rounded-xl overflow-hidden bg-black border border-white/10">
                    {isSecret && (
                      <div className="absolute inset-0 secret-rare-gradient pointer-events-none z-10" />
                    )}
                    {isHolo && !isSecret && (
                      <div className="absolute inset-0 holo-gradient pointer-events-none z-10" />
                    )}

                    <img
                      src={card.images.small}
                      alt={card.name}
                      onError={(e) => {
                        e.currentTarget.src = POKEMON_CARD_BACK;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 card-img-crisp"
                      referrerPolicy="no-referrer"
                    />

                    <div className="absolute bottom-1.5 right-1.5 p-1 rounded-full bg-black/75 text-slate-300 group-hover:text-white transition-colors">
                      <Eye className="w-3 h-3" />
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span className="truncate max-w-[85px]">{card.setName}</span>
                      <span className="font-mono">#{card.number}</span>
                    </div>

                    <h4 className="text-xs font-bold text-white truncate group-hover:text-[#CCFF00] transition-colors">
                      {card.name}
                    </h4>

                    <div className="flex items-center justify-between text-[11px] font-mono pt-0.5">
                      <span className="text-emerald-400 font-bold">
                        $
                        {price.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                      <span className="text-amber-400 font-bold flex items-center gap-0.5">
                        <Coins className="w-2.5 h-2.5 fill-current" />
                        <span>{card.coinSellValue.toLocaleString()}</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="py-20 text-center obsidian-panel border border-dashed border-white/15 rounded-2xl p-8 space-y-3">
          <Sparkles className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-300">No Cards Found</h3>
          <p className="text-xs text-slate-500">
            Try searching for another Pokémon or selecting a quick tag above.
          </p>
        </div>
      )}
    </div>
  );
};
