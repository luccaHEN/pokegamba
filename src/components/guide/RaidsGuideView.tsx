import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Swords,
  Search,
  ChevronDown,
  ChevronUp,
  Users,
  Sparkles,
  Heart,
  Coins,
  Shield,
  Package,
  ExternalLink,
  X
} from 'lucide-react';
import {
  cobblemonService,
  type CobbleverseRaidsData,
  type RaidBossInfo,
  type RaidTierInfo
} from '../../services/cobblemon';
import { ItemIcon } from '../ui/ItemIcon';
import { formatItemName } from '../../utils/itemFormatter';
import { PokemonTypeBadge, TYPE_TRANSLATIONS } from '../pokemon/PokemonTypeBadge';
import { cn } from '../../utils/cn';

const TIER_STYLES: Record<string, { badge: string; border: string; glow: string }> = {
  TIER_ONE: {
    badge: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
    border: 'border-slate-500/30',
    glow: 'from-slate-500/10'
  },
  TIER_TWO: {
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    border: 'border-emerald-500/30',
    glow: 'from-emerald-500/10'
  },
  TIER_THREE: {
    badge: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
    border: 'border-sky-500/30',
    glow: 'from-sky-500/10'
  },
  TIER_FOUR: {
    badge: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
    border: 'border-violet-500/30',
    glow: 'from-violet-500/10'
  },
  TIER_FIVE: {
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
    border: 'border-amber-500/30',
    glow: 'from-amber-500/10'
  },
  TIER_SIX: {
    badge: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
    border: 'border-rose-500/30',
    glow: 'from-rose-500/10'
  },
  TIER_SEVEN: {
    badge: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/40',
    border: 'border-fuchsia-500/40',
    glow: 'from-fuchsia-500/15'
  }
};

const FEATURE_LABELS: Record<string, { label: string; style: string }> = {
  DEFAULT: { label: 'Padrão', style: 'bg-cobble-800 text-cobble-300 border-cobble-700' },
  MEGA: { label: 'Mega', style: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30' },
  DYNAMAX: { label: 'Dynamax / G-Max', style: 'bg-rose-500/20 text-rose-300 border-rose-500/30' }
};

export function formatBossDisplayName(boss: RaidBossInfo): string {
  return boss.id
    .split('_')
    .map((part) => {
      if (part === 'gmax') return 'G-Max';
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

export function formatRaidMove(move: string | string[]): { label: string; isPool: boolean } {
  if (Array.isArray(move)) {
    return { label: 'Golpe TM / Pool', isPool: true };
  }
  const clean = move
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { label: clean, isPool: false };
}

const PAGE_SIZE = 36;

export function RaidsGuideView() {
  const [data, setData] = useState<CobbleverseRaidsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedTier, setExpandedTier] = useState<string | null>('TIER_SEVEN');

  const [search, setSearch] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('ALL');
  const [selectedFeature, setSelectedFeature] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    let active = true;
    cobblemonService.getRaidsData().then((res) => {
      if (active) {
        setData(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const tierMap = useMemo(() => {
    const map = new Map<string, RaidTierInfo>();
    data?.tiers.forEach((t) => map.set(t.id, t));
    return map;
  }, [data]);

  const availableTypes = useMemo(() => {
    if (!data) return [];
    const set = new Set<string>();
    data.bosses.forEach((b) => {
      if (b.type) set.add(b.type.toLowerCase());
    });
    return Array.from(set).sort();
  }, [data]);

  const filteredBosses = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.bosses.filter((boss) => {
      if (selectedTier !== 'ALL' && boss.tier !== selectedTier) return false;
      if (selectedFeature !== 'ALL' && boss.feature !== selectedFeature) return false;
      if (selectedType !== 'ALL' && boss.type.toLowerCase() !== selectedType) return false;
      if (q) {
        const displayName = formatBossDisplayName(boss).toLowerCase();
        const moveMatch = boss.moves.some((m) =>
          typeof m === 'string' && m.toLowerCase().includes(q)
        );
        if (
          !boss.id.toLowerCase().includes(q) &&
          !boss.species.toLowerCase().includes(q) &&
          !displayName.includes(q) &&
          !moveMatch
        ) {
          return false;
        }
      }
      return true;
    });
  }, [data, search, selectedTier, selectedFeature, selectedType]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, selectedTier, selectedFeature, selectedType]);

  const visibleBosses = useMemo(
    () => filteredBosses.slice(0, visibleCount),
    [filteredBosses, visibleCount]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-2xl bg-cobble-900/60 border border-cobble-800 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-cobble-900/60 border border-cobble-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-cobble-800 bg-cobble-900/70 p-8 text-center text-cobble-400">
        Não foi possível carregar os dados do Cobblemon Raid Dens.
      </div>
    );
  }

  const hasFilters =
    search.trim() !== '' ||
    selectedTier !== 'ALL' ||
    selectedFeature !== 'ALL' ||
    selectedType !== 'ALL';

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Intro Banner */}
      <div className="rounded-2xl border border-cobble-700/70 bg-gradient-to-br from-cobble-900 via-cobble-900 to-fuchsia-950/30 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-300 text-xs font-semibold">
              <Swords className="w-3.5 h-3.5" />
              Cobblemon Raid Dens · Cobbleverse 1.8.4
            </div>
            <h2 className="text-2xl font-bold text-white">Tiers, Chefes e Recompensas de Raid</h2>
            <p className="text-sm text-cobble-300 max-w-2xl">
              Consulte todos os {data.tiers.length} tiers configurados no modpack, multiplicadores de vida, IVs garantidos, chance de Hidden Ability, loot por tier e os {data.bosses.length} Raid Bosses disponíveis (incluindo Mega Evoluções e formas Dynamax/G-Max).
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl bg-cobble-950/70 border border-cobble-800 px-3.5 py-2.5 text-center">
              <div className="text-lg font-bold text-white">{data.tiers.length}</div>
              <div className="text-[11px] text-cobble-400">Tiers</div>
            </div>
            <div className="rounded-xl bg-cobble-950/70 border border-cobble-800 px-3.5 py-2.5 text-center">
              <div className="text-lg font-bold text-fuchsia-300">
                {data.bosses.filter((b) => b.feature === 'MEGA').length}
              </div>
              <div className="text-[11px] text-cobble-400">Mega Bosses</div>
            </div>
            <div className="rounded-xl bg-cobble-950/70 border border-cobble-800 px-3.5 py-2.5 text-center">
              <div className="text-lg font-bold text-rose-300">
                {data.bosses.filter((b) => b.feature === 'DYNAMAX').length}
              </div>
              <div className="text-[11px] text-cobble-400">G-Max Bosses</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tiers Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            Tiers e Tabelas de Loot
          </h3>
          <span className="text-xs text-cobble-400">Clique em um tier para expandir o loot</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data.tiers.map((tier) => {
            const style = TIER_STYLES[tier.id] || TIER_STYLES.TIER_ONE;
            const isExpanded = expandedTier === tier.id;
            const haPercent = Math.round(tier.haRate * 100);
            const bossCount = data.bosses.filter((b) => b.tier === tier.id).length;

            return (
              <div
                key={tier.id}
                className={cn(
                  'rounded-2xl border bg-gradient-to-br to-cobble-900/95 bg-cobble-900/80 transition-all overflow-hidden',
                  style.border,
                  style.glow
                )}
              >
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'px-3 py-1 rounded-lg text-xs font-bold border uppercase tracking-wider',
                          style.badge
                        )}
                      >
                        {tier.label}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-white">
                          Boss Lv. {tier.bossLevel} · Captura Lv. {tier.rewardLevel}
                        </div>
                        <div className="text-xs text-cobble-400">
                          {bossCount} bosses neste tier
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedTier(tier.id)}
                      className="text-xs px-2.5 py-1 rounded-lg bg-cobble-800 hover:bg-cobble-700 text-cobble-200 border border-cobble-700 transition-colors cursor-pointer"
                    >
                      Filtrar bosses
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="rounded-xl bg-cobble-950/60 border border-cobble-800/80 p-2.5">
                      <div className="text-cobble-400 flex items-center gap-1 mb-0.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        IVs / HA
                      </div>
                      <div className="font-semibold text-white">
                        {tier.ivs === 0 ? 'Aleatórios' : `${tier.ivs} IVs`} · {haPercent}% HA
                      </div>
                    </div>

                    <div className="rounded-xl bg-cobble-950/60 border border-cobble-800/80 p-2.5">
                      <div className="text-cobble-400 flex items-center gap-1 mb-0.5">
                        <Heart className="w-3.5 h-3.5 text-rose-400" />
                        HP Boss
                      </div>
                      <div className="font-semibold text-white">
                        {tier.healthMultiplier}x (+{tier.multiplayerHealthMultiplier}x/player)
                      </div>
                    </div>

                    <div className="rounded-xl bg-cobble-950/60 border border-cobble-800/80 p-2.5">
                      <div className="text-cobble-400 flex items-center gap-1 mb-0.5">
                        <Users className="w-3.5 h-3.5 text-sky-400" />
                        Jogadores
                      </div>
                      <div className="font-semibold text-white">
                        Máx. {tier.maxPlayers}
                      </div>
                    </div>

                    <div className="rounded-xl bg-cobble-950/60 border border-cobble-800/80 p-2.5">
                      <div className="text-cobble-400 flex items-center gap-1 mb-0.5">
                        <Coins className="w-3.5 h-3.5 text-emerald-400" />
                        CobbleDollars
                      </div>
                      <div className="font-semibold text-emerald-300">
                        {tier.currency.toLocaleString('pt-BR')}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedTier(isExpanded ? null : tier.id)}
                    className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-cobble-950/70 hover:bg-cobble-800/70 border border-cobble-800 text-xs font-medium text-cobble-200 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-amber-400" />
                      Recompensas do {tier.label} ({tier.lootItems.length} itens possíveis)
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-cobble-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-cobble-400" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 max-h-72 overflow-y-auto pr-1">
                      {tier.lootItems.map((li) => (
                        <div
                          key={li.item}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-cobble-950/80 border border-cobble-800/70 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <ItemIcon itemId={li.item} className="w-5 h-5 shrink-0" />
                            <span className="text-cobble-100 truncate">
                              {formatItemName(li.item).name}
                            </span>
                          </div>
                          <span className="text-cobble-400 font-mono shrink-0">
                            x{li.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bosses Catalog */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Swords className="w-5 h-5 text-fuchsia-400" />
            Catálogo de Raid Bosses
          </h3>
          <span className="text-xs text-cobble-400">
            Exibindo {visibleBosses.length} de {filteredBosses.length} bosses
          </span>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-cobble-800 bg-cobble-900/70 p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 text-cobble-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar boss ou golpe (ex: charizard, mega, flareblitz)..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-cobble-950 border border-cobble-800 text-sm text-white placeholder:text-cobble-500 focus:outline-none focus:border-fuchsia-500/60"
              />
            </div>

            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
              className="px-3 py-2 rounded-xl bg-cobble-950 border border-cobble-800 text-sm text-white focus:outline-none focus:border-fuchsia-500/60"
            >
              <option value="ALL">Todos os Tiers</option>
              {data.tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} (Lv. {t.bossLevel})
                </option>
              ))}
            </select>

            <select
              value={selectedFeature}
              onChange={(e) => setSelectedFeature(e.target.value)}
              className="px-3 py-2 rounded-xl bg-cobble-950 border border-cobble-800 text-sm text-white focus:outline-none focus:border-fuchsia-500/60"
            >
              <option value="ALL">Todas as Formas</option>
              <option value="DEFAULT">Padrão</option>
              <option value="MEGA">Mega Evolução</option>
              <option value="DYNAMAX">Dynamax / G-Max</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-cobble-400 mr-1">Tipo da Raid:</span>
            <button
              type="button"
              onClick={() => setSelectedType('ALL')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer',
                selectedType === 'ALL'
                  ? 'bg-cobble-100 text-cobble-950 border-white'
                  : 'bg-cobble-950 text-cobble-300 border-cobble-800 hover:border-cobble-700'
              )}
            >
              Todos
            </button>
            {availableTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer capitalize',
                  selectedType === type
                    ? 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/50'
                    : 'bg-cobble-950 text-cobble-300 border-cobble-800 hover:border-cobble-700'
                )}
              >
                {TYPE_TRANSLATIONS[type] || type}
              </button>
            ))}

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedTier('ALL');
                  setSelectedFeature('ALL');
                  setSelectedType('ALL');
                }}
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Limpar filtros
              </button>
            )}
          </div>
        </div>

        {/* Boss Cards */}
        {visibleBosses.length === 0 ? (
          <div className="rounded-2xl border border-cobble-800 bg-cobble-900/60 p-8 text-center text-cobble-400">
            Nenhum Raid Boss encontrado com esses filtros.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleBosses.map((boss) => {
              const tierInfo = tierMap.get(boss.tier);
              const tierStyle = TIER_STYLES[boss.tier] || TIER_STYLES.TIER_ONE;
              const featureInfo = FEATURE_LABELS[boss.feature] || {
                label: boss.feature,
                style: 'bg-cobble-800 text-cobble-200 border-cobble-700'
              };
              const isMegaLoot = boss.lootTable?.includes('mega');

              return (
                <div
                  key={`${boss.id}-${boss.tier}`}
                  className="rounded-2xl border border-cobble-800 bg-cobble-900/80 hover:border-cobble-700 transition-colors p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-16 rounded-xl bg-cobble-950 border border-cobble-800 flex items-center justify-center shrink-0 overflow-hidden">
                      {boss.pokemonId ? (
                        <img
                          src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${boss.pokemonId}.png`}
                          alt={formatBossDisplayName(boss)}
                          className="w-14 h-14 object-contain"
                          loading="lazy"
                        />
                      ) : (
                        <Swords className="w-6 h-6 text-cobble-500" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-white truncate">
                          {formatBossDisplayName(boss)}
                        </h4>
                        {boss.pokemonId && (
                          <Link
                            to={`/pokemon/${boss.pokemonId}`}
                            className="text-xs text-cobble-400 hover:text-white inline-flex items-center gap-1 shrink-0"
                            title="Ver Pokédex"
                          >
                            #{String(boss.pokemonId).padStart(3, '0')}
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-md text-[11px] font-bold border',
                            tierStyle.badge
                          )}
                        >
                          {tierInfo?.label || boss.tier}
                        </span>
                        <PokemonTypeBadge type={boss.type} />
                        {boss.feature !== 'DEFAULT' && (
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-md text-[11px] font-semibold border',
                              featureInfo.style
                            )}
                          >
                            {featureInfo.label}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Moves */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-cobble-400 uppercase tracking-wider">
                      Golpes da Raid
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {boss.moves.map((move, idx) => {
                        const formatted = formatRaidMove(move);
                        return (
                          <span
                            key={idx}
                            className={cn(
                              'px-2 py-0.5 rounded-md text-xs border',
                              formatted.isPool
                                ? 'bg-cobble-950/60 text-cobble-400 border-cobble-800 italic'
                                : 'bg-cobble-950 text-cobble-200 border-cobble-800'
                            )}
                          >
                            {formatted.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Special Loot */}
                  {(boss.lootItems.length > 0 || isMegaLoot) && (
                    <div className="pt-2 border-t border-cobble-800/80 space-y-1.5">
                      <div className="text-[11px] font-medium text-amber-300 flex items-center gap-1">
                        <Package className="w-3.5 h-3.5" />
                        {isMegaLoot && boss.lootItems.length === 0
                          ? 'Loot Especial: Tabela Mega Boss'
                          : 'Loot Específico do Boss'}
                      </div>
                      {boss.lootItems.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {boss.lootItems.slice(0, 6).map((li) => (
                            <span
                              key={li.item}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cobble-950 border border-cobble-800 text-[11px] text-cobble-200"
                            >
                              <ItemIcon itemId={li.item} className="w-4 h-4" />
                              {formatItemName(li.item).name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {visibleCount < filteredBosses.length && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="px-5 py-2.5 rounded-xl bg-cobble-800 hover:bg-cobble-700 text-sm font-semibold text-white border border-cobble-700 transition-colors cursor-pointer"
            >
              Carregar mais ({filteredBosses.length - visibleCount} restantes)
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
