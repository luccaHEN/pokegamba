import { describe, it, expect, vi, afterEach } from 'vitest';
import { calculateDamage, getTypeEffectiveness, getRandomTeam } from './battleEngine';
import type { BattleMove, BattlePokemon } from '../types/battle';

function makePokemon(overrides: Partial<BattlePokemon> = {}): BattlePokemon {
  return {
    id: 25,
    name: 'Pikachu',
    types: ['electric'],
    level: 50,
    maxHp: 120,
    currentHp: 120,
    stats: {
      hp: 120,
      attack: 80,
      defense: 70,
      spAttack: 90,
      spDefense: 80,
      speed: 110,
    },
    sprites: {
      front: '',
      back: '',
      showdownFront: '',
      showdownBack: '',
      artwork: '',
    },
    moves: [],
    fainted: false,
    ...overrides,
  };
}

function makeMove(overrides: Partial<BattleMove> = {}): BattleMove {
  return {
    id: 'thunderbolt',
    name: 'Thunderbolt',
    namePt: 'Thunderbolt',
    type: 'electric',
    power: 90,
    accuracy: 100,
    damageClass: 'special',
    pp: 15,
    maxPp: 15,
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getTypeEffectiveness', () => {
  it('computes 2x and 4x super effective multipliers', () => {
    expect(getTypeEffectiveness('electric', ['water'])).toBe(2);
    expect(getTypeEffectiveness('electric', ['water', 'flying'])).toBe(4);
  });

  it('computes resistances and immunities', () => {
    expect(getTypeEffectiveness('fire', ['water'])).toBe(0.5);
    expect(getTypeEffectiveness('electric', ['ground'])).toBe(0);
    expect(getTypeEffectiveness('normal', ['ghost'])).toBe(0);
  });
});

describe('calculateDamage', () => {
  it('returns missed=true when accuracy roll fails', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.95);
    const attacker = makePokemon();
    const defender = makePokemon({ id: 9, name: 'Blastoise', types: ['water'] });
    const hydroPump = makeMove({ id: 'hydro-pump', name: 'Hydro Pump', type: 'water', power: 110, accuracy: 80 });

    const res = calculateDamage(attacker, defender, hydroPump);
    expect(res.missed).toBe(true);
    expect(res.damage).toBe(0);
  });

  it('returns 0 damage on immunity', () => {
    const attacker = makePokemon();
    const defender = makePokemon({ id: 383, name: 'Groudon', types: ['ground'] });
    const move = makeMove();

    const res = calculateDamage(attacker, defender, move);
    expect(res.missed).toBe(false);
    expect(res.effectiveness).toBe(0);
    expect(res.damage).toBe(0);
  });

  it('ignores type chart and STAB when typeless=true (Struggle)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const attacker = makePokemon({ types: ['normal'] });
    const ghostDefender = makePokemon({ id: 94, name: 'Gengar', types: ['ghost'] });
    const struggle = makeMove({ id: 'struggle', name: 'Struggle', type: 'normal', power: 50, damageClass: 'physical' });

    const res = calculateDamage(attacker, ghostDefender, struggle, { typeless: true });
    expect(res.missed).toBe(false);
    expect(res.effectiveness).toBe(1);
    expect(res.damage).toBeGreaterThan(0);
  });

  it('returns 0 damage for status moves', () => {
    const attacker = makePokemon();
    const defender = makePokemon();
    const statusMove = makeMove({ power: 0, damageClass: 'status' });

    const res = calculateDamage(attacker, defender, statusMove);
    expect(res).toEqual({ damage: 0, effectiveness: 1, isCrit: false, missed: false });
  });
});

describe('getRandomTeam', () => {
  it('creates a healthy team of the requested size with full PP', () => {
    const team = getRandomTeam(4);
    expect(team).toHaveLength(4);
    for (const p of team) {
      expect(p.currentHp).toBe(p.maxHp);
      expect(p.fainted).toBe(false);
      expect(p.moves.length).toBeGreaterThan(0);
      for (const m of p.moves) {
        expect(m.pp).toBe(m.maxPp);
      }
    }
  });
});
