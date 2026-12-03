import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Swords, Sparkles, Coins, Users, Heart, Package, ArrowRight } from 'lucide-react';
import {
  cobblemonService,
  type RaidBossInfo,
  type RaidTierInfo
} from '../../services/cobblemon';
import { PokemonTypeBadge } from './PokemonTypeBadge';
import { ItemIcon } from '../ui/ItemIcon';
import { formatItemName } from '../../utils/itemFormatter';
import { formatBossDisplayName, formatRaidMove } from '../guide/RaidsGuideView';
import { cn } from '../../utils/cn';

interface PokemonRaidsProps {
  pokemonId: number;
  pokemonName: string;
}

export function PokemonRaids({ pokemonId, pokemonName }: PokemonRaidsProps) {
  const [bosses, setBosses] = useState<RaidBossInfo[]>([]);
  const [tiers, setTiers] = useState<RaidTierInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    cobblemonService.getRaidsData().then((data) => {
      if (!active) return;
      if (data) {
        setBosses(data.pokemonRaids[pokemonId] || []);
        setTiers(data.tiers || []);
      } else {
        setBosses([]);
        setTiers([]);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [pokemonId]);

  const tierMap = useMemo(() => {
    const map = new Map<string, RaidTierInfo>();
    tiers.forEach((t) => map.set(t.id, t));
    return map;
  }, [tiers]);

  if (loading) {
    return (
      <div className="pt-6 border-t border-cobble-700/70">
        <div className="h-24 rounded-2xl bg-cobble-950/60 border border-cobble-800 animate-pulse" />
      </div>
    );
  }

  if (bosses.length === 0) {
    return null;
  }

  return (
    <div className="pt-6 border-t border-cobble-700/70 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Swords className="w-5 h-5 text-fuchsia-400" />
            Cobblemon Raid Dens
          </h3>
          <p className="text-xs text-cobble-400 mt-0.5">
            {pokemonName} aparece como Raid Boss em {bosses.length}{' '}
            {bosses.length === 1 ? 'variação' : 'variações'} no modpack.
          </p>
        </div>

        <Link
          to="/guia?tab=raids"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-fuchsia-300 hover:text-fuchsia-200 transition-colors"
        >
          Ver guia completo de Raids
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bosses.map((boss) => {
          const tier = tierMap.get(boss.tier);
          const isMega = boss.feature === 'MEGA';
          const isDynamax = boss.feature === 'DYNAMAX';
          const isMegaLoot = boss.lootTable?.includes('mega');

          return (
            <div
              key={`${boss.id}-${boss.tier}`}
              className="rounded-2xl border border-cobble-800 bg-cobble-950/70 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-white">{formatBossDisplayName(boss)}</div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30">
                    {tier ? `${tier.label} · Lv. ${tier.bossLevel}` : boss.tier}
                  </span>
                  <PokemonTypeBadge type={boss.type} />
                  {(isMega || isDynamax) && (
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-md text-xs font-semibold border',
                        isMega
                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      )}
                    >
                      {isMega ? 'Mega' : 'Dynamax / G-Max'}
                    </span>
                  )}
                </div>
              </div>

              {tier && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="rounded-lg bg-cobble-900/80 border border-cobble-800 px-2.5 py-1.5">
                    <span className="text-cobble-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      IVs / HA
                    </span>
                    <span className="font-semibold text-white">
                      {tier.ivs === 0 ? 'Aleat.' : `${tier.ivs} IVs`} · {Math.round(tier.haRate * 100)}%
                    </span>
                  </div>
                  <div className="rounded-lg bg-cobble-900/80 border border-cobble-800 px-2.5 py-1.5">
                    <span className="text-cobble-400 flex items-center gap-1">
                      <Heart className="w-3 h-3 text-rose-400" />
                      HP
                    </span>
                    <span className="font-semibold text-white">{tier.healthMultiplier}x</span>
                  </div>
                  <div className="rounded-lg bg-cobble-900/80 border border-cobble-800 px-2.5 py-1.5">
                    <span className="text-cobble-400 flex items-center gap-1">
                      <Users className="w-3 h-3 text-sky-400" />
                      Players
                    </span>
                    <span className="font-semibold text-white">Máx. {tier.maxPlayers}</span>
                  </div>
                  <div className="rounded-lg bg-cobble-900/80 border border-cobble-800 px-2.5 py-1.5">
                    <span className="text-cobble-400 flex items-center gap-1">
                      <Coins className="w-3 h-3 text-emerald-400" />
                      Prêmio
                    </span>
                    <span className="font-semibold text-emerald-300">
                      {tier.currency.toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <div className="text-[11px] font-medium text-cobble-400 uppercase tracking-wider">
                  Golpes do Boss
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
                            ? 'bg-cobble-900/50 text-cobble-400 border-cobble-800 italic'
                            : 'bg-cobble-900 text-cobble-200 border-cobble-800'
                        )}
                      >
                        {formatted.label}
                      </span>
                    );
                  })}
                </div>
              </div>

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
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cobble-900 border border-cobble-800 text-[11px] text-cobble-200"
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
    </div>
  );
}
