import { describe, it, expect } from 'vitest';
import {
  assignTypeToTrainer,
  getAvailableWheelTypes,
  getNextPendingPokemonTrainer,
  getNextPendingTypeTrainer,
  getNextUnrolledTypeTarget,
  getTypeDraftRoundInfo,
  getTypeSpinTargetTrainer,
  replaceClaimedType,
  shuffleDraftOrder,
} from './typeDraft';
import { formatTypesDraftForDiscord } from './discord';
import { ALL_POKEMON_TYPES } from './typeMeta';

describe('typeDraft helpers', () => {
  it('starts with all 18 types and removes already-claimed types from the wheel', () => {
    expect(getAvailableWheelTypes({})).toHaveLength(ALL_POKEMON_TYPES.length);

    const claimedTypes = { fire: 'Lucca', electric: 'João' };
    const remaining = getAvailableWheelTypes(claimedTypes);

    expect(remaining).toHaveLength(ALL_POKEMON_TYPES.length - 2);
    expect(remaining).not.toContain('fire');
    expect(remaining).not.toContain('electric');
    expect(remaining).toContain('water');
  });

  it('returns empty array when all 18 types are claimed', () => {
    const allClaimed = Object.fromEntries(ALL_POKEMON_TYPES.map((t) => [t, 'Lucca']));
    expect(getAvailableWheelTypes(allClaimed)).toEqual([]);
  });

  it('picks the next pending trainer in draft order and falls back to fewest types', () => {
    const participants = ['Lucca', 'João', 'Pedro'];
    const ordered = ['Pedro', 'Lucca', 'João'];

    expect(getTypeSpinTargetTrainer(participants, 'all', ordered, {})).toBe('Pedro');

    const after1 = { fire: 'Pedro' };
    expect(getNextPendingTypeTrainer(ordered, after1)).toBe('Lucca');
    expect(getTypeSpinTargetTrainer(participants, 'all', ordered, after1)).toBe('Lucca');

    const after3 = { fire: 'Pedro', water: 'Lucca', grass: 'João' };
    expect(getNextPendingTypeTrainer(ordered, after3)).toBeUndefined();
    expect(getTypeSpinTargetTrainer(participants, 'all', ordered, after3)).toBe('Pedro');

    expect(getTypeSpinTargetTrainer(participants, 'João', ordered, after1)).toBe('João');
  });

  it('returns empty target when there are no participants', () => {
    expect(getTypeSpinTargetTrainer([], 'all', [], {})).toBe('');
  });

  it('formats claimed types by trainer for Discord', () => {
    const text = formatTypesDraftForDiscord({
      fire: 'Lucca',
      water: 'João',
      dragon: 'Lucca',
    });

    expect(text).toContain('DRAFT DE TIPOS ELEMENTAIS');
    expect(text).toContain('**Lucca**');
    expect(text).toContain('FOGO');
    expect(text).toContain('DRAGÃO');
    expect(text).toContain('**João**');
    expect(text).toContain('ÁGUA');
    expect(text).toContain('`15` tipo(s) disponíveis');
  });

  it('allows assigning an extra (+1) available type to a trainer who already has one', () => {
    const initial = { fire: 'Lucca', water: 'João' };
    const updated = assignTypeToTrainer(initial, 'dragon', 'Lucca');

    expect(updated).toEqual({
      fire: 'Lucca',
      water: 'João',
      dragon: 'Lucca',
    });
    expect(getAvailableWheelTypes(updated)).not.toContain('dragon');

    // Does not overwrite an already-claimed type or accept invalid inputs
    expect(assignTypeToTrainer(updated, 'water', 'Lucca')).toBe(updated);
    expect(assignTypeToTrainer(updated, 'invalid', 'Lucca')).toBe(updated);
    expect(assignTypeToTrainer(updated, 'ice', '   ')).toBe(updated);
  });

  it('tracks round 1 and round 2 progression in draft order after everyone draws once', () => {
    const ordered = ['Pedro', 'Lucca', 'João'];

    expect(getTypeDraftRoundInfo(ordered, {})).toEqual({
      currentRound: 1,
      completedInRound: 0,
      totalTrainers: 3,
      nextTrainer: 'Pedro',
    });

    const round1Done = { fire: 'Pedro', water: 'Lucca', grass: 'João' };
    expect(getTypeDraftRoundInfo(ordered, round1Done)).toEqual({
      currentRound: 2,
      completedInRound: 0,
      totalTrainers: 3,
      nextTrainer: 'Pedro',
    });

    const round2Mid = { ...round1Done, dragon: 'Pedro' };
    expect(getTypeDraftRoundInfo(ordered, round2Mid)).toEqual({
      currentRound: 2,
      completedInRound: 1,
      totalTrainers: 3,
      nextTrainer: 'Lucca',
    });
    expect(getTypeSpinTargetTrainer(ordered, 'all', ordered, round2Mid)).toBe('Lucca');
  });

  it('includes linked Pokémon in Discord export when provided', () => {
    const text = formatTypesDraftForDiscord(
      { fire: 'Lucca' },
      {
        fire: [
          { id: 6, name: 'charizard', types: [], sprites: { front_default: '' } } as any,
          { id: 59, name: 'arcanine', types: [], sprites: { front_default: '' } } as any,
        ],
      }
    );

    expect(text).toContain('**Lucca**');
    expect(text).toContain('**FOGO** (Charizard, Arcanine)');
  });

  it('finds the next unrolled type target round-by-round across trainers for Phase 3', () => {
    const ordered = ['Lucca', 'João'];
    const claimed = { fire: 'Lucca', water: 'João', dragon: 'Lucca', ice: 'João' };

    expect(getNextUnrolledTypeTarget(ordered, claimed, {}, {})).toEqual({
      trainer: 'Lucca',
      typeKey: 'fire',
    });

    expect(
      getNextUnrolledTypeTarget(
        ordered,
        claimed,
        { fire: true },
        { fire: [{ id: 6 }] }
      )
    ).toEqual({
      trainer: 'João',
      typeKey: 'water',
    });

    expect(
      getNextUnrolledTypeTarget(
        ordered,
        claimed,
        { fire: true, water: true },
        { fire: [{ id: 6 }], water: [{ id: 9 }] }
      )
    ).toEqual({
      trainer: 'Lucca',
      typeKey: 'dragon',
    });

    expect(
      getNextUnrolledTypeTarget(
        ordered,
        claimed,
        { fire: true, dragon: true, water: true, ice: true },
        { fire: [{ id: 6 }], dragon: [{ id: 149 }], water: [{ id: 9 }], ice: [{ id: 131 }] }
      )
    ).toBeNull();
  });

  it('finds the next pending trainer for batch 2-type Pokémon draws', () => {
    const ordered = ['Lucca', 'João'];
    const claimed = { fire: 'Lucca', water: 'João', dragon: 'Lucca', ice: 'João' };

    expect(getNextPendingPokemonTrainer(ordered, claimed, {}, {})).toBe('Lucca');

    expect(
      getNextPendingPokemonTrainer(
        ordered,
        claimed,
        { fire: true, dragon: true },
        { fire: [{ id: 6 }], dragon: [{ id: 149 }] }
      )
    ).toBe('João');

    expect(
      getNextPendingPokemonTrainer(
        ordered,
        claimed,
        { fire: true, dragon: true, water: true, ice: true },
        { fire: [{ id: 6 }], dragon: [{ id: 149 }], water: [{ id: 9 }], ice: [{ id: 131 }] }
      )
    ).toBeNull();
  });

  it('shuffles only selected trainers while preserving remaining existing order', () => {
    const selected = ['Lucca', 'Pedro'];
    const existing = ['Ana', 'Lucca', 'João', 'Pedro'];
    const result = shuffleDraftOrder(selected, existing, () => 0);

    expect(result.slice(0, 2)).toEqual(['Pedro', 'Lucca']);
    expect(result.slice(2)).toEqual(['Ana', 'João']);
    expect(new Set(result).size).toBe(4);
  });

  it('replaces a claimed type in-place preserving trainer ownership and slot order', () => {
    const initial = { bug: 'Lucca', water: 'João', dragon: 'Lucca' };
    const updated = replaceClaimedType(initial, 'bug', 'fire', 'Lucca');

    expect(Object.entries(updated)).toEqual([
      ['fire', 'Lucca'],
      ['water', 'João'],
      ['dragon', 'Lucca'],
    ]);
    expect(getAvailableWheelTypes(updated)).toContain('bug');
    expect(getAvailableWheelTypes(updated)).not.toContain('fire');

    // Works when no trainer name is assigned
    expect(replaceClaimedType({ bug: '' }, 'bug', 'ice')).toEqual({ ice: '' });

    // Ignores invalid replacements
    expect(replaceClaimedType(initial, 'missing', 'fire')).toBe(initial);
    expect(replaceClaimedType(initial, 'bug', 'water')).toBe(initial);
    expect(replaceClaimedType(initial, 'bug', 'bug')).toBe(initial);
    expect(replaceClaimedType(initial, 'bug', 'invalid')).toBe(initial);
  });
});
