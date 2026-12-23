import { describe, it, expect, vi, beforeEach } from 'vitest';
import { drawPokemon } from './lottery';
import { pokeApi } from '../services/pokeapi';

vi.mock('../services/pokeapi', () => ({
  pokeApi: {
    get: vi.fn(),
    getPokemon: vi.fn(),
    getPokemonSpecies: vi.fn(),
  },
}));

const MOCK_POKEMON: Record<number, { id: number; name: string; types: string[] }> = {
  4: { id: 4, name: 'charmander', types: ['fire'] },
  6: { id: 6, name: 'charizard', types: ['fire', 'flying'] },
  146: { id: 146, name: 'moltres', types: ['fire', 'flying'] },
  229: { id: 229, name: 'houndoom', types: ['dark', 'fire'] },
  257: { id: 257, name: 'blaziken', types: ['fire', 'fighting'] },
  219: { id: 219, name: 'magcargo', types: ['fire', 'rock'] },
  609: { id: 609, name: 'chandelure', types: ['ghost', 'fire'] },
  721: { id: 721, name: 'volcanion', types: ['fire', 'water'] },
  59: { id: 59, name: 'arcanine', types: ['fire'] },
  136: { id: 136, name: 'flareon', types: ['fire'] },
  130: { id: 130, name: 'gyarados', types: ['water', 'flying'] },
  149: { id: 149, name: 'dragonite', types: ['dragon', 'flying'] },
};

function makePokemon(entry: { id: number; name: string; types: string[] }) {
  return {
    id: entry.id,
    name: entry.name,
    types: entry.types.map((name, index) => ({
      slot: index + 1,
      type: { name, url: `https://pokeapi.co/api/v2/type/${name}/` },
    })),
    sprites: { front_default: '' },
    stats: [],
    abilities: [],
    moves: [],
    height: 10,
    weight: 100,
  } as any;
}

describe('drawPokemon with type roulette constraints', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(pokeApi.get).mockImplementation(async (endpoint: string) => {
      const match = endpoint.match(/^\/type\/(.+)$/);
      if (!match) return {};
      const typeName = match[1];
      const matching = Object.values(MOCK_POKEMON).filter(p => p.types.includes(typeName));
      return {
        pokemon: matching.map(p => ({
          pokemon: { name: p.name, url: `https://pokeapi.co/api/v2/pokemon/${p.id}/` },
        })),
      };
    });

    vi.mocked(pokeApi.getPokemon).mockImplementation(async (idOrName: string | number) => {
      const entry = MOCK_POKEMON[Number(idOrName)];
      if (!entry) throw new Error(`Not found: ${idOrName}`);
      return makePokemon(entry);
    });
  });

  it('keeps drawn type allowed while excluding already-seen secondary types', async () => {
    // Draw 6 Fire-type Pokemon iteratively excluding secondary types seen so far
    const drawnTypes: string[] = [];
    const excludeIds: number[] = [];
    const drawn: ReturnType<typeof makePokemon>[] = [];

    for (let i = 0; i < 6; i++) {
      const p = await drawPokemon(
        { type1: 'fire', type2: 'all', uniqueTypes: true },
        true,
        true,
        excludeIds,
        drawnTypes,
        []
      );
      drawn.push(p);
      excludeIds.push(p.id);
      p.types.forEach((t: any) => {
        if (!drawnTypes.includes(t.type.name)) {
          drawnTypes.push(t.type.name);
        }
      });
    }

    expect(drawn).toHaveLength(6);
    // Every drawn Pokemon must still have the drawn primary type 'fire'
    drawn.forEach(p => {
      const typeNames = p.types.map((t: any) => t.type.name);
      expect(typeNames).toContain('fire');
    });

    // Secondary types (anything besides 'fire') must never repeat
    const secondaryTypes = drawn.flatMap(p =>
      p.types.map((t: any) => t.type.name).filter((name: string) => name !== 'fire')
    );
    expect(new Set(secondaryTypes).size).toBe(secondaryTypes.length);
  });

  it('never draws another fire/flying when flying is in excludeTypes even if fire is type1', async () => {
    const picked = await drawPokemon(
      { type1: 'fire', type2: 'all', uniqueTypes: true },
      true,
      true,
      [6], // charizard already drawn
      ['fire', 'flying'],
      []
    );

    const typeNames = picked.types.map((t: any) => t.type.name);
    expect(typeNames).toContain('fire');
    expect(typeNames).not.toContain('flying');
    expect(picked.id).not.toBe(146); // moltres must be excluded
  });

  it('excludes starter evolution lines when allowStarters is false and legendaries/mythicals when disallowed', async () => {
    const pickedIds = new Set<number>();
    for (let i = 0; i < 20; i++) {
      const picked = await drawPokemon(
        { type1: 'fire', type2: 'all', allowStarters: false },
        false,
        false,
        [],
        [],
        []
      );
      pickedIds.add(picked.id);
    }

    // Starters & starter evolutions (Charmander #4, Charizard #6, Blaziken #257) must not appear
    expect(pickedIds.has(4)).toBe(false);
    expect(pickedIds.has(6)).toBe(false);
    expect(pickedIds.has(257)).toBe(false);
    // Legendary (#146 Moltres) and Mythical (#721 Volcanion) must not appear
    expect(pickedIds.has(146)).toBe(false);
    expect(pickedIds.has(721)).toBe(false);
    expect(pickedIds.size).toBeGreaterThan(0);
  });

  it('draws Pokemon even when the target type is only in slot 2 while still avoiding repeated other types', async () => {
    const drawnTypes: string[] = [];
    const excludeIds: number[] = [];
    const drawn: ReturnType<typeof makePokemon>[] = [];

    // Exclude Charizard (#6) and Moltres (#146) so remaining Flying Pokemon only have 'flying' in slot 2
    excludeIds.push(6, 146);

    for (let i = 0; i < 2; i++) {
      const p = await drawPokemon(
        { type1: 'flying', type2: 'all', uniqueTypes: true },
        true,
        true,
        excludeIds,
        drawnTypes,
        []
      );
      drawn.push(p);
      excludeIds.push(p.id);
      p.types.forEach((t: any) => {
        if (!drawnTypes.includes(t.type.name)) {
          drawnTypes.push(t.type.name);
        }
      });
    }

    expect(drawn.map(p => p.id).sort()).toEqual([130, 149]);
    drawn.forEach(p => {
      expect(p.types[1].type.name).toBe('flying');
    });
  });
});
