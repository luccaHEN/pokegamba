import type { Pokemon } from '../types/pokemon';

export interface EvolutionDetail {
  min_level: number | null;
  trigger?: { name: string } | null;
  item?: { name: string } | null;
  held_item?: { name: string } | null;
  min_happiness?: number | null;
  min_beauty?: number | null;
  min_affection?: number | null;
  time_of_day?: string;
  known_move?: { name: string } | null;
  known_move_type?: { name: string } | null;
  location?: { name: string } | null;
  gender?: number | null;
  needs_overworld_rain?: boolean;
  party_species?: { name: string } | null;
  party_type?: { name: string } | null;
  relative_physical_stats?: number | null;
  trade_species?: { name: string } | null;
  turn_upside_down?: boolean;
}

export interface EvolutionChainNode {
  speciesId: number;
  speciesName: string;
  pokemon: Pokemon;
  evolutionDetails: EvolutionDetail[];
  evolvesTo: EvolutionChainNode[];
}

function formatApiName(raw: string): string {
  return raw
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getExtraConditions(detail: EvolutionDetail): string {
  const parts: string[] = [];

  if (detail.time_of_day === 'day') parts.push('Dia');
  else if (detail.time_of_day === 'night') parts.push('Noite');
  else if (detail.time_of_day === 'dusk') parts.push('Crepúsculo');

  if (detail.needs_overworld_rain) parts.push('Chuva');
  if (detail.turn_upside_down) parts.push('Virar console');
  if (detail.gender === 1) parts.push('Fêmea');
  else if (detail.gender === 2) parts.push('Macho');

  if (detail.relative_physical_stats === 1) parts.push('Atk > Def');
  else if (detail.relative_physical_stats === -1) parts.push('Def > Atk');
  else if (detail.relative_physical_stats === 0) parts.push('Atk = Def');

  if (detail.party_species) {
    parts.push(`Com ${formatApiName(detail.party_species.name)}`);
  }
  if (detail.party_type) {
    parts.push(`Tipo ${formatApiName(detail.party_type.name)} no time`);
  }

  return parts.length > 0 ? ` (${parts.join(', ')})` : '';
}

function formatSingleDetail(detail: EvolutionDetail): string {
  const extras = getExtraConditions(detail);

  if (detail.min_level != null) {
    return `Nv. ${detail.min_level}${extras}`;
  }

  if (detail.trigger?.name === 'trade') {
    if (detail.held_item) {
      return `Troca (${formatApiName(detail.held_item.name)})`;
    }
    if (detail.trade_species) {
      return `Troca por ${formatApiName(detail.trade_species.name)}`;
    }
    return `Troca${extras}`;
  }

  if (detail.trigger?.name === 'use-item' && detail.item) {
    return `${formatApiName(detail.item.name)}${extras}`;
  }

  if (detail.min_happiness != null) {
    return `Amizade${extras}`;
  }

  if (detail.min_affection != null) {
    const moveType = detail.known_move_type ? ` (Golpe ${formatApiName(detail.known_move_type.name)})` : '';
    return `Afeto${moveType}${extras}`;
  }

  if (detail.min_beauty != null) {
    return 'Beleza Máx.';
  }

  if (detail.known_move) {
    return `Saber ${formatApiName(detail.known_move.name)}${extras}`;
  }

  if (detail.held_item) {
    return `Segurar ${formatApiName(detail.held_item.name)}${extras}`;
  }

  if (detail.location) {
    return `Local específico${extras}`;
  }

  if (detail.trigger?.name === 'level-up') {
    return `Subir de nível${extras}`;
  }

  if (detail.trigger?.name) {
    return `${formatApiName(detail.trigger.name)}${extras}`;
  }

  return '';
}

export function formatEvolutionDetail(details: EvolutionDetail[]): string {
  if (!details || details.length === 0) return '';

  const formatted = Array.from(
    new Set(details.map(formatSingleDetail).filter(Boolean))
  );

  if (formatted.length === 0) return '';
  return formatted.slice(0, 2).join(' ou ');
}

export function extractSpeciesIdFromUrl(url?: string): number | null {
  if (!url) return null;
  const idStr = url.split('/').filter(Boolean).pop();
  const parsed = idStr ? Number(idStr) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

export function countEvolutionNodes(node: EvolutionChainNode | null): number {
  if (!node) return 0;
  return 1 + node.evolvesTo.reduce((sum, child) => sum + countEvolutionNodes(child), 0);
}

export function findNextEvolutions(
  node: EvolutionChainNode | null,
  speciesId: number
): EvolutionChainNode[] {
  if (!node) return [];
  if (node.speciesId === speciesId) return node.evolvesTo;
  for (const child of node.evolvesTo) {
    const found = findNextEvolutions(child, speciesId);
    if (found.length > 0 || child.speciesId === speciesId) {
      return found;
    }
  }
  return [];
}
