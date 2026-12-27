import { ALL_POKEMON_TYPES } from './typeMeta';

/**
 * Returns the types remaining on the roulette wheel
 * (all 18 types minus those already drawn/claimed).
 */
export function getAvailableWheelTypes(
  claimedTypes: Record<string, string>
): string[] {
  return ALL_POKEMON_TYPES.filter((t) => !(t in claimedTypes));
}

/**
 * Assigns an available Pokémon type to a trainer without overwriting
 * types that were already claimed by any trainer.
 */
export function assignTypeToTrainer(
  claimedTypes: Record<string, string>,
  typeKey: string,
  trainer: string
): Record<string, string> {
  const cleanTrainer = trainer.trim();
  if (!cleanTrainer) return claimedTypes;
  if (!ALL_POKEMON_TYPES.includes(typeKey as (typeof ALL_POKEMON_TYPES)[number])) {
    return claimedTypes;
  }
  if (typeKey in claimedTypes) {
    return claimedTypes;
  }
  return {
    ...claimedTypes,
    [typeKey]: cleanTrainer,
  };
}

/**
 * Replaces an existing claimed type key with a new available type while
 * preserving the trainer ownership and the slot order in the record.
 */
export function replaceClaimedType(
  claimedTypes: Record<string, string>,
  oldTypeKey: string,
  newTypeKey: string,
  trainer?: string
): Record<string, string> {
  if (!(oldTypeKey in claimedTypes)) return claimedTypes;
  if (!ALL_POKEMON_TYPES.includes(newTypeKey as (typeof ALL_POKEMON_TYPES)[number])) {
    return claimedTypes;
  }
  if (oldTypeKey === newTypeKey || newTypeKey in claimedTypes) {
    return claimedTypes;
  }

  const targetOwner = (trainer !== undefined ? trainer : claimedTypes[oldTypeKey]).trim();
  const next: Record<string, string> = {};
  for (const [key, owner] of Object.entries(claimedTypes)) {
    if (key === oldTypeKey) {
      next[newTypeKey] = targetOwner;
    } else {
      next[key] = owner;
    }
  }
  return next;
}

/**
 * Finds the next trainer in draft order who does not yet have any linked type.
 */
export function getNextPendingTypeTrainer(
  orderedTrainers: readonly string[],
  claimedTypes: Record<string, string>
): string | undefined {
  const owners = new Set(Object.values(claimedTypes).filter(Boolean));
  return orderedTrainers.find((trainer) => !owners.has(trainer));
}

export interface TypeDraftRoundInfo {
  currentRound: number;
  completedInRound: number;
  totalTrainers: number;
  nextTrainer: string;
}

/**
 * Computes the current round (1st type, 2nd type, etc.), progress in that round,
 * and the next trainer in draft order who still needs a type in the current round.
 */
export function getTypeDraftRoundInfo(
  orderedTrainers: readonly string[],
  claimedTypes: Record<string, string>
): TypeDraftRoundInfo {
  if (orderedTrainers.length === 0) {
    return {
      currentRound: 1,
      completedInRound: 0,
      totalTrainers: 0,
      nextTrainer: '',
    };
  }

  const counts = orderedTrainers.map(
    (trainer) => Object.values(claimedTypes).filter((owner) => owner === trainer).length
  );
  const minCount = Math.min(...counts);
  const currentRound = minCount + 1;
  const completedInRound = counts.filter((c) => c >= currentRound).length;
  const nextIndex = counts.findIndex((c) => c === minCount);

  return {
    currentRound,
    completedInRound,
    totalTrainers: orderedTrainers.length,
    nextTrainer: orderedTrainers[nextIndex >= 0 ? nextIndex : 0],
  };
}

/**
 * Determines which trainer should receive the next spun type:
 * - '' if no participants exist
 * - explicit activeSelectedTrainer if one is selected (not 'all')
 * - otherwise next trainer in draft order for the current round (fewest types)
 */
export function getTypeSpinTargetTrainer(
  participants: readonly string[],
  activeSelectedTrainer: string,
  orderedDraftParticipants: readonly string[],
  claimedTypes: Record<string, string>
): string {
  if (participants.length === 0) return '';
  if (activeSelectedTrainer !== 'all') return activeSelectedTrainer;

  const { nextTrainer } = getTypeDraftRoundInfo(orderedDraftParticipants, claimedTypes);
  return nextTrainer || participants[0];
}

/**
 * Finds the next claimed type (round-by-round across trainers: 1st type of each
 * trainer, then 2nd type of each trainer) that does not yet have its Pokémon drawn.
 */
export function getNextUnrolledTypeTarget(
  orderedTrainers: readonly string[],
  claimedTypes: Record<string, string>,
  rolledTypes: Record<string, boolean>,
  claimedTypePokemons: Record<string, readonly unknown[]>
): { trainer: string; typeKey: string } | null {
  const trainerTypesMap = orderedTrainers.map((trainer) => ({
    trainer,
    types: Object.entries(claimedTypes)
      .filter(([, owner]) => owner === trainer)
      .map(([typeKey]) => typeKey),
  }));

  const maxSlots = trainerTypesMap.reduce((max, item) => Math.max(max, item.types.length), 0);

  for (let slotIdx = 0; slotIdx < maxSlots; slotIdx++) {
    for (const { trainer, types } of trainerTypesMap) {
      const typeKey = types[slotIdx];
      if (!typeKey) continue;
      if (!rolledTypes[typeKey] || (claimedTypePokemons[typeKey]?.length || 0) === 0) {
        return { trainer, typeKey };
      }
    }
  }

  for (const [typeKey, owner] of Object.entries(claimedTypes)) {
    if (!rolledTypes[typeKey] || (claimedTypePokemons[typeKey]?.length || 0) === 0) {
      return { trainer: owner || '', typeKey };
    }
  }

  return null;
}

/**
 * Finds the next trainer in draft order who has at least one claimed type
 * whose Pokémon have not yet been drawn.
 */
export function getNextPendingPokemonTrainer(
  orderedTrainers: readonly string[],
  claimedTypes: Record<string, string>,
  rolledTypes: Record<string, boolean>,
  claimedTypePokemons: Record<string, readonly unknown[]>
): string | null {
  for (const trainer of orderedTrainers) {
    const trainerTypes = Object.entries(claimedTypes)
      .filter(([, owner]) => owner === trainer)
      .map(([typeKey]) => typeKey);

    if (trainerTypes.length === 0) continue;

    const hasPending = trainerTypes.some(
      (typeKey) => !rolledTypes[typeKey] || (claimedTypePokemons[typeKey]?.length || 0) === 0
    );
    if (hasPending) {
      return trainer;
    }
  }
  return null;
}

/**
 * Randomly shuffles the selected trainers (Fisher-Yates) while keeping any
 * unselected trainers from existingOrder at the end so other modes keep their order.
 */
export function shuffleDraftOrder(
  selectedTrainers: readonly string[],
  existingOrder: readonly string[] = [],
  rng: () => number = Math.random
): string[] {
  const uniqueSelected = Array.from(new Set(selectedTrainers.map((t) => t.trim()).filter(Boolean)));
  const shuffled = [...uniqueSelected];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const rest = existingOrder.filter((name) => name && !uniqueSelected.includes(name));
  return [...shuffled, ...rest];
}
