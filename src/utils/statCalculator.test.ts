import { describe, expect, it } from 'vitest';
import {
  calculateAllStats,
  calculateSingleStat,
  clampEvWithBudget,
  createDefaultBuild,
  getNatureById,
  getTotalEvs,
} from './statCalculator';
import type { Pokemon } from '../types/pokemon';

describe('statCalculator', () => {
  it('calculates Garchomp Lv.100 Jolly 31 IVs 252 ATK / 252 SPE / 4 HP accurately', () => {
    // Garchomp base stats: HP 108, ATK 130, DEF 95, SPA 80, SPD 85, SPE 102
    const garchomp = {
      id: 445,
      name: 'garchomp',
      stats: [
        { base_stat: 108, effort: 0, stat: { name: 'hp', url: '' } },
        { base_stat: 130, effort: 3, stat: { name: 'attack', url: '' } },
        { base_stat: 95, effort: 0, stat: { name: 'defense', url: '' } },
        { base_stat: 80, effort: 0, stat: { name: 'special-attack', url: '' } },
        { base_stat: 85, effort: 0, stat: { name: 'special-defense', url: '' } },
        { base_stat: 102, effort: 0, stat: { name: 'speed', url: '' } },
      ],
    } as Pokemon;

    const build = createDefaultBuild(100);
    build.natureId = 'jolly';
    build.evs = {
      hp: 4,
      attack: 252,
      defense: 0,
      'special-attack': 0,
      'special-defense': 0,
      speed: 252,
    };

    const stats = calculateAllStats(garchomp, build);
    expect(stats.hp).toBe(358);
    expect(stats.attack).toBe(359);
    expect(stats.defense).toBe(226);
    expect(stats['special-attack']).toBe(176);
    expect(stats['special-defense']).toBe(206);
    expect(stats.speed).toBe(333);
  });

  it('calculates Lv.50 stats accurately', () => {
    const nature = getNatureById('adamant');
    // Pikachu ATK base 55, 31 IV, 252 EV, Lv 50, Adamant -> floor((floor((110+31+63)*50/100)+5)*1.1) = floor(107*1.1) = 117
    const atk = calculateSingleStat({
      stat: 'attack',
      baseStat: 55,
      iv: 31,
      ev: 252,
      level: 50,
      nature,
      pokemonId: 25,
    });
    expect(atk).toBe(117);
  });

  it('keeps Shedinja HP at 1 regardless of level, IV, or EV', () => {
    const hp = calculateSingleStat({
      stat: 'hp',
      baseStat: 1,
      iv: 31,
      ev: 252,
      level: 100,
      pokemonId: 292,
    });
    expect(hp).toBe(1);
  });

  it('enforces the 510 total EV budget and 252 per-stat cap', () => {
    const evs = {
      hp: 4,
      attack: 252,
      defense: 0,
      'special-attack': 0,
      'special-defense': 0,
      speed: 252,
    };
    expect(getTotalEvs(evs)).toBe(508);
    expect(clampEvWithBudget(evs, 'defense', 100)).toBe(2);
    expect(clampEvWithBudget(evs, 'attack', 300)).toBe(252);
    expect(clampEvWithBudget(evs, 'defense', -10)).toBe(0);
  });
});
