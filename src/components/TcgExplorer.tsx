import React, { useState, useEffect } from 'react';
import { PokemonCard } from '../types/pokemon';
import { searchPokemonTcgLive } from '../services/pokemonTcgApi';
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
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
          <Layers className="w-4 h-4" />
          <span>OFFICIAL POKÉMON TCG DATABASE</span>
        </div>
        <h1 className="text-2xl md:text-3xl font-black text-white font-display">
          Live Pokémon Card Explorer
        </h1>
        <p className="text-xs text-slate-400">
          Browse cards directly from the Pokémon TCG API. Check real market values and calculated PokéMint coin exchange rates.
        </p>
      </div>

      {/* Search Input & Quick Tags */}
      <div className="space-y-3">
        <form onSubmit={handleSearch} className="flex gap-2 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Pokémon name (e.g., Charizard, Umbreon, Pikachu)..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs shadow-md transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search API'}
          </button>
        </form>

        {/* Quick Filter Search Tags */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-slate-500 mr-1">Popular:</span>
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => handleTagClick(tag)}
              className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                query.toLowerCase() === tag.toLowerCase()
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 font-bold'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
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
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <span className="text-xs text-slate-400 block">
            Querying Pokémon TCG API...
          </span>
        </div>
      ) : cards.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Found <strong className="text-white">{cards.length}</strong> cards for "{query}"
            </span>
            <button
              onClick={onJumpToPacks}
              className="text-amber-400 hover:underline font-semibold flex items-center gap-1"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Rip Packs to Hunt These</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {cards.map((card) => {
              const isSecret =
                card.rarity?.includes('Secret') ||
                card.rarity?.includes('Special') ||
                card.rarity?.includes('Gold');
              const isHolo = card.rarity?.includes('Holo') || card.rarity?.includes('Illustration');

              return (
                <div
                  key={card.id}
                  onClick={() => onInspectCard(card)}
                  className="group relative rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 p-2.5 flex flex-col justify-between space-y-2 cursor-pointer transition-all duration-200 hover:-translate-y-1 shadow-md hover:shadow-xl"
                >
                  {/* Card Image */}
                  <div className="relative w-full aspect-[2.5/3.5] rounded-lg overflow-hidden bg-slate-950 border border-slate-800">
                    {isSecret && (
                      <div className="absolute inset-0 secret-rare-gradient pointer-events-none z-10" />
                    )}
                    {isHolo && !isSecret && (
                      <div className="absolute inset-0 holo-gradient pointer-events-none z-10" />
                    )}

                    <img
                      src={card.images.small}
                      alt={card.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />

                    <div className="absolute bottom-1.5 right-1.5 p-1 rounded-full bg-black/70 text-slate-300 group-hover:text-white transition-colors">
                      <Eye className="w-3 h-3" />
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span className="truncate max-w-[80px]">{card.setName}</span>
                      <span className="font-mono">#{card.number}</span>
                    </div>

                    <h4 className="text-xs font-bold text-white truncate group-hover:text-amber-300 transition-colors">
                      {card.name}
                    </h4>

                    <div className="flex items-center justify-between text-[11px] font-mono pt-0.5">
                      <span className="text-emerald-400 font-bold">
                        ${card.tcgplayer?.marketPrice ? card.tcgplayer.marketPrice.toFixed(2) : '1.00'}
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
        <div className="py-20 text-center border border-dashed border-slate-800 rounded-2xl p-8 space-y-3">
          <Sparkles className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-300">No Cards Found</h3>
          <p className="text-xs text-slate-500">
            Try searching for another Pokémon or choosing a tag above.
          </p>
        </div>
      )}
    </div>
  );
};
