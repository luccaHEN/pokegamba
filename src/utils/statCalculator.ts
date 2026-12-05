import { COBBLEMON_NATURES, type NatureData } from '../data/natures';
import type { Pokemon } from '../types/pokemon';

export type StatKey =
  | 'hp'
  | 'attack'
  | 'defense'
  | 'special-attack'
  | 'special-defense'
  | 'speed';

export type StatMap = Record<StatKey, number>;

export interface PokemonBuildConfig {
  level: number;
  natureId: string;
  ivs: StatMap;
  evs: StatMap;
}

export const STAT_KEYS: StatKey[] = [
  'hp',
  'attack',
  'defense',
  'special-attack',
  'special-defense',
  'speed',
];

export const MAX_IV = 31;
export const MAX_EV_PER_STAT = 252;
export const MAX_TOTAL_EV = 510;
export const MIN_LEVEL = 1;
export const MAX_LEVEL = 100;
export const SHEDINJA_ID = 292;

export function createUniformStats(value: number): StatMap {
  return {
    hp: value,
    attack: value,
    defense: value,
    'special-attack': value,
    'special-defense': value,
    speed: value,
  };
}

export function createDefaultBuild(level = 50): PokemonBuildConfig {
  return {
    level: clampLevel(level),
    natureId: 'hardy',
    ivs: createUniformStats(MAX_IV),
    evs: createUniformStats(0),
  };
}

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return 50;
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.floor(level)));
}

export function clampIv(iv: number): number {
  if (!Number.isFinite(iv)) return 0;
  return Math.max(0, Math.min(MAX_IV, Math.floor(iv)));
}

/**
 * Clamps a single EV value respecting both the per-stat cap (252)
 * and the global 510 EV budget across all 6 stats.
 */
export function clampEvWithBudget(
  evs: StatMap,
  targetStat: StatKey,
  nextValue: number
): number {
  if (!Number.isFinite(nextValue)) return 0;
  const otherTotal = STAT_KEYS.reduce(
    (sum, key) => (key === targetStat ? sum : sum + evs[key]),
    0
  );
  const remaining = Math.max(0, MAX_TOTAL_EV - otherTotal);
  const maxAllowed = Math.min(MAX_EV_PER_STAT, remaining);
  return Math.max(0, Math.min(maxAllowed, Math.floor(nextValue)));
}

export function getTotalEvs(evs: StatMap): number {
  return STAT_KEYS.reduce((sum, key) => sum + evs[key], 0);
}

export function getNatureById(natureId: string): NatureData | undefined {
  return COBBLEMON_NATURES.find((n) => n.id === natureId);
}

export function getNatureMultiplier(
  nature: NatureData | undefined,
  stat: StatKey
): number {
  if (!nature || stat === 'hp') return 1;
  if (nature.increasedStat === stat) return 1.1;
  if (nature.decreasedStat === stat) return 0.9;
  return 1;
}

/**
 * Calculates a single Pokémon stat using the official Gen III+ formula.
 * Shedinja (ID #292) always has 1 HP regardless of level, IV, or EV.
 */
export function calculateSingleStat(params: {
  stat: StatKey;
  baseStat: number;
  iv: number;
  ev: number;
  level: number;
  nature?: NatureData;
  pokemonId?: number;
}): number {
  const { stat, baseStat, iv, ev, level, nature, pokemonId } = params;
  const lvl = clampLevel(level);
  const safeIv = clampIv(iv);
  const safeEv = Math.max(0, Math.min(MAX_EV_PER_STAT, Math.floor(ev || 0)));

  if (stat === 'hp') {
    if (pokemonId === SHEDINJA_ID || baseStat === 1) {
      return 1;
    }
    return (
      Math.floor(((2 * baseStat + safeIv + Math.floor(safeEv / 4)) * lvl) / 100) +
      lvl +
      10
    );
  }

  const core =
    Math.floor(((2 * baseStat + safeIv + Math.floor(safeEv / 4)) * lvl) / 100) +
    5;
  const multiplier = getNatureMultiplier(nature, stat);
  return Math.floor(core * multiplier);
}

export function calculateAllStats(
  pokemon: Pokemon,
  build: PokemonBuildConfig
): StatMap {
  const nature = getNatureById(build.natureId);
  const result = createUniformStats(0);

  for (const statKey of STAT_KEYS) {
    const baseStat =
      pokemon.stats.find((s) => s.stat.name === statKey)?.base_stat ?? 0;
    result[statKey] = calculateSingleStat({
      stat: statKey,
      baseStat,
      iv: build.ivs[statKey],
      ev: build.evs[statKey],
      level: build.level,
      nature,
      pokemonId: pokemon.id,
    });
  }

  return result;
}

export function getStatTotal(stats: StatMap): number {
  return STAT_KEYS.reduce((sum, key) => sum + stats[key], 0);
}

export interface EvPreset {
  id: string;
  label: string;
  suggestedNatureId?: string;
  evs: StatMap;
}

export const EV_PRESETS: EvPreset[] = [
  {
    id: 'phys-sweeper',
    label: 'Atacante Físico',
    suggestedNatureId: 'adamant',
    evs: {
      hp: 4,
      attack: 252,
      defense: 0,
      'special-attack': 0,
      'special-defense': 0,
      speed: 252,
    },
  },
  {
    id: 'spec-sweeper',
    label: 'Atacante Esp.',
    suggestedNatureId: 'modest',
    evs: {
      hp: 4,
      attack: 0,
      defense: 0,
      'special-attack': 252,
      'special-defense': 0,
      speed: 252,
    },
  },
  {
    id: 'phys-wall',
    label: 'Tanque Físico',
    suggestedNatureId: 'impish',
    evs: {
      hp: 252,
      attack: 0,
      defense: 252,
      'special-attack': 0,
      'special-defense': 4,
      speed: 0,
    },
  },
  {
    id: 'spec-wall',
    label: 'Tanque Esp.',
    suggestedNatureId: 'calm',
    evs: {
      hp: 252,
      attack: 0,
      defense: 4,
      'special-attack': 0,
      'special-defense': 252,
      speed: 0,
    },
  },
  {
    id: 'zero',
    label: 'Zerar EVs',
    evs: createUniformStats(0),
  },
];
