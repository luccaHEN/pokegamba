import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  Plus,
  Sparkles,
  MapPin,
  Package,
  Scale,
  ArrowRight,
  Trash2,
  Calculator,
  BarChart3,
  ChevronDown,
  ChevronUp,
  BookOpen,
} from 'lucide-react';
import { pokeApi } from '../services/pokeapi';
import { cobblemonService } from '../services/cobblemon';
import type { CobblemonSpawnData, CobblemonPokemonDrops } from '../services/cobblemon';
import type { Pokemon, PokemonListItem } from '../types/pokemon';
import { PokemonTypeBadge } from '../components/pokemon/PokemonTypeBadge';
import { CompareStatsPanel } from '../components/pokemon/CompareStatsPanel';
import { ItemIcon } from '../components/ui/ItemIcon';
import { formatItemName } from '../utils/itemFormatter';
import {
  MAX_IV,
  STAT_KEYS,
  calculateAllStats,
  createDefaultBuild,
  createUniformStats,
  getStatTotal,
  type PokemonBuildConfig,
} from '../utils/statCalculator';
import { cn } from '../utils/cn';

interface ComparedSlot {
  pokemon: Pokemon;
  spawn: CobblemonSpawnData | null;
  drops: CobblemonPokemonDrops | null;
  abilities: Record<string, string>;
}

const RARITY_STYLES: Record<string, { label: string; className: string }> = {
  common: {
    label: 'Comum',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  uncommon: {
    label: 'Incomum',
    className: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  rare: {
    label: 'Raro',
    className: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
  'ultra-rare': {
    label: 'Ultra Raro',
    className: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  },
  none: {
    label: 'Não spawna',
    className: 'bg-cobble-800 text-cobble-400 border-cobble-700',
  },
};

const PRESETS = [
  { label: 'Iniciais de Kanto', ids: [3, 6, 9] },
  { label: 'Pseudo-Lendários', ids: [149, 248, 445] },
  { label: 'Eeveelutions', ids: [134, 135, 136] },
];

function extractIdFromUrl(url: string): number {
  const match = url.match(/\/pokemon\/(\d+)\//);
  return match ? Number(match[1]) : 0;
}

function getStatValue(pokemon: Pokemon, statName: string): number {
  return pokemon.stats.find((s) => s.stat.name === statName)?.base_stat ?? 0;
}

function getBaseStatTotal(pokemon: Pokemon): number {
  return pokemon.stats.reduce((sum, s) => sum + s.base_stat, 0);
}

function formatPokemonName(name: string): string {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export default function Compare() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [allPokemon, setAllPokemon] = useState<PokemonListItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<(number | null)[]>(() => {
    const raw = searchParams.get('p');
    if (raw) {
      const parsed = raw
        .split(',')
        .map((v) => Number(v.trim()))
        .filter((n) => Number.isInteger(n) && n > 0)
        .slice(0, 3);
      if (parsed.length >= 2) return parsed;
      if (parsed.length === 1) return [parsed[0], null];
    }
    return [6, 9];
  });

  const [slotsData, setSlotsData] = useState<Record<number, ComparedSlot>>({});
  const [loadingIds, setLoadingIds] = useState<Record<number, boolean>>({});
  const [showShiny, setShowShiny] = useState(false);
  const [statMode, setStatMode] = useState<'calculator' | 'base'>('calculator');
  const [showFormulas, setShowFormulas] = useState(false);
  const [slotBuilds, setSlotBuilds] = useState<PokemonBuildConfig[]>(() => [
    createDefaultBuild(50),
    createDefaultBuild(50),
    createDefaultBuild(50),
  ]);

  // Picker modal state
  const [pickerSlotIndex, setPickerSlotIndex] = useState<number | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  // Load master pokemon list once for search
  useEffect(() => {
    let active = true;
    pokeApi
      .getAllPokemonList()
      .then((res) => {
        if (active) setAllPokemon(res.results);
      })
      .catch(() => {
        // Ignore if offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync URL query params
  useEffect(() => {
    const valid = selectedIds.filter((id): id is number => id !== null);
    if (valid.length > 0) {
      setSearchParams({ p: valid.join(',') }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }, [selectedIds, setSearchParams]);

  // Fetch data for selected Pokémon IDs
  useEffect(() => {
    const validIds = selectedIds.filter((id): id is number => id !== null);
    validIds.forEach((id) => {
      if (slotsData[id] || loadingIds[id]) return;

      setLoadingIds((prev) => ({ ...prev, [id]: true }));
      Promise.all([
        pokeApi.getPokemon(id),
        cobblemonService.getPokemonDrops(id).catch(() => null),
      ])
        .then(async ([pokemon, drops]) => {
          const [spawn, abilityEntries] = await Promise.all([
            cobblemonService.getSpawnData(pokemon.id, pokemon.name).catch(() => null),
            Promise.all(
              pokemon.abilities.map(async (ab) => {
                try {
                  const data = await pokeApi.getAbility(ab.ability.name);
                  const enEffect = data.effect_entries?.find(
                    (e: { language?: { name?: string } }) => e.language?.name === 'en'
                  );
                  const enFlavor = data.flavor_text_entries?.find(
                    (f: { language?: { name?: string } }) => f.language?.name === 'en'
                  );
                  const desc =
                    enEffect?.short_effect ||
                    enEffect?.effect ||
                    enFlavor?.flavor_text?.replace(/\f/g, ' ') ||
                    'Descrição indisponível.';
                  return [ab.ability.name, desc.replace(/\s+/g, ' ').trim()] as const;
                } catch {
                  return [ab.ability.name, 'Descrição indisponível.'] as const;
                }
              })
            ),
          ]);
          const abilities: Record<string, string> = Object.fromEntries(abilityEntries);
          setSlotsData((prev) => ({
            ...prev,
            [id]: { pokemon, spawn, drops, abilities },
          }));
        })
        .catch(() => {
          // Ignore individual fetch failure
        })
        .finally(() => {
          setLoadingIds((prev) => ({ ...prev, [id]: false }));
        });
    });
  }, [selectedIds, slotsData, loadingIds]);

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    const list = allPokemon.map((item) => ({
      name: item.name,
      id: extractIdFromUrl(item.url),
    }));
    if (!q) return list.slice(0, 36);
    return list
      .filter((p) => p.name.includes(q) || String(p.id) === q || `#${p.id}` === q)
      .slice(0, 36);
  }, [allPokemon, pickerQuery]);

  const activeSlots = useMemo(
    () =>
      selectedIds.map((id, idx) => ({
        id,
        data: id ? slotsData[id] ?? null : null,
        isLoading: id ? Boolean(loadingIds[id]) : false,
        build: slotBuilds[idx] ?? createDefaultBuild(50),
      })),
    [selectedIds, slotsData, loadingIds, slotBuilds]
  );

  // Compute max value per stat across currently loaded Pokémon
  const loadedEntries = activeSlots.filter(
    (s): s is typeof s & { data: ComparedSlot } => Boolean(s.data?.pokemon)
  );

  const maxStats = useMemo(() => {
    const result: Record<string, number> = {};
    if (statMode === 'calculator') {
      const calcList = loadedEntries.map((s) =>
        calculateAllStats(s.data.pokemon, s.build)
      );
      for (const stat of STAT_KEYS) {
        result[stat] = Math.max(0, ...calcList.map((c) => c[stat]));
      }
      result.total = Math.max(0, ...calcList.map((c) => getStatTotal(c)));
      return result;
    }

    for (const stat of STAT_KEYS) {
      result[stat] = Math.max(
        0,
        ...loadedEntries.map((s) => getStatValue(s.data.pokemon, stat))
      );
    }
    result.total = Math.max(
      0,
      ...loadedEntries.map((s) => getBaseStatTotal(s.data.pokemon))
    );
    return result;
  }, [loadedEntries, statMode]);

  const updateSlotBuild = (
    slotIdx: number,
    updater: (prev: PokemonBuildConfig) => PokemonBuildConfig
  ) => {
    setSlotBuilds((prev) =>
      prev.map((b, i) => (i === slotIdx ? updater(b) : b))
    );
  };

  const applyAllBuilds = (
    updater: (prev: PokemonBuildConfig) => PokemonBuildConfig
  ) => {
    setSlotBuilds((prev) => prev.map(updater));
  };

  const handleSelectPokemon = (slotIdx: number, pokemonId: number) => {
    setSelectedIds((prev) => {
      const next = [...prev];
      next[slotIdx] = pokemonId;
      return next;
    });
    setPickerSlotIndex(null);
    setPickerQuery('');
  };

  const handleAddThirdSlot = () => {
    if (selectedIds.length < 3) {
      setSelectedIds((prev) => [...prev, null]);
      setPickerSlotIndex(selectedIds.length);
      setPickerQuery('');
    }
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (selectedIds.length > 2) {
      setSelectedIds((prev) => prev.filter((_, i) => i !== slotIdx));
    } else {
      setSelectedIds((prev) => prev.map((id, i) => (i === slotIdx ? null : id)));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 text-xs font-black uppercase tracking-wider mb-3">
            <Scale className="w-3.5 h-3.5" />
            Comparador Cobblemon
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Comparar Pokémon Lado a Lado
          </h1>
          <p className="text-cobble-300 text-sm sm:text-base mt-1">
            Compare até 3 Pokémon em stats calculados (IV, EV, Nature e Nível), tipagem, habilidades, spawns e drops.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Stat Mode Toggle */}
          <div className="inline-flex rounded-xl bg-cobble-900 border border-cobble-700 p-1">
            <button
              type="button"
              onClick={() => setStatMode('calculator')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                statMode === 'calculator'
                  ? 'bg-yellow-400 text-yellow-950 shadow'
                  : 'text-cobble-300 hover:text-white'
              )}
            >
              <Calculator className="w-3.5 h-3.5" />
              IV / EV / Nature
            </button>
            <button
              type="button"
              onClick={() => setStatMode('base')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                statMode === 'base'
                  ? 'bg-yellow-400 text-yellow-950 shadow'
                  : 'text-cobble-300 hover:text-white'
              )}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Stats Base
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowShiny((s) => !s)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer',
              showShiny
                ? 'bg-yellow-400 text-yellow-950 border-yellow-300 shadow-lg shadow-yellow-400/20'
                : 'bg-cobble-900 text-cobble-200 border-cobble-700 hover:border-yellow-400/50'
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {showShiny ? 'Modo Shiny' : 'Ver Shiny'}
          </button>

          {selectedIds.length < 3 && (
            <button
              type="button"
              onClick={handleAddThirdSlot}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-cobble-800 hover:bg-cobble-700 text-white border border-cobble-600 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-yellow-400" />
              Adicionar 3º Pokémon
            </button>
          )}
        </div>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-cobble-400 mr-1">
            Sugestões rápidas:
          </span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setSelectedIds(preset.ids)}
              className="px-3 py-1.5 rounded-lg bg-cobble-900/80 hover:bg-cobble-800 border border-cobble-700 hover:border-yellow-400/40 text-xs font-semibold text-cobble-200 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {statMode === 'calculator' && (
          <div className="flex flex-wrap items-center gap-1.5 bg-cobble-900/70 border border-cobble-800 rounded-xl px-2.5 py-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cobble-400 mr-1">
              Aplicar a todos:
            </span>
            <button
              type="button"
              onClick={() => applyAllBuilds((b) => ({ ...b, level: 50 }))}
              className="px-2 py-1 rounded-md bg-cobble-950 hover:bg-cobble-800 border border-cobble-700 text-[11px] font-bold text-cobble-200 transition-colors cursor-pointer"
            >
              Lv. 50
            </button>
            <button
              type="button"
              onClick={() => applyAllBuilds((b) => ({ ...b, level: 100 }))}
              className="px-2 py-1 rounded-md bg-cobble-950 hover:bg-cobble-800 border border-cobble-700 text-[11px] font-bold text-cobble-200 transition-colors cursor-pointer"
            >
              Lv. 100
            </button>
            <button
              type="button"
              onClick={() =>
                applyAllBuilds((b) => ({ ...b, ivs: createUniformStats(MAX_IV) }))
              }
              className="px-2 py-1 rounded-md bg-cobble-950 hover:bg-cobble-800 border border-cobble-700 text-[11px] font-bold text-emerald-300 transition-colors cursor-pointer"
            >
              31 IVs
            </button>
            <button
              type="button"
              onClick={() =>
                applyAllBuilds((b) => ({ ...b, evs: createUniformStats(0) }))
              }
              className="px-2 py-1 rounded-md bg-cobble-950 hover:bg-cobble-800 border border-cobble-700 text-[11px] font-bold text-cobble-400 hover:text-white transition-colors cursor-pointer"
            >
              Zerar EVs
            </button>
          </div>
        )}
      </div>

      {/* Comparison Grid */}
      <div
        className={cn(
          'grid gap-5',
          selectedIds.length === 3 ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'
        )}
      >
        {activeSlots.map((slot, idx) => {
          if (!slot.id) {
            return (
              <button
                key={`empty-${idx}`}
                type="button"
                onClick={() => {
                  setPickerSlotIndex(idx);
                  setPickerQuery('');
                }}
                className="min-h-[380px] rounded-2xl border-2 border-dashed border-cobble-700 hover:border-yellow-400/60 bg-cobble-900/40 hover:bg-cobble-900/70 flex flex-col items-center justify-center gap-3 p-6 transition-all cursor-pointer group"
              >
                <div className="w-14 h-14 rounded-2xl bg-cobble-800 group-hover:bg-yellow-400/15 border border-cobble-700 group-hover:border-yellow-400/40 flex items-center justify-center transition-colors">
                  <Plus className="w-7 h-7 text-cobble-300 group-hover:text-yellow-400" />
                </div>
                <div className="text-center">
                  <p className="text-base font-black text-white">Selecionar {idx + 1}º Pokémon</p>
                  <p className="text-xs text-cobble-400 mt-1">
                    Clique para buscar por nome ou número da Pokédex
                  </p>
                </div>
              </button>
            );
          }

          if (slot.isLoading || !slot.data) {
            return (
              <div
                key={`loading-${idx}-${slot.id}`}
                className="min-h-[420px] rounded-2xl border border-cobble-700/80 bg-cobble-900/60 flex items-center justify-center"
              >
                <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
              </div>
            );
          }

          const { pokemon, spawn, drops, abilities } = slot.data;
          const artwork = showShiny
            ? pokemon.sprites.other?.['official-artwork']?.front_shiny ||
              pokemon.sprites.front_shiny ||
              pokemon.sprites.front_default
            : pokemon.sprites.other?.['official-artwork']?.front_default ||
              pokemon.sprites.front_default;

          const rarityInfo = RARITY_STYLES[spawn?.highestRarity || 'none'] || RARITY_STYLES.none;

          return (
            <div
              key={`slot-${idx}-${pokemon.id}`}
              className="rounded-2xl border border-cobble-700/80 bg-cobble-900/70 backdrop-blur-sm p-5 flex flex-col gap-5 shadow-xl"
            >
              {/* Card Actions */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-yellow-400">
                  #{String(pokemon.id).padStart(3, '0')}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPickerSlotIndex(idx);
                      setPickerQuery('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-cobble-800 hover:bg-cobble-700 border border-cobble-700 text-xs font-bold text-cobble-200 transition-colors cursor-pointer"
                  >
                    Trocar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    aria-label="Remover Pokémon"
                    className="p-1.5 rounded-lg bg-cobble-800 hover:bg-red-500/20 border border-cobble-700 hover:border-red-500/40 text-cobble-400 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Sprite & Identity */}
              <div className="flex flex-col items-center text-center">
                <div className="relative w-32 h-32 flex items-center justify-center bg-cobble-950/70 rounded-2xl border border-cobble-800 mb-3 p-2">
                  {artwork && (
                    <img
                      src={artwork}
                      alt={pokemon.name}
                      className="w-28 h-28 object-contain drop-shadow-lg"
                    />
                  )}
                </div>

                <Link
                  to={`/pokemon/${pokemon.id}`}
                  className="text-xl font-black text-white hover:text-yellow-400 transition-colors inline-flex items-center gap-1.5"
                >
                  {formatPokemonName(pokemon.name)}
                  <ArrowRight className="w-4 h-4 opacity-60" />
                </Link>

                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
                  {pokemon.types.map((t) => (
                    <PokemonTypeBadge key={t.type.name} type={t.type.name} />
                  ))}
                </div>

                <div className="flex items-center gap-4 mt-3 text-xs text-cobble-400 font-medium">
                  <span>Altura: {(pokemon.height / 10).toFixed(1)} m</span>
                  <span>Peso: {(pokemon.weight / 10).toFixed(1)} kg</span>
                </div>
              </div>

              {/* Stats (Base or Calculated IV/EV/Nature) */}
              <CompareStatsPanel
                pokemon={pokemon}
                mode={statMode}
                build={slot.build}
                onChangeBuild={(updater) => updateSlotBuild(idx, updater)}
                maxStats={maxStats}
                comparedCount={loadedEntries.length}
              />

              {/* Abilities */}
              <div className="bg-cobble-950/70 border border-cobble-800 rounded-xl p-3.5 space-y-2.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-cobble-400 block">
                  Habilidades
                </span>
                <div className="space-y-2">
                  {pokemon.abilities.map((ab) => {
                    const detail = abilities[ab.ability.name];
                    return (
                      <div
                        key={ab.ability.name}
                        className={cn(
                          'p-2.5 rounded-lg border',
                          ab.is_hidden
                            ? 'bg-purple-500/10 border-purple-500/30'
                            : 'bg-cobble-900/80 border-cobble-800'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={cn(
                              'text-xs font-black',
                              ab.is_hidden ? 'text-purple-300' : 'text-white'
                            )}
                          >
                            {formatPokemonName(ab.ability.name)}
                          </span>
                          {ab.is_hidden && (
                            <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
                              Oculta
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-cobble-300 leading-relaxed">
                          {detail || 'Carregando descrição...'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cobblemon Spawns */}
              <div className="bg-cobble-950/70 border border-cobble-800 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-cobble-400 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-yellow-400" />
                    Spawns Cobblemon
                  </span>
                  <span
                    className={cn(
                      'text-[10px] font-black uppercase px-2 py-0.5 rounded border',
                      rarityInfo.className
                    )}
                  >
                    {rarityInfo.label}
                  </span>
                </div>

                {spawn && spawn.enabled && spawn.uniqueBiomes.length > 0 ? (
                  <>
                    <p className="text-xs text-cobble-300">
                      Nível: <strong className="text-white">{spawn.levelRange}</strong>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {spawn.uniqueBiomes.slice(0, 4).map((b) => (
                        <span
                          key={b.raw}
                          className="text-[11px] bg-cobble-900 border border-cobble-700 text-cobble-200 px-2 py-0.5 rounded-md"
                        >
                          {b.icon} {b.label}
                        </span>
                      ))}
                      {spawn.uniqueBiomes.length > 4 && (
                        <span className="text-[11px] text-cobble-400 px-1 py-0.5">
                          +{spawn.uniqueBiomes.length - 4} biomas
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-cobble-400 italic">
                    {spawn?.summonGuide || 'Sem spawn selvagem natural (evolução ou evento).'}
                  </p>
                )}
              </div>

              {/* Cobblemon Drops */}
              <div className="bg-cobble-950/70 border border-cobble-800 rounded-xl p-3.5 space-y-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-cobble-400 inline-flex items-center gap-1">
                  <Package className="w-3 h-3 text-yellow-400" />
                  Drops
                </span>

                {drops && drops.entries.length > 0 ? (
                  <div className="space-y-1.5">
                    {drops.entries.slice(0, 4).map((d, dIdx) => {
                      const info = formatItemName(d.item);
                      return (
                        <div
                          key={`${d.item}-${dIdx}`}
                          className="flex items-center justify-between gap-2 text-xs bg-cobble-900/80 border border-cobble-800 rounded-lg px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <ItemIcon itemId={d.item} alt={info.name} className="w-4 h-4" />
                            <span className="text-cobble-200 font-semibold truncate">
                              {info.name}
                            </span>
                          </div>
                          <span className="text-yellow-400 font-mono font-bold shrink-0">
                            {d.percentage}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-cobble-400 italic">Sem drops cadastrados.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Stat Formulas Reference (Collapsible) */}
      <div className="rounded-2xl border border-cobble-800 bg-cobble-900/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowFormulas((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-cobble-900/90 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-yellow-400 shrink-0" />
            <div>
              <span className="text-sm font-black text-white block">
                Como os stats são calculados? (Fórmulas oficiais)
              </span>
              <span className="text-xs text-cobble-400">
                Clique para {showFormulas ? 'ocultar' : 'ver'} as equações de HP, atributos, IV, EV e Nature
              </span>
            </div>
          </div>
          {showFormulas ? (
            <ChevronUp className="w-4 h-4 text-cobble-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-cobble-400 shrink-0" />
          )}
        </button>

        {showFormulas && (
          <div className="px-5 pb-5 pt-2 border-t border-cobble-800/80 space-y-4 text-xs text-cobble-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-cobble-950/80 border border-cobble-800 space-y-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400 block">
                  Fórmula de HP
                </span>
                <code className="block font-mono text-xs text-white bg-cobble-900 border border-cobble-800 rounded-lg p-2.5 overflow-x-auto">
                  HP = ⌊((2 × Base + IV + ⌊EV / 4⌋) × Nível) / 100⌋ + Nível + 10
                </code>
                <p className="text-[11px] text-cobble-400 leading-relaxed">
                  Exceção: <strong className="text-cobble-200">Shedinja (#292)</strong> sempre possui{' '}
                  <strong className="text-white">1 HP</strong>, independente de Nível, IV ou EV.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-cobble-950/80 border border-cobble-800 space-y-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-sky-400 block">
                  Demais Atributos (ATK, DEF, SPA, SPD, SPE)
                </span>
                <code className="block font-mono text-xs text-white bg-cobble-900 border border-cobble-800 rounded-lg p-2.5 overflow-x-auto">
                  Stat = ⌊(⌊((2 × Base + IV + ⌊EV / 4⌋) × Nível) / 100⌋ + 5) × Nature⌋
                </code>
                <p className="text-[11px] text-cobble-400 leading-relaxed">
                  Onde <strong className="text-cobble-200">Nature</strong> vale{' '}
                  <span className="text-emerald-400 font-bold">1.1 (+10%)</span>,{' '}
                  <span className="text-red-400 font-bold">0.9 (-10%)</span> ou{' '}
                  <span className="text-cobble-200 font-bold">1.0</span> (neutra).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
              <div className="p-2.5 rounded-lg bg-cobble-950/60 border border-cobble-800/80">
                <strong className="text-white block mb-0.5">IVs (0 a 31)</strong>
                Genes individuais de cada Pokémon. Um IV 31 garante o potencial máximo no atributo.
              </div>
              <div className="p-2.5 rounded-lg bg-cobble-950/60 border border-cobble-800/80">
                <strong className="text-white block mb-0.5">EVs (0 a 252 · máx. 510)</strong>
                Pontos de esforço ganhos em batalha/vitaminas. A cada 4 EVs, +1 ponto no Nível 100.
              </div>
              <div className="p-2.5 rounded-lg bg-cobble-950/60 border border-cobble-800/80">
                <strong className="text-white block mb-0.5">Notação ⌊x⌋</strong>
                Arredondamento para baixo (floor), aplicado exatamente em cada etapa como nos jogos oficiais.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Pokémon Picker Modal */}
      {pickerSlotIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-cobble-900 border border-cobble-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-cobble-800">
              <h2 className="text-lg font-black text-white">
                Escolher {pickerSlotIndex + 1}º Pokémon
              </h2>
              <button
                type="button"
                onClick={() => setPickerSlotIndex(null)}
                aria-label="Fechar seleção"
                className="p-1.5 rounded-lg text-cobble-400 hover:text-white hover:bg-cobble-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-cobble-800">
              <div className="relative">
                <Search className="w-4 h-4 text-cobble-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Buscar por nome ou número (ex: garchomp, 445)..."
                  className="w-full bg-cobble-950 border border-cobble-700 focus:border-yellow-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-cobble-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {pickerResults.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPokemon(pickerSlotIndex, p.id)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-cobble-950/70 hover:bg-cobble-800 border border-cobble-800 hover:border-yellow-400/50 text-left transition-all cursor-pointer"
                >
                  <img
                    src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`}
                    alt={p.name}
                    loading="lazy"
                    className="w-10 h-10 object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono text-yellow-400 font-bold block">
                      #{p.id}
                    </span>
                    <span className="text-xs font-bold text-white truncate block">
                      {formatPokemonName(p.name)}
                    </span>
                  </div>
                </button>
              ))}
              {pickerResults.length === 0 && (
                <p className="col-span-full text-center text-sm text-cobble-400 py-8">
                  Nenhum Pokémon encontrado para "{pickerQuery}".
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
