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
 * Finds the next trainer in draft order who does not yet have any linked type.
 */
export function getNextPendingTypeTrainer(
  orderedTrainers: readonly string[],
  claimedTypes: Record<string, string>
): string | undefined {
  const owners = new Set(Object.values(claimedTypes).filter(Boolean));
  return orderedTrainers.find((trainer) => !owners.has(trainer));
}

/**
 * Determines which trainer should receive the next spun type:
 * - '' if no participants exist
 * - explicit activeSelectedTrainer if one is selected (not 'all')
 * - otherwise first trainer in draft order with 0 types, or fewest types
 */
export function getTypeSpinTargetTrainer(
  participants: readonly string[],
  activeSelectedTrainer: string,
  orderedDraftParticipants: readonly string[],
  claimedTypes: Record<string, string>
): string {
  if (participants.length === 0) return '';
  if (activeSelectedTrainer !== 'all') return activeSelectedTrainer;

  const pending = getNextPendingTypeTrainer(orderedDraftParticipants, claimedTypes);
  if (pending) return pending;

  let best = orderedDraftParticipants[0] || participants[0];
  let minCount = Infinity;
  for (const trainer of orderedDraftParticipants) {
    const count = Object.values(claimedTypes).filter((owner) => owner === trainer).length;
    if (count < minCount) {
      minCount = count;
      best = trainer;
    }
  }
  return best;
}
