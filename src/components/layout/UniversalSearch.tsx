import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  Dices,
  Book,
  Scale,
  Swords,
  Package,
  Compass,
  Star,
  History,
  Globe,
  Briefcase,
  Apple,
  Bone,
  Disc,
  Dna,
  ArrowRight,
  CornerDownLeft,
  Shield,
} from 'lucide-react';
import { pokeApi } from '../../services/pokeapi';
import { cobblemonService } from '../../services/cobblemon';
import type { PokemonListItem } from '../../types/pokemon';
import { formatItemName } from '../../utils/itemFormatter';
import { COBBLEMON_POKEBALLS } from '../../data/pokeballs';
import { COBBLEMON_BERRIES } from '../../data/berries';
import { COBBLEMON_FOSSILS } from '../../data/fossils';
import { COBBLEMON_NATURES } from '../../data/natures';
import { BIOME_ZONES } from '../../data/biomes';
import { COBBLEWORKER_JOB_META } from '../../data/cobbleworkersMeta';
import { ItemIcon } from '../ui/ItemIcon';
import { cn } from '../../utils/cn';

interface SearchResultItem {
  id: string;
  category:
    | 'Página'
    | 'Pokémon'
    | 'Poké Ball'
    | 'Baga'
    | 'Fóssil'
    | 'Nature'
    | 'Bioma'
    | 'Item / Drop'
    | 'Raid Boss'
    | 'Cobbleworker';
  title: string;
  subtitle: string;
  to: string;
  keywords?: string;
  spriteUrl?: string;
  itemId?: string;
  icon?: typeof Search;
}

const STATIC_PAGES: SearchResultItem[] = [
  { id: 'page-sorteio', category: 'Página', title: 'Sorteio & Draft de Iniciais', subtitle: 'Gachapon, roleta por tipo e draft dos 27 iniciais', to: '/sorteio', icon: Dices, keywords: 'gachapon roleta iniciais starter draft' },
  { id: 'page-pokedex', category: 'Página', title: 'Pokédex', subtitle: 'Explorar todos os Pokémon, tipos e gerações', to: '/pokedex', icon: Book, keywords: 'pokemon lista dex' },
  { id: 'page-comparar', category: 'Página', title: 'Comparador de Pokémon', subtitle: 'Comparar até 3 Pokémon lado a lado', to: '/comparar', icon: Scale, keywords: 'comparar stats vs' },
  { id: 'page-arena', category: 'Página', title: 'Arena 1v1', subtitle: 'Batalhas PvP em tempo real ou contra Bot', to: '/arena', icon: Swords, keywords: 'batalha pvp luta arena' },
  { id: 'page-loot-item', category: 'Página', title: 'Drops / Loot por Item', subtitle: 'Descobrir quais Pokémon dropam determinado item', to: '/loot?view=by-item', icon: Package, keywords: 'drops loot itens farm' },
  { id: 'page-loot-poke', category: 'Página', title: 'Drops / Loot por Pokémon', subtitle: 'Ver todos os drops de um Pokémon', to: '/loot?view=by-pokemon', icon: Package, keywords: 'drops loot pokemon' },
  { id: 'page-atlas', category: 'Página', title: 'Guia: Biomas (Atlas 3D)', subtitle: 'Planeta 3D e spawns por bioma do Cobblemon', to: '/guia?tab=atlas', icon: Globe, keywords: 'biomas mapa spawns planeta' },
  { id: 'page-cw', category: 'Página', title: 'Guia: Cobbleworkers', subtitle: 'Trabalhos automáticos de Pokémon na base', to: '/guia?tab=cobbleworkers', icon: Briefcase, keywords: 'cobbleworkers jobs trabalho base' },
  { id: 'page-raids', category: 'Página', title: 'Guia: Raids', subtitle: 'Tiers, chefes e recompensas de Raids', to: '/guia?tab=raids', icon: Swords, keywords: 'raids boss dens' },
  { id: 'page-types', category: 'Página', title: 'Guia: Tabela de Tipos', subtitle: 'Fraquezas, resistências e imunidades (1 ou 2 tipos)', to: '/guia?tab=types', icon: Shield, keywords: 'tipos fraqueza vantagem efetividade type chart' },
  { id: 'page-evo', category: 'Página', title: 'Guia: Evoluções Especiais', subtitle: 'Evoluções por pedra, amizade, troca e condição', to: '/guia?tab=evolutions', icon: Compass, keywords: 'evolucoes pedra troca amizade' },
  { id: 'page-berries', category: 'Página', title: 'Guia: Bagas (Berries)', subtitle: 'Efeitos e obtenção de todas as Berries', to: '/guia?tab=berries', icon: Apple, keywords: 'bagas berries cura ev' },
  { id: 'page-fossils', category: 'Página', title: 'Guia: Fósseis', subtitle: 'Onde minerar e ressuscitar fósseis', to: '/guia?tab=fossils', icon: Bone, keywords: 'fosseis minerar reviver' },
  { id: 'page-pokeballs', category: 'Página', title: 'Guia: Poké Balls', subtitle: 'Receitas de Apricorns e taxas de captura', to: '/guia?tab=pokeballs', icon: Disc, keywords: 'pokebolas pokeballs captura apricorn' },
  { id: 'page-natures', category: 'Página', title: 'Guia: Natures', subtitle: 'Bônus e penalidades de todas as Natures', to: '/guia?tab=natures', icon: Dna, keywords: 'natures status menta' },
  { id: 'page-fav', category: 'Página', title: 'Favoritos', subtitle: 'Seus Pokémon favoritados', to: '/favoritos', icon: Star, keywords: 'favoritos salvos' },
  { id: 'page-hist', category: 'Página', title: 'Histórico', subtitle: 'Histórico de sorteios realizados', to: '/historico', icon: History, keywords: 'historico sorteios' },
];

const STATIC_ITEMS: SearchResultItem[] = [
  ...STATIC_PAGES,
  ...COBBLEMON_POKEBALLS.map((b) => ({
    id: `ball-${b.id}`,
    category: 'Poké Ball' as const,
    title: b.name,
    subtitle: `Taxa: ${b.catchRateMultiplier} • ${b.apricornRecipe}`,
    to: `/guia?tab=pokeballs&q=${encodeURIComponent(b.name)}`,
    itemId: `cobblemon:${b.id.replace(/-/g, '_')}`,
    keywords: `${b.specialCondition} ${b.description}`,
  })),
  ...COBBLEMON_BERRIES.map((b) => ({
    id: `berry-${b.id}`,
    category: 'Baga' as const,
    title: b.name,
    subtitle: b.effect,
    to: `/guia?tab=berries&q=${encodeURIComponent(b.name)}`,
    itemId: `cobblemon:${b.id.replace(/-/g, '_')}_berry`,
    keywords: `${b.categoryLabel} ${b.description}`,
  })),
  ...COBBLEMON_FOSSILS.map((f) => ({
    id: `fossil-${f.id}`,
    category: 'Fóssil' as const,
    title: f.fossilName,
    subtitle: `Revive: ${f.pokemonName} • ${f.miningLocation}`,
    to: `/guia?tab=fossils&q=${encodeURIComponent(f.fossilName)}`,
    itemId:
      f.id === 'bird-dino'
        ? 'cobblemon:fossilized_bird'
        : f.id === 'fish-dino'
        ? 'cobblemon:fossilized_fish'
        : `cobblemon:${f.id.replace(/-/g, '_')}_fossil`,
    keywords: `${f.pokemonName} ${f.miningLocation}`,
  })),
  ...COBBLEMON_NATURES.map((n) => ({
    id: `nature-${n.name}`,
    category: 'Nature' as const,
    title: `Nature ${n.name}`,
    subtitle: !n.increasedStat ? n.summary : `${n.increasedStatLabel} / ${n.decreasedStatLabel}`,
    to: `/guia?tab=natures&q=${encodeURIComponent(n.name)}`,
    icon: Dna,
    keywords: `${n.increasedStatLabel} ${n.decreasedStatLabel} ${n.summary}`,
  })),
  ...BIOME_ZONES.map((z) => ({
    id: `biome-${z.id}`,
    category: 'Bioma' as const,
    title: z.name,
    subtitle: z.subtitle,
    to: '/guia?tab=atlas',
    icon: Globe,
    keywords: `${z.description} ${z.matchedTags.join(' ')}`,
  })),
];

function extractIdFromUrl(url: string): number {
  const match = url.match(/\/pokemon\/(\d+)\//);
  return match ? Number(match[1]) : 0;
}

function formatPokemonName(name: string): string {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

interface UniversalSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UniversalSearch({ isOpen, onClose }: UniversalSearchProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [pokemonList, setPokemonList] = useState<PokemonListItem[]>([]);
  const [dynamicCobblemonItems, setDynamicCobblemonItems] = useState<SearchResultItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load Pokémon list and Cobblemon datasets once when opened
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 20);

    if (pokemonList.length === 0) {
      pokeApi
        .getAllPokemonList()
        .then((res) => setPokemonList(res.results))
        .catch(() => {
          // Ignore if offline
        });
    }

    if (dynamicCobblemonItems.length === 0) {
      Promise.all([
        cobblemonService.getAllItemLoot().catch(() => ({})),
        cobblemonService.getRaidsData().catch(() => null),
        cobblemonService.getCobbleworkersData().catch(() => null),
      ]).then(([itemLoot, raidsData, cwData]) => {
        const extra: SearchResultItem[] = [];

        for (const [rawItem, sources] of Object.entries(itemLoot)) {
          const info = formatItemName(rawItem);
          extra.push({
            id: `drop-${rawItem}`,
            category: 'Item / Drop',
            title: info.name,
            subtitle: `Dropado por ${sources.length} Pokémon • Ver no Loot`,
            to: `/loot?view=by-item&q=${encodeURIComponent(info.name)}`,
            itemId: rawItem,
            keywords: rawItem,
          });
        }

        if (raidsData?.bosses) {
          for (const boss of raidsData.bosses) {
            const tierLabel = boss.tier.replace('TIER_', 'Tier ');
            extra.push({
              id: `raid-${boss.id}-${boss.tier}`,
              category: 'Raid Boss',
              title: `${formatPokemonName(boss.species)} (Raid ${tierLabel})`,
              subtitle: `Tipo ${boss.type} • Ver guia de Raids`,
              to: '/guia?tab=raids',
              spriteUrl: boss.pokemonId
                ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${boss.pokemonId}.png`
                : undefined,
              icon: Swords,
              keywords: `${tierLabel} ${boss.type} raid boss`,
            });
          }
        }

        if (cwData?.jobs) {
          for (const job of cwData.jobs) {
            const meta = COBBLEWORKER_JOB_META[job.id];
            extra.push({
              id: `cw-${job.id}`,
              category: 'Cobbleworker',
              title: meta?.title || formatPokemonName(job.id.replace(/_/g, '-')),
              subtitle: meta?.description || 'Ver trabalho de Cobbleworkers',
              to: '/guia?tab=cobbleworkers',
              itemId: meta?.iconItemId,
              icon: Briefcase,
              keywords: `${job.id} ${meta?.description || ''} cobbleworker trabalho`,
            });
          }
        }

        if (extra.length > 0) {
          setDynamicCobblemonItems(extra);
        }
      });
    }

    return () => clearTimeout(timer);
  }, [isOpen, pokemonList.length, dynamicCobblemonItems.length]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return STATIC_PAGES.slice(0, 8);
    }

    const normalizedQ = q.replace(/^#/, '');

    const staticMatches = STATIC_ITEMS.filter((item) => {
      const hay = `${item.title} ${item.subtitle} ${item.category} ${item.keywords || ''}`.toLowerCase();
      return hay.includes(q);
    }).slice(0, 8);

    const dynamicMatches = dynamicCobblemonItems
      .filter((item) => {
        const hay = `${item.title} ${item.subtitle} ${item.category} ${item.keywords || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);

    const pokeMatches: SearchResultItem[] = [];
    for (const p of pokemonList) {
      const id = extractIdFromUrl(p.url);
      if (p.name.includes(normalizedQ) || String(id) === normalizedQ) {
        pokeMatches.push({
          id: `poke-${id}`,
          category: 'Pokémon',
          title: `${formatPokemonName(p.name)} (#${id})`,
          subtitle: 'Abrir detalhes, stats, spawns e drops',
          to: `/pokemon/${id}`,
          spriteUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
        });
        if (pokeMatches.length >= 6) break;
      }
    }

    return [...pokeMatches, ...staticMatches, ...dynamicMatches].slice(0, 14);
  }, [query, pokemonList, dynamicCobblemonItems]);

  const closeAndReset = () => {
    setQuery('');
    setSelectedIndex(0);
    onClose();
  };

  const handleSelect = (item: SearchResultItem) => {
    closeAndReset();
    navigate(item.to);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeAndReset();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[150] flex items-start justify-center pt-[10vh] px-4 bg-black/75 backdrop-blur-sm"
      onClick={closeAndReset}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl bg-cobble-900 border border-cobble-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-cobble-800 bg-cobble-950/60">
          <Search className="w-5 h-5 text-yellow-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Buscar Pokémon, Poké Ball, Berry, Nature, Bioma ou página..."
            className="flex-1 bg-transparent text-white placeholder-cobble-400 text-sm sm:text-base font-medium outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-cobble-400 hover:text-white rounded-lg cursor-pointer"
              aria-label="Limpar busca"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block text-[10px] font-mono font-bold px-2 py-1 rounded bg-cobble-800 text-cobble-300 border border-cobble-700">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {results.length === 0 ? (
            <div className="py-12 text-center text-cobble-400 text-sm">
              Nenhum resultado encontrado para <strong className="text-white">"{query}"</strong>.
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;

              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={cn(
                    'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-yellow-400/15 border border-yellow-400/40'
                      : 'border border-transparent hover:bg-cobble-800/70'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-cobble-950 border border-cobble-800 flex items-center justify-center shrink-0">
                      {item.spriteUrl ? (
                        <img
                          src={item.spriteUrl}
                          alt={item.title}
                          className="w-8 h-8 object-contain"
                          loading="lazy"
                        />
                      ) : item.itemId ? (
                        <ItemIcon itemId={item.itemId} alt={item.title} className="w-5 h-5" />
                      ) : Icon ? (
                        <Icon className="w-4 h-4 text-yellow-400" />
                      ) : null}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white truncate">{item.title}</span>
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-cobble-800 text-cobble-300 border border-cobble-700 shrink-0">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-cobble-400 truncate">{item.subtitle}</p>
                    </div>
                  </div>

                  <ArrowRight
                    className={cn(
                      'w-4 h-4 shrink-0 transition-transform',
                      isSelected ? 'text-yellow-400 translate-x-0.5' : 'text-cobble-600'
                    )}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2 border-t border-cobble-800 bg-cobble-950/60 flex items-center justify-between text-[11px] text-cobble-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3 text-yellow-400" /> Enter para abrir
            </span>
            <span>↑↓ para navegar</span>
          </div>
          <span className="hidden sm:inline">Atalho: Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
