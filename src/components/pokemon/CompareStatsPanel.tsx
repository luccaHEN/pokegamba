import { useState } from 'react';
import { Crown, RotateCcw } from 'lucide-react';
import { COBBLEMON_NATURES } from '../../data/natures';
import type { Pokemon } from '../../types/pokemon';
import {
  EV_PRESETS,
  MAX_EV_PER_STAT,
  MAX_IV,
  MAX_TOTAL_EV,
  STAT_KEYS,
  calculateAllStats,
  clampEvWithBudget,
  clampIv,
  clampLevel,
  createUniformStats,
  getNatureById,
  getNatureMultiplier,
  getStatTotal,
  getTotalEvs,
  type PokemonBuildConfig,
  type StatKey,
} from '../../utils/statCalculator';
import { cn } from '../../utils/cn';

export const STAT_LABELS: Record<StatKey, { label: string; short: string }> = {
  hp: { label: 'HP', short: 'HP' },
  attack: { label: 'Ataque', short: 'ATK' },
  defense: { label: 'Defesa', short: 'DEF' },
  'special-attack': { label: 'Ataque Esp.', short: 'SPA' },
  'special-defense': { label: 'Defesa Esp.', short: 'SPD' },
  speed: { label: 'Velocidade', short: 'SPE' },
};

interface CompareStatsPanelProps {
  pokemon: Pokemon;
  mode: 'base' | 'calculator';
  build: PokemonBuildConfig;
  onChangeBuild: (updater: (prev: PokemonBuildConfig) => PokemonBuildConfig) => void;
  maxStats: Record<string, number>;
  comparedCount: number;
}

function getBaseStat(pokemon: Pokemon, statKey: StatKey): number {
  return pokemon.stats.find((s) => s.stat.name === statKey)?.base_stat ?? 0;
}

interface ClampedNumberInputProps {
  id?: string;
  ariaLabel?: string;
  value: number;
  min: number;
  max: number;
  onCommit: (next: number) => void;
  className?: string;
}

function ClampedNumberInput({
  id,
  ariaLabel,
  value,
  min,
  max,
  onCommit,
  className,
}: ClampedNumberInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      aria-label={ariaLabel}
      value={isFocused ? draft : String(value)}
      onFocus={(e) => {
        setIsFocused(true);
        setDraft(String(value));
        e.currentTarget.select();
      }}
      onChange={(e) => {
        const digitsOnly = e.target.value.replace(/\D/g, '');
        setDraft(digitsOnly);
        if (digitsOnly !== '') {
          const parsed = Number(digitsOnly);
          if (parsed >= min && parsed <= max) {
            onCommit(parsed);
          } else if (parsed > max) {
            onCommit(max);
          }
        }
      }}
      onBlur={() => {
        setIsFocused(false);
        const parsed = draft === '' ? min : Number(draft);
        onCommit(Math.max(min, Math.min(max, parsed)));
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}

export function CompareStatsPanel({
  pokemon,
  mode,
  build,
  onChangeBuild,
  maxStats,
  comparedCount,
}: CompareStatsPanelProps) {
  const nature = getNatureById(build.natureId);
  const calculatedStats = calculateAllStats(pokemon, build);
  const totalEvs = getTotalEvs(build.evs);
  const remainingEvs = MAX_TOTAL_EV - totalEvs;

  const baseTotal = STAT_KEYS.reduce((sum, k) => sum + getBaseStat(pokemon, k), 0);
  const calculatedTotal = getStatTotal(calculatedStats);
  const displayTotal = mode === 'calculator' ? calculatedTotal : baseTotal;
  const isBestTotal = comparedCount > 1 && displayTotal === maxStats.total;

  const handleEvChange = (statKey: StatKey, rawValue: number) => {
    onChangeBuild((prev) => {
      const clamped = clampEvWithBudget(prev.evs, statKey, rawValue);
      return {
        ...prev,
        evs: { ...prev.evs, [statKey]: clamped },
      };
    });
  };

  const handleIvChange = (statKey: StatKey, rawValue: number) => {
    onChangeBuild((prev) => ({
      ...prev,
      ivs: { ...prev.ivs, [statKey]: clampIv(rawValue) },
    }));
  };

  return (
    <div className="bg-cobble-950/70 border border-cobble-800 rounded-xl p-3.5 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-black uppercase tracking-wider text-cobble-400">
          {mode === 'calculator' ? `Stats Calculados (Lv. ${build.level})` : 'Stats Base'}
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1 text-xs font-black px-2 py-0.5 rounded-md border',
            isBestTotal
              ? 'bg-yellow-400/15 text-yellow-300 border-yellow-400/40'
              : 'bg-cobble-900 text-cobble-200 border-cobble-700'
          )}
        >
          {isBestTotal && <Crown className="w-3 h-3 text-yellow-400" />}
          Total: {displayTotal}
        </span>
      </div>

      {/* Build Config Controls (Calculator Mode) */}
      {mode === 'calculator' && (
        <div className="space-y-2.5 p-2.5 rounded-xl bg-cobble-900/80 border border-cobble-800">
          {/* Level & Nature */}
          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-2 items-center">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor={`level-${pokemon.id}`}
                className="text-[11px] font-bold text-cobble-400 uppercase"
              >
                Lv.
              </label>
              <ClampedNumberInput
                id={`level-${pokemon.id}`}
                ariaLabel="Nível do Pokémon"
                min={1}
                max={100}
                value={build.level}
                onCommit={(next) =>
                  onChangeBuild((prev) => ({
                    ...prev,
                    level: clampLevel(next),
                  }))
                }
                className="w-14 bg-cobble-950 border border-cobble-700 focus:border-yellow-400 rounded-lg px-2 py-1 text-xs font-mono font-bold text-white text-center focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onChangeBuild((prev) => ({ ...prev, level: 50 }))}
                className={cn(
                  'px-1.5 py-1 rounded-md text-[10px] font-black border transition-colors cursor-pointer',
                  build.level === 50
                    ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/40'
                    : 'bg-cobble-950 text-cobble-400 border-cobble-800 hover:text-white'
                )}
              >
                50
              </button>
              <button
                type="button"
                onClick={() => onChangeBuild((prev) => ({ ...prev, level: 100 }))}
                className={cn(
                  'px-1.5 py-1 rounded-md text-[10px] font-black border transition-colors cursor-pointer',
                  build.level === 100
                    ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/40'
                    : 'bg-cobble-950 text-cobble-400 border-cobble-800 hover:text-white'
                )}
              >
                100
              </button>
            </div>

            <select
              aria-label="Selecionar Nature"
              value={build.natureId}
              onChange={(e) =>
                onChangeBuild((prev) => ({ ...prev, natureId: e.target.value }))
              }
              className="w-full bg-cobble-950 border border-cobble-700 focus:border-yellow-400 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none cursor-pointer"
            >
              {COBBLEMON_NATURES.map((nat) => {
                const modLabel = nat.increasedStat
                  ? `+${STAT_LABELS[nat.increasedStat].short} / -${STAT_LABELS[nat.decreasedStat!].short}`
                  : 'Neutra';
                return (
                  <option key={nat.id} value={nat.id} className="bg-cobble-900 text-white">
                    {nat.name} ({modLabel})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Active Nature Summary */}
          {nature && (
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] px-1">
              {nature.increasedStat && nature.decreasedStat ? (
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                    {nature.increasedStatLabel}
                  </span>
                  <span className="font-bold text-red-400 bg-red-500/10 border border-red-500/30 px-1.5 py-0.5 rounded">
                    {nature.decreasedStatLabel}
                  </span>
                </div>
              ) : (
                <span className="text-cobble-400 font-semibold">Nature Neutra (sem alteração)</span>
              )}
            </div>
          )}

          {/* Quick IV & EV Presets */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-cobble-800/80">
            <button
              type="button"
              onClick={() =>
                onChangeBuild((prev) => ({ ...prev, ivs: createUniformStats(MAX_IV) }))
              }
              className="px-2 py-1 rounded-md bg-cobble-950 hover:bg-cobble-800 border border-cobble-700 text-[10px] font-bold text-cobble-200 transition-colors cursor-pointer"
            >
              31 IVs
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeBuild((prev) => ({ ...prev, ivs: createUniformStats(0) }))
              }
              className="px-2 py-1 rounded-md bg-cobble-950 hover:bg-cobble-800 border border-cobble-700 text-[10px] font-bold text-cobble-400 hover:text-white transition-colors cursor-pointer"
            >
              0 IVs
            </button>

            <select
              aria-label="Aplicar preset de EV"
              value=""
              onChange={(e) => {
                const preset = EV_PRESETS.find((p) => p.id === e.target.value);
                if (!preset) return;
                onChangeBuild((prev) => ({
                  ...prev,
                  evs: { ...preset.evs },
                  natureId: preset.suggestedNatureId ?? prev.natureId,
                }));
              }}
              className="flex-1 min-w-[130px] bg-cobble-950 border border-cobble-700 focus:border-yellow-400 rounded-md px-2 py-1 text-[10px] font-bold text-yellow-300 focus:outline-none cursor-pointer"
            >
              <option value="" disabled>
                Presets de EV / Build...
              </option>
              {EV_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id} className="bg-cobble-900 text-white">
                  {preset.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              title="Zerar EVs"
              onClick={() =>
                onChangeBuild((prev) => ({ ...prev, evs: createUniformStats(0) }))
              }
              className="p-1 rounded-md bg-cobble-950 hover:bg-cobble-800 border border-cobble-700 text-cobble-400 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {/* EV Budget Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-cobble-400 uppercase tracking-wider">EVs Alocados</span>
              <span className={cn(totalEvs >= 508 ? 'text-emerald-400' : 'text-cobble-200')}>
                {totalEvs} / {MAX_TOTAL_EV}{' '}
                <span className="text-cobble-400 font-normal">(restam {remainingEvs})</span>
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-cobble-950 overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  totalEvs >= 508 ? 'bg-emerald-400' : 'bg-sky-400'
                )}
                style={{ width: `${Math.min(100, (totalEvs / MAX_TOTAL_EV) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Stat Bars */}
      <div className="space-y-3">
        {STAT_KEYS.map((statKey) => {
          const baseVal = getBaseStat(pokemon, statKey);
          const finalVal = calculatedStats[statKey];
          const val = mode === 'calculator' ? finalVal : baseVal;
          const isBest = comparedCount > 1 && val === maxStats[statKey];

          const scaleCap =
            mode === 'calculator' ? Math.max(120, (maxStats[statKey] || val) * 1.1) : 180;
          const pct = Math.min(100, Math.round((val / scaleCap) * 100));

          const mult = mode === 'calculator' ? getNatureMultiplier(nature, statKey) : 1;
          const isBoosted = mult > 1;
          const isReduced = mult < 1;

          return (
            <div key={statKey} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={cn(
                      'font-bold truncate',
                      isBoosted
                        ? 'text-emerald-400'
                        : isReduced
                          ? 'text-red-400'
                          : 'text-cobble-300'
                    )}
                  >
                    {STAT_LABELS[statKey].label}
                  </span>
                  {isBoosted && (
                    <span className="text-[9px] font-black px-1 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      +10%
                    </span>
                  )}
                  {isReduced && (
                    <span className="text-[9px] font-black px-1 py-0.2 rounded bg-red-500/15 text-red-300 border border-red-500/30">
                      -10%
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {mode === 'calculator' && (
                    <span className="text-[10px] font-mono text-cobble-400">
                      Base {baseVal}
                    </span>
                  )}
                  <span
                    className={cn(
                      'font-mono font-black inline-flex items-center gap-1',
                      isBest ? 'text-yellow-400' : 'text-white'
                    )}
                  >
                    {isBest && <Crown className="w-3 h-3" />}
                    {val}
                  </span>
                </div>
              </div>

              <div className="h-2 rounded-full bg-cobble-900 overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    isBest
                      ? 'bg-yellow-400'
                      : isBoosted
                        ? 'bg-emerald-500'
                        : isReduced
                          ? 'bg-red-500/80'
                          : 'bg-sky-500/80'
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Per-stat IV & EV Inputs */}
              {mode === 'calculator' && (
                <div className="flex items-center gap-2 pt-0.5">
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[10px] font-bold text-cobble-400">IV</span>
                    <ClampedNumberInput
                      ariaLabel={`IV de ${STAT_LABELS[statKey].label}`}
                      min={0}
                      max={MAX_IV}
                      value={build.ivs[statKey]}
                      onCommit={(next) => handleIvChange(statKey, next)}
                      className="w-11 bg-cobble-900 border border-cobble-700 focus:border-yellow-400 rounded px-1.5 py-0.5 text-[11px] font-mono font-bold text-white text-center focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <span className="text-[10px] font-bold text-cobble-400 shrink-0">EV</span>
                    <input
                      type="range"
                      aria-label={`Slider EV de ${STAT_LABELS[statKey].label}`}
                      min={0}
                      max={MAX_EV_PER_STAT}
                      step={4}
                      value={build.evs[statKey]}
                      onChange={(e) => handleEvChange(statKey, Number(e.target.value))}
                      className="w-full accent-yellow-400 h-1.5 bg-cobble-800 rounded-lg cursor-pointer"
                    />
                    <ClampedNumberInput
                      ariaLabel={`EV de ${STAT_LABELS[statKey].label}`}
                      min={0}
                      max={MAX_EV_PER_STAT}
                      value={build.evs[statKey]}
                      onCommit={(next) => handleEvChange(statKey, next)}
                      className="w-12 bg-cobble-900 border border-cobble-700 focus:border-yellow-400 rounded px-1.5 py-0.5 text-[11px] font-mono font-bold text-white text-center focus:outline-none shrink-0"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
