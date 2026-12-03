import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Search, Package, Users, ChevronDown, ChevronUp, X } from 'lucide-react';
import { cobblemonService } from '../../services/cobblemon';
import type { CobbleworkersData, CobbleworkerJob } from '../../services/cobblemon';
import { COBBLEWORKER_JOB_META } from '../../data/cobbleworkersMeta';
import { formatItemName } from '../../utils/itemFormatter';
import { ItemIcon } from '../ui/ItemIcon';
import { cn } from '../../utils/cn';

type CategoryFilter = 'all' | 'harvest' | 'loot' | 'utility' | 'generator';

export function CobbleworkersGuideView() {
  const [data, setData] = useState<CobbleworkersData | null>(null);
  const [dropsMap, setDropsMap] = useState<Record<number, { id: number; name: string }>>({});
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [expandedJob, setExpandedJob] = useState<string | null>(null);
  const [selectedJobForPokemon, setSelectedJobForPokemon] = useState<CobbleworkerJob | null>(null);
  const [pokemonSearch, setPokemonSearch] = useState('');

  useEffect(() => {
    cobblemonService.getCobbleworkersData().then(setData);
    cobblemonService.getAllPokemonDrops().then((d) => {
      if (d) setDropsMap(d);
    });
  }, []);

  const filteredJobs = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();

    return data.jobs.filter((job) => {
      const meta = COBBLEWORKER_JOB_META[job.id];
      if (category !== 'all' && meta?.category !== category) return false;
      if (!q) return true;

      const matchMeta =
        meta?.title.toLowerCase().includes(q) ||
        meta?.description.toLowerCase().includes(q) ||
        meta?.pastureOutput.toLowerCase().includes(q);
      const matchReq =
        job.requirements.types.some((t) => t.includes(q)) ||
        job.requirements.abilities.some((a) => a.includes(q)) ||
        job.requirements.moves.some((m) => m.includes(q)) ||
        job.requirements.species.some((s) => s.includes(q));
      const matchLoot = job.lootItems.some((li) =>
        formatItemName(li.item).name.toLowerCase().includes(q) || li.item.toLowerCase().includes(q)
      );
      return job.id.includes(q) || Boolean(matchMeta) || matchReq || matchLoot;
    });
  }, [data, search, category]);

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const renderRequirements = (job: CobbleworkerJob) => {
    const badges: string[] = [];
    job.requirements.types.forEach((t) => badges.push(`Tipo: ${t}`));
    job.requirements.abilities.forEach((a) => badges.push(`Habilidade: ${a}`));
    if (job.requirements.moves.length > 0) {
      badges.push(`Golpe: ${job.requirements.moves.slice(0, 3).join(', ')}${job.requirements.moves.length > 3 ? '...' : ''}`);
    }
    job.requirements.species.forEach((s) => badges.push(`Espécie: ${s}`));
    if (job.requirements.conditions.includes('IN_WATER')) badges.push('Na água');
    return badges;
  };

  return (
    <div className="space-y-6">
      {/* Header info from modpack config */}
      <div className="bg-cobble-800/80 border border-cobble-700 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black text-white">
              Trabalhos na Pasture Block (Cobbleworkers)
            </h2>
          </div>
          <p className="text-xs text-cobble-300 leading-relaxed">
            No Cobbleverse, Pokémon colocados em uma <strong>Pasture Block</strong> executam tarefas automáticas conforme seu <strong>Tipo</strong>, <strong>Habilidade</strong>, <strong>Golpes</strong> ou <strong>Espécie</strong> e depositam os itens em baús próximos (ou no baú marcado com o <em>Worker Inventory Selector</em>).
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-xl bg-cobble-900 border border-cobble-700 text-cobble-200">
            Alcance: <strong className="text-amber-400">{data.config.areaScanRadius ?? 8}</strong>H ×{' '}
            <strong className="text-amber-400">{data.config.areaScanHeight ?? 5}</strong>V blocos
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-cobble-900 border border-cobble-700 text-cobble-200">
            Trabalhos: <strong className="text-emerald-400">{data.jobs.length}</strong>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-cobble-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar trabalho, tipo (ex: fire), habilidade (ex: pickup) ou item..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cobble-900 border border-cobble-700 text-sm text-white placeholder-cobble-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'harvest', label: 'Colheita' },
              { id: 'loot', label: 'Loot / Baú' },
              { id: 'generator', label: 'Geradores' },
              { id: 'utility', label: 'Utilidade' }
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={cn(
                'px-3 py-2 rounded-xl text-xs font-bold border transition-colors',
                category === cat.id
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-cobble-900 border-cobble-700 text-cobble-400 hover:text-white'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredJobs.map((job) => {
          const meta = COBBLEWORKER_JOB_META[job.id];
          const badges = renderRequirements(job);
          const isExpanded = expandedJob === job.id;

          return (
            <div
              key={job.id}
              className="bg-cobble-800/75 border border-cobble-700 rounded-2xl p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-cobble-950/90 border border-cobble-700/80 flex items-center justify-center shrink-0">
                      <ItemIcon
                        itemId={meta?.iconItemId || 'minecraft:chest'}
                        alt={meta?.title || job.id}
                        className="w-6 h-6"
                      />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white">{meta?.title || job.id}</h3>
                      <span className="text-[10px] font-mono text-cobble-400">{job.fullId}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-cobble-300 leading-relaxed">
                  {meta?.description || 'Trabalho automático do Cobbleworkers.'}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {badges.map((b, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 capitalize"
                    >
                      {b}
                    </span>
                  ))}
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-cobble-900 text-cobble-300 border border-cobble-700 flex items-center gap-1">
                    <Users className="w-3 h-3 text-cobble-400" />
                    {job.pokemonIds.length} Pokémon
                  </span>
                </div>

                <div className="bg-cobble-900/90 border border-cobble-700/70 rounded-xl p-2.5 text-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-0.5 flex items-center gap-1">
                    <Package className="w-3 h-3" />
                    Produção / Drop na Pasture Block:
                  </div>
                  <div className="text-cobble-200">{meta?.pastureOutput || 'Itens no baú da Pasture'}</div>
                </div>
              </div>

              <div className="pt-2 border-t border-cobble-700/60">
                <button
                  type="button"
                  onClick={() => setExpandedJob(isExpanded ? null : job.id)}
                  className="w-full flex items-center justify-between text-xs font-bold text-amber-300 hover:text-amber-200"
                >
                  <span>
                    {isExpanded ? 'Ocultar detalhes' : 'Ver Pokémon compatíveis e itens'}
                  </span>
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {isExpanded && (
                  <div className="mt-3 space-y-3">
                    {job.lootItems.length > 0 && (
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-wider text-cobble-400 mb-1.5">
                          Itens da Loot Table ({job.lootItems.length})
                        </div>
                        <div className="max-h-40 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                          {job.lootItems.map((li, idx) => (
                            <div
                              key={`${li.item}-${idx}`}
                              className="flex items-center justify-between text-[11px] bg-cobble-950/80 px-2.5 py-1 rounded-lg border border-cobble-800"
                            >
                              <span className="flex items-center gap-2 text-cobble-200 truncate pr-2">
                                <ItemIcon itemId={li.item} alt={formatItemName(li.item).name} className="w-4 h-4" />
                                <span className="truncate">{formatItemName(li.item).name}</span>
                              </span>
                              <span className="text-[10px] font-mono text-cobble-400 shrink-0">
                                x{li.count} • {li.chance}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-cobble-400">
                          Pokémon compatíveis ({job.pokemonIds.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPokemonSearch('');
                            setSelectedJobForPokemon(job);
                          }}
                          className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                        >
                          Ver todos e pesquisar ({job.pokemonIds.length})
                        </button>
                      </div>
                      <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5 pr-1 custom-scrollbar">
                        {job.pokemonIds.slice(0, 24).map((pid) => {
                          const pName = data.pokemonNames?.[pid] || dropsMap[pid]?.name || '';
                          return (
                            <Link
                              key={pid}
                              to={`/pokemon/${pid}`}
                              className="text-[11px] px-2 py-0.5 rounded-md bg-cobble-900 hover:bg-cobble-700 text-cobble-200 border border-cobble-700 capitalize transition-colors"
                            >
                              #{pid} {pName}
                            </Link>
                          );
                        })}
                        {job.pokemonIds.length > 24 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPokemonSearch('');
                              setSelectedJobForPokemon(job);
                            }}
                            className="text-[11px] text-amber-300 hover:text-amber-200 px-2 py-0.5 rounded-md bg-cobble-950/70 border border-cobble-700 cursor-pointer"
                          >
                            +{job.pokemonIds.length - 24} outros...
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: All Compatible Pokémon with Search */}
      {selectedJobForPokemon && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedJobForPokemon(null)}
        >
          <div
            className="bg-cobble-900 border border-cobble-700 rounded-2xl max-w-2xl w-full max-h-[82vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-cobble-700/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-cobble-950 border border-cobble-700 flex items-center justify-center shrink-0">
                  <ItemIcon
                    itemId={COBBLEWORKER_JOB_META[selectedJobForPokemon.id]?.iconItemId || 'minecraft:chest'}
                    alt={COBBLEWORKER_JOB_META[selectedJobForPokemon.id]?.title || selectedJobForPokemon.id}
                    className="w-6 h-6"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white truncate">
                    {COBBLEWORKER_JOB_META[selectedJobForPokemon.id]?.title || selectedJobForPokemon.id}
                  </h3>
                  <p className="text-xs text-cobble-400">
                    {selectedJobForPokemon.pokemonIds.length} Pokémon compatíveis
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobForPokemon(null)}
                className="p-1.5 rounded-lg text-cobble-400 hover:text-white hover:bg-cobble-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-cobble-800">
              <div className="relative">
                <Search className="w-4 h-4 text-cobble-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pokemonSearch}
                  onChange={(e) => setPokemonSearch(e.target.value)}
                  placeholder="Pesquisar Pokémon por nome ou número (ex: Pikachu ou 25)..."
                  autoFocus
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-cobble-950 border border-cobble-700 text-sm text-white placeholder-cobble-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 custom-scrollbar">
              {selectedJobForPokemon.pokemonIds
                .filter((pid) => {
                  const q = pokemonSearch.trim().toLowerCase();
                  if (!q) return true;
                  const pName = (data.pokemonNames?.[pid] || dropsMap[pid]?.name || '').toLowerCase();
                  return pName.includes(q) || String(pid) === q || `#${pid}`.includes(q);
                })
                .map((pid) => {
                  const pName = data.pokemonNames?.[pid] || dropsMap[pid]?.name || `Pokémon #${pid}`;
                  return (
                    <Link
                      key={pid}
                      to={`/pokemon/${pid}`}
                      className="flex items-center gap-2 p-2 rounded-xl bg-cobble-800/60 hover:bg-cobble-700/80 border border-cobble-700/70 hover:border-amber-400/50 transition-colors"
                    >
                      <img
                        src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pid}.png`}
                        alt={pName}
                        loading="lazy"
                        className="w-8 h-8 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-amber-400">#{pid}</div>
                        <div className="text-xs font-bold text-white capitalize truncate">{pName}</div>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
