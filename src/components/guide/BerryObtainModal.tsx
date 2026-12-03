import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Sprout, Swords, Package, GitMerge, Trees, ExternalLink } from 'lucide-react';
import type { BerryData } from '../../data/berries';
import {
  cobblemonService,
  type CobblemonItemSource,
  type RaidTierInfo
} from '../../services/cobblemon';
import { ItemIcon } from '../ui/ItemIcon';

interface BerryObtainModalProps {
  berry: BerryData | null;
  onClose: () => void;
}

export function BerryObtainModal({ berry, onClose }: BerryObtainModalProps) {
  const [itemLoot, setItemLoot] = useState<Record<string, CobblemonItemSource[]>>({});
  const [raidTiers, setRaidTiers] = useState<RaidTierInfo[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!berry) return;
    let active = true;
    setLoading(true);
    Promise.all([cobblemonService.getAllItemLoot(), cobblemonService.getRaidsData()]).then(
      ([lootData, raidsData]) => {
        if (!active) return;
        setItemLoot(lootData || {});
        setRaidTiers(raidsData?.tiers || []);
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, [berry]);

  useEffect(() => {
    if (!berry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [berry, onClose]);

  const itemId = berry ? `cobblemon:${berry.id}_berry` : '';

  const pokemonSources = useMemo(() => {
    if (!itemId) return [];
    return itemLoot[itemId] || [];
  }, [itemLoot, itemId]);

  const matchingRaidTiers = useMemo(() => {
    if (!itemId) return [];
    return raidTiers
      .map((tier) => {
        const entry = tier.lootItems.find((li) => li.item === itemId);
        return entry ? { tier, count: entry.count } : null;
      })
      .filter((x): x is { tier: RaidTierInfo; count: string } => x !== null);
  }, [raidTiers, itemId]);

  if (!berry) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Onde obter ${berry.name}`}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-cobble-700 bg-cobble-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-cobble-900/95 backdrop-blur border-b border-cobble-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-cobble-950 border border-cobble-700 flex items-center justify-center shrink-0">
              <ItemIcon itemId={itemId} alt={berry.name} className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-yellow-400">
                Onde Obter · {berry.categoryLabel}
              </div>
              <h3 className="text-lg font-bold text-white truncate">{berry.name}</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-cobble-950 border border-cobble-800 text-cobble-400 hover:text-white hover:border-cobble-600 transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Wild Trees & Farming */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-cobble-950/80 border border-cobble-800 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <Trees className="w-4 h-4" />
                Árvores Selvagens
              </div>
              <p className="text-xs text-cobble-200 leading-relaxed">{berry.obtain.wildTrees}</p>
            </div>

            <div className="rounded-xl bg-cobble-950/80 border border-cobble-800 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-400 uppercase tracking-wider">
                <Sprout className="w-4 h-4" />
                Baús & Cultivo
              </div>
              <p className="text-xs text-cobble-200 leading-relaxed">
                {berry.obtain.chestsAndFarming}
              </p>
            </div>
          </div>

          {/* Mutations */}
          {berry.obtain.mutations && berry.obtain.mutations.length > 0 && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider">
                <GitMerge className="w-4 h-4" />
                Mutação / Cruzamento em Plantação
              </div>
              <p className="text-xs text-cobble-300">
                Plante as duas bagas abaixo lado a lado para ter chance de mutar para{' '}
                <strong className="text-white">{berry.name}</strong>:
              </p>
              <div className="flex flex-wrap gap-2">
                {berry.obtain.mutations.map((recipe, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cobble-950/90 border border-amber-500/30 text-xs text-amber-100"
                  >
                    <ItemIcon
                      itemId={`cobblemon:${recipe.parents[0]}_berry`}
                      className="w-4 h-4"
                    />
                    <span>+</span>
                    <ItemIcon
                      itemId={`cobblemon:${recipe.parents[1]}_berry`}
                      className="w-4 h-4"
                    />
                    <span className="ml-1">{recipe.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Raids */}
          <div className="rounded-xl bg-cobble-950/80 border border-cobble-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-fuchsia-300 uppercase tracking-wider">
                <Swords className="w-4 h-4" />
                Recompensas de Raid (Cobblemon Raid Dens)
              </div>
              <Link
                to="/guia?tab=raids"
                onClick={onClose}
                className="text-xs text-fuchsia-300 hover:text-fuchsia-200 inline-flex items-center gap-1"
              >
                Abrir guia de Raids
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="h-8 rounded-lg bg-cobble-900 animate-pulse" />
            ) : matchingRaidTiers.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {matchingRaidTiers.map(({ tier, count }) => (
                  <span
                    key={tier.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-fuchsia-500/15 border border-fuchsia-500/30 text-xs text-fuchsia-200 font-semibold"
                  >
                    {tier.label} (Lv. {tier.bossLevel})
                    <span className="text-fuchsia-300 font-mono">x{count}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-cobble-400">
                Não aparece nas tabelas de loot fixo de Raid; obtenha por árvores selvagens,
                drops de Pokémon ou mutação.
              </p>
            )}
          </div>

          {/* Pokemon Drops */}
          <div className="rounded-xl bg-cobble-950/80 border border-cobble-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-yellow-300 uppercase tracking-wider">
                <Package className="w-4 h-4" />
                Drops de Pokémon Selvagens
              </div>
              <span className="text-xs text-cobble-400">
                {pokemonSources.length}{' '}
                {pokemonSources.length === 1 ? 'espécie' : 'espécies'}
              </span>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-lg bg-cobble-900 animate-pulse" />
                ))}
              </div>
            ) : pokemonSources.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {pokemonSources.map((src) => (
                  <Link
                    key={src.pokemonId}
                    to={`/pokemon/${src.pokemonId}`}
                    onClick={onClose}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-cobble-900/90 hover:bg-cobble-800 border border-cobble-800 hover:border-yellow-500/40 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${src.pokemonId}.png`}
                        alt={src.pokemonName}
                        className="w-8 h-8 object-contain shrink-0"
                        loading="lazy"
                      />
                      <span className="text-xs font-semibold text-white truncate">
                        {src.pokemonName}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] font-mono text-yellow-300">
                        {src.percentage}%
                      </div>
                      <div className="text-[10px] font-mono text-cobble-400">
                        x{src.quantityRange}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-cobble-400">
                Nenhum Pokémon selvagem dropa {berry.name} diretamente no Cobbleverse 1.8.4.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
