import { useEffect, useState } from 'react';
import { Briefcase, Package, ChevronDown, ChevronUp, Swords } from 'lucide-react';
import { cobblemonService } from '../../services/cobblemon';
import type { CobbleworkerJob, CobblemonPokemonDrops } from '../../services/cobblemon';
import { COBBLEWORKER_JOB_META } from '../../data/cobbleworkersMeta';
import { formatItemName } from '../../utils/itemFormatter';
import { ItemIcon } from '../ui/ItemIcon';

interface CobbleworkersJobsProps {
  pokemonId: number;
  pokemonName: string;
}

export function CobbleworkersJobs({ pokemonId, pokemonName }: CobbleworkersJobsProps) {
  const [jobs, setJobs] = useState<{ job: CobbleworkerJob; reasons: string[] }[]>([]);
  const [drops, setDrops] = useState<CobblemonPokemonDrops | null>(null);
  const [pastureLoot, setPastureLoot] = useState<{
    perHour: number;
    maxFriendshipBonus: number;
    blacklist: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      cobblemonService.getPokemonCobbleworkers(pokemonId),
      cobblemonService.getPokemonDrops(pokemonId),
      cobblemonService.getCobbleworkersData()
    ]).then(([resJobs, resDrops, cwData]) => {
      if (active) {
        setJobs(resJobs);
        setDrops(resDrops);
        setPastureLoot(cwData?.pastureLoot || null);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [pokemonId]);

  if (loading) {
    return (
      <div className="bg-cobble-800/50 border border-cobble-700 rounded-2xl p-6 animate-pulse">
        <div className="h-5 w-48 bg-cobble-700 rounded mb-3" />
        <div className="h-20 bg-cobble-900/50 rounded-xl" />
      </div>
    );
  }

  const blacklistSet = new Set(pastureLoot?.blacklist || []);

  return (
    <div className="space-y-6">
      {/* PastureLoot + Combat Drops in Cobbleverse */}
      {drops && drops.entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-500/15 text-emerald-400 rounded-xl border border-emerald-500/30">
                <Swords className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white">
                  Drops na Pasture Block (PastureLoot) & Combate
                </h2>
                <p className="text-xs text-cobble-400 capitalize">
                  Itens que {pokemonName} dropa na Pasture Block ou ao ser derrotado/capturado
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-cobble-400">Max rolls: {drops.amount}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {drops.entries.map((entry, idx) => {
              const info = formatItemName(entry.item);
              const isBlacklistedInPasture = blacklistSet.has(entry.item);
              return (
                <div
                  key={`${entry.item}-${idx}`}
                  className="flex flex-col justify-between gap-2 p-3 rounded-xl bg-cobble-800/70 border border-cobble-700/80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-cobble-950/90 border border-cobble-700 flex items-center justify-center shrink-0">
                        <ItemIcon itemId={entry.item} alt={info.name} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{info.name}</div>
                        <div className="text-[10px] font-mono text-cobble-400 truncate">{entry.item}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] font-mono text-cobble-300">x{entry.quantityRange}</div>
                      <div className="text-[10px] font-bold text-emerald-400">{entry.percentage}%</div>
                    </div>
                  </div>
                  <div>
                    {isBlacklistedInPasture ? (
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-cobble-900 text-cobble-400 border border-cobble-700">
                        ⚔️ Apenas Combate/Captura (bloqueado na Pasture)
                      </span>
                    ) : (
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        ✅ Dropa na Pasture Block + Combate
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-amber-500/15 text-amber-400 rounded-xl border border-amber-500/30">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              Trabalhos Extras (Cobbleworkers)
            </h2>
            <p className="text-xs text-cobble-400 capitalize">
              Tarefas que {pokemonName} executa automaticamente se houver os blocos correspondentes perto da Pasture Block
            </p>
          </div>
        </div>
        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-cobble-900 border border-cobble-700 text-amber-300">
          {jobs.length} {jobs.length === 1 ? 'trabalho' : 'trabalhos'}
        </span>
      </div>

      {jobs.length === 0 ? (
        <div className="bg-cobble-900/60 border border-cobble-800 rounded-2xl p-5 text-sm text-cobble-400">
          Este Pokémon não possui trabalhos automáticos atribuídos no Cobbleworkers.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {jobs.map(({ job, reasons }) => {
            const meta = COBBLEWORKER_JOB_META[job.id];
            const isExpanded = expandedJobId === job.id;
            const hasLoot = job.lootItems && job.lootItems.length > 0;

            return (
              <div
                key={job.id}
                className="bg-cobble-800/70 border border-cobble-700/80 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-amber-500/40 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-cobble-950/90 border border-cobble-700/80 flex items-center justify-center shrink-0">
                        <ItemIcon
                          itemId={meta?.iconItemId || 'minecraft:chest'}
                          alt={meta?.title || job.id}
                          className="w-6 h-6"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-white truncate">
                          {meta?.title || job.id}
                        </h3>
                        <div className="flex flex-wrap gap-1 mt-0.5">
                          {reasons.map((r, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 capitalize"
                            >
                              {r}
                            </span>
                          ))}
                          {job.requirements.conditions.includes('IN_WATER') && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
                              Na água
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-cobble-300 leading-relaxed">
                    {meta?.description || 'Executa tarefa automática na área da Pasture Block.'}
                  </p>

                  <div className="bg-cobble-900/80 border border-cobble-700/60 rounded-xl p-2.5 text-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-0.5 flex items-center gap-1">
                      <Package className="w-3 h-3" />
                      Na Pasture Block:
                    </div>
                    <div className="text-cobble-200 font-medium">
                      {meta?.pastureOutput || 'Deposita itens coletados no inventário selecionado'}
                    </div>
                  </div>
                </div>

                {hasLoot && (
                  <div className="pt-1 border-t border-cobble-700/60">
                    <button
                      type="button"
                      onClick={() => setExpandedJobId(isExpanded ? null : job.id)}
                      className="w-full flex items-center justify-between text-xs font-bold text-amber-300 hover:text-amber-200 py-1"
                    >
                      <span>Ver itens possíveis ({job.lootItems.length})</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 max-h-48 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                        {job.lootItems.map((li, idx) => (
                          <div
                            key={`${li.item}-${idx}`}
                            className="flex items-center justify-between text-[11px] bg-cobble-950/70 px-2.5 py-1.5 rounded-lg border border-cobble-800"
                          >
                            <span className="flex items-center gap-2 text-cobble-200 font-medium truncate pr-2">
                              <ItemIcon itemId={li.item} alt={formatItemName(li.item).name} className="w-4 h-4" />
                              <span className="truncate">{formatItemName(li.item).name}</span>
                            </span>
                            <span className="text-[10px] font-mono text-cobble-400 shrink-0">
                              x{li.count} • {li.chance}%
                            </span>
                          </div>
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
    </div>
  );
}
