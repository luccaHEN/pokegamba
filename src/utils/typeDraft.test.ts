import { describe, it, expect } from 'vitest';
import {
  getAvailableWheelTypes,
  getNextPendingTypeTrainer,
  getTypeSpinTargetTrainer,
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
});
