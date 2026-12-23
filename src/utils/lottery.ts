import { pokeApi } from '../services/pokeapi';
import { STARTER_POKEMON_DEFS } from './starters';
import type { Pokemon } from '../types/pokemon';

export interface LotteryFilters {
  type1?: string;
  type2?: string;
  generation?: number;
  generations?: number[];
  splitGenerationsEqually?: boolean;
  allowLegendary?: boolean;
  allowMythical?: boolean;
  allowStarters?: boolean;
  rarity?: 'all' | 'normal' | 'legendary' | 'mythical';
  evolution?: 'all' | 'base' | 'evolved' | '1' | '2' | '3';
  uniqueTypes?: boolean;
  uniqueEvolutions?: boolean;
}

export const STARTER_FAMILY_IDS: number[] = STARTER_POKEMON_DEFS.flatMap(s => [s.id, s.id + 1, s.id + 2]);

export function getPokemonGeneration(id: number): number {
  if (id <= 151) return 1;
  if (id <= 251) return 2;
  if (id <= 386) return 3;
  if (id <= 493) return 4;
  if (id <= 649) return 5;
  if (id <= 721) return 6;
  if (id <= 809) return 7;
  if (id <= 905) return 8;
  return 9;
}

export const LEGENDARY_IDS = [
  144, 145, 146, 150, 243, 244, 245, 249, 250, 377, 378, 379, 380, 381, 382, 383, 384, 
  480, 481, 482, 483, 484, 485, 486, 487, 488, 638, 639, 640, 641, 642, 643, 644, 645, 646,
  716, 717, 718, 772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 800, 888, 889, 890, 891, 892, 894, 895, 896, 897, 898,
  905, 1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024,
];

export const MYTHICAL_IDS = [
  151, 251, 385, 386, 489, 490, 491, 492, 493, 494, 647, 648, 649, 719, 720, 721, 801, 802, 807, 808, 809, 893,
  1025,
];

const familyCache = new Map<number, number[]>();

export async function getEvolutionFamilyIds(pokemonId: number): Promise<number[]> {
  if (familyCache.has(pokemonId)) {
    return familyCache.get(pokemonId)!;
  }
  try {
    const species = await pokeApi.getPokemonSpecies(pokemonId);
    if (!species.evolution_chain?.url) {
      familyCache.set(pokemonId, [pokemonId]);
      return [pokemonId];
    }
    const chainUrl = species.evolution_chain.url;
    const chainId = chainUrl.split('/').filter(Boolean).pop();
    if (!chainId) {
      familyCache.set(pokemonId, [pokemonId]);
      return [pokemonId];
    }
    const chainData = await pokeApi.get<any>(`/evolution-chain/${chainId}`);
    const ids: number[] = [];
    const extract = (node: any) => {
      if (node?.species?.url) {
        const parts = node.species.url.split('/').filter(Boolean);
        const id = parseInt(parts[parts.length - 1], 10);
        if (!isNaN(id)) ids.push(id);
      }
      if (node?.evolves_to && Array.isArray(node.evolves_to)) {
        node.evolves_to.forEach(extract);
      }
    };
    extract(chainData.chain);
    
    // Cache for all members in that family
    ids.forEach(id => familyCache.set(id, ids));
    return ids.length > 0 ? ids : [pokemonId];
  } catch (err) {
    console.warn(`Could not get evolution family for #${pokemonId}:`, err);
    return [pokemonId];
  }
}

export async function drawPokemon(
  filters: LotteryFilters, 
  allowLegendary: boolean, 
  allowMythical: boolean,
  excludeIds: number[] = [],
  excludeTypes: string[] = [],
  excludeEvolutionChainUrls: string[] = []
): Promise<Pokemon> {
  let possibleIds: number[] = [];

  try {
    let type1Ids: number[] | null = null;
    let type2Ids: number[] | null = null;
    let genIds: number[] | null = null;

    const selectedGens = (filters.generations && filters.generations.length > 0)
      ? filters.generations
      : (filters.generation && filters.generation > 0 ? [filters.generation] : []);

    const [type1Data, type2Data, genResults] = await Promise.all([
      filters.type1 && filters.type1 !== 'all'
        ? pokeApi.get<any>(`/type/${filters.type1}`)
        : Promise.resolve(null),
      filters.type2 && filters.type2 !== 'all' && filters.type2 !== 'none'
        ? pokeApi.get<any>(`/type/${filters.type2}`)
        : Promise.resolve(null),
      selectedGens.length > 0
        ? Promise.all(selectedGens.map(g => pokeApi.get<any>(`/generation/${g}`)))
        : Promise.resolve([])
    ]);

    if (type1Data) {
      type1Ids = type1Data.pokemon.map((p: any) => {
        const urlParts = p.pokemon.url.split('/');
        return parseInt(urlParts[urlParts.length - 2], 10);
      });
    }

    if (type2Data) {
      type2Ids = type2Data.pokemon.map((p: any) => {
        const urlParts = p.pokemon.url.split('/');
        return parseInt(urlParts[urlParts.length - 2], 10);
      });
    }

    if (genResults.length > 0) {
      const combined = new Set<number>();
      for (const genData of genResults) {
        if (genData?.pokemon_species) {
          for (const s of genData.pokemon_species) {
            const urlParts = s.url.split('/');
            const id = parseInt(urlParts[urlParts.length - 2], 10);
            if (!isNaN(id)) combined.add(id);
          }
        }
      }
      genIds = Array.from(combined);
    }

    // Start with all if nothing is filtered
    if (!type1Ids && !type2Ids && !genIds) {
      possibleIds = Array.from({ length: 1025 }, (_, i) => i + 1);
    } else {
      let intersection: number[] | null = null;
      const arraysToIntersect = [type1Ids, type2Ids, genIds].filter(arr => arr !== null) as number[][];
      
      if (arraysToIntersect.length > 0) {
        intersection = arraysToIntersect[0];
        for (let i = 1; i < arraysToIntersect.length; i++) {
          intersection = intersection.filter(id => arraysToIntersect[i].includes(id));
        }
      }

      possibleIds = intersection || [];
    }

    // Apply rarity hardcoded filters to dramatically reduce unnecessary API calls
    if (filters.rarity === 'legendary') {
      possibleIds = possibleIds.filter(id => LEGENDARY_IDS.includes(id));
    } else if (filters.rarity === 'mythical') {
      possibleIds = possibleIds.filter(id => MYTHICAL_IDS.includes(id));
    } else if (filters.rarity === 'normal') {
      possibleIds = possibleIds.filter(id => !LEGENDARY_IDS.includes(id) && !MYTHICAL_IDS.includes(id));
    } else {
      if (!allowLegendary) {
        possibleIds = possibleIds.filter(id => !LEGENDARY_IDS.includes(id));
      }
      if (!allowMythical) {
        possibleIds = possibleIds.filter(id => !MYTHICAL_IDS.includes(id));
      }
    }

    if (filters.allowStarters === false) {
      possibleIds = possibleIds.filter(id => !STARTER_FAMILY_IDS.includes(id));
    }

    const needsSpeciesCheck =
      (filters.evolution && filters.evolution !== 'all') ||
      excludeEvolutionChainUrls.length > 0;

    // Filter out mega evolutions, g-max, and special forms (IDs > 10000), and already drawn IDs
    possibleIds = possibleIds.filter(id => id <= 10000 && !excludeIds.includes(id));

    // Filter out types already drawn, but preserve any type explicitly requested in filter
    const effectiveExcludeTypes = excludeTypes.filter(
      t => t !== filters.type1 && (filters.type2 === 'none' || t !== filters.type2)
    );

    // Pre-filter possibleIds by excluded types using cached /type/{t} endpoints
    if (effectiveExcludeTypes.length > 0 && possibleIds.length > 0) {
      const excludedTypeResults = await Promise.all(
        effectiveExcludeTypes.map(t => pokeApi.get<any>(`/type/${t}`).catch(() => null))
      );
      const excludedTypeIds = new Set<number>();
      for (const typeData of excludedTypeResults) {
        if (typeData?.pokemon) {
          for (const p of typeData.pokemon) {
            const urlParts = p.pokemon.url.split('/');
            const id = parseInt(urlParts[urlParts.length - 2], 10);
            if (!isNaN(id) && id <= 10000) {
              excludedTypeIds.add(id);
            }
          }
        }
      }
      if (excludedTypeIds.size > 0) {
        possibleIds = possibleIds.filter(id => !excludedTypeIds.has(id));
      }
    }

    // Increase attempts since we might need to filter unique types and evolution stages via API
    for (let attempts = 0; attempts < 100; attempts++) {
      if (possibleIds.length === 0) throw new Error("Nenhum Pokémon encontrado com esses filtros.");
      
      const randomIndex = Math.floor(Math.random() * possibleIds.length);
      const chosenId = possibleIds[randomIndex];
      
      const [pokemon, species] = needsSpeciesCheck
        ? await Promise.all([pokeApi.getPokemon(chosenId), pokeApi.getPokemonSpecies(chosenId)])
        : [await pokeApi.getPokemon(chosenId), null];
      
      // If user wants ONLY one type
      if (filters.type2 === 'none' && pokemon.types.length > 1) {
        possibleIds.splice(randomIndex, 1);
        continue;
      }

      if (effectiveExcludeTypes.length > 0) {
        const hasExcludedType = pokemon.types.some((t: any) => effectiveExcludeTypes.includes(t.type.name));
        if (hasExcludedType) {
          possibleIds.splice(randomIndex, 1);
          continue;
        }
      }

      if (!species) {
        return pokemon;
      }

      // Evolution chain exclusion check
      if (excludeEvolutionChainUrls.length > 0 && species.evolution_chain?.url) {
        if (excludeEvolutionChainUrls.includes(species.evolution_chain.url)) {
          possibleIds.splice(randomIndex, 1);
          continue;
        }
      }

      // If we need to check legendary status from general allow rules (if rarity is 'all')
      if (filters.rarity === 'all' || !filters.rarity) {
        if (!allowLegendary && species.is_legendary) {
          possibleIds.splice(randomIndex, 1);
          continue;
        }
        if (!allowMythical && species.is_mythical) {
          possibleIds.splice(randomIndex, 1);
          continue;
        }
      }

      // Evolution check
      if (filters.evolution === 'base' || filters.evolution === '1') {
        if (species.evolves_from_species !== null) {
          possibleIds.splice(randomIndex, 1);
          continue;
        }
      } else if (filters.evolution === 'evolved') {
        if (species.evolves_from_species === null) {
          possibleIds.splice(randomIndex, 1);
          continue;
        }
      } else if (filters.evolution === '2' || filters.evolution === '3') {
        if (species.evolves_from_species === null) {
          possibleIds.splice(randomIndex, 1);
          continue;
        }
        
        try {
          const parentUrlParts = species.evolves_from_species.url.split('/');
          const parentId = parseInt(parentUrlParts[parentUrlParts.length - 2], 10);
          const parentSpecies = await pokeApi.getPokemonSpecies(parentId);
          const isStage2 = parentSpecies.evolves_from_species === null;
          
          if (filters.evolution === '2' && !isStage2) {
            possibleIds.splice(randomIndex, 1);
            continue;
          }
          if (filters.evolution === '3' && isStage2) {
            possibleIds.splice(randomIndex, 1);
            continue;
          }
        } catch (err) {
          // If we fail to fetch parent, skip this pokemon just to be safe
          possibleIds.splice(randomIndex, 1);
          continue;
        }
      }
      
      return pokemon;
    }
    
    throw new Error("Não foi possível encontrar um Pokémon que atenda às regras em tempo hábil.");

  } catch (error) {
    console.error("Lottery draw failed:", error);
    throw error;
  }
}
