import type { Pokemon } from '../types/pokemon';
import { formatPokemonType } from '../components/pokemon/PokemonTypeBadge';
import { ALL_POKEMON_TYPES, getTypeVisualMeta } from './typeMeta';

const TYPE_EMOJIS: Record<string, string> = {
  normal: '⚪',
  fire: '🔥',
  water: '💧',
  electric: '⚡',
  grass: '🌿',
  ice: '❄️',
  fighting: '🥊',
  poison: '☠️',
  ground: '🏜️',
  flying: '🦅',
  psychic: '🔮',
  bug: '🐛',
  rock: '🪨',
  ghost: '👻',
  dragon: '🐉',
  dark: '🌑',
  steel: '⚙️',
  fairy: '✨',
};

export function formatLotteryForDiscord(
  pokemons: Pokemon[],
  participants?: string[],
  filters?: string[]
): string {
  const lines: string[] = [];

  lines.push('# 🎰 ` POKEGAMBA ` • RESULTADO DO SORTEIO 🎲');
  lines.push('');

  const hasParticipants = participants && participants.some((p) => Boolean(p && p.trim()));

  if (hasParticipants && participants) {
    // Group by participant
    const groups = new Map<string, Pokemon[]>();
    const unassigned: Pokemon[] = [];

    pokemons.forEach((pokemon, idx) => {
      const owner = participants[idx]?.trim();
      if (owner) {
        if (!groups.has(owner)) {
          groups.set(owner, []);
        }
        groups.get(owner)!.push(pokemon);
      } else {
        unassigned.push(pokemon);
      }
    });

    groups.forEach((pokeList, owner) => {
      lines.push(`### 👑 Treinador: \` ${owner} \` (${pokeList.length} Pokémon)`);
      pokeList.forEach((pokemon) => {
        const primaryType = pokemon.types[0]?.type.name || 'normal';
        const emoji = TYPE_EMOJIS[primaryType] || '⭐';
        const typeNames = pokemon.types.map((t) => formatPokemonType(t.type.name).toUpperCase()).join(' / ');
        const idFormatted = `#${String(pokemon.id).padStart(4, '0')}`;
        const capitalizedName = pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1);
        const shinyTag = pokemon.isShiny ? ' ✨ **SHINY!**' : '';

        lines.push(`> ${emoji} **${capitalizedName}**${shinyTag} \`[${idFormatted}]\` • **[ ${typeNames} ]**`);
      });
      lines.push('');
    });

    if (unassigned.length > 0) {
      lines.push(`### 🎲 Sem Treinador Atribuído (${unassigned.length})`);
      unassigned.forEach((pokemon) => {
        const primaryType = pokemon.types[0]?.type.name || 'normal';
        const emoji = TYPE_EMOJIS[primaryType] || '⭐';
        const typeNames = pokemon.types.map((t) => formatPokemonType(t.type.name).toUpperCase()).join(' / ');
        const idFormatted = `#${String(pokemon.id).padStart(4, '0')}`;
        const capitalizedName = pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1);
        const shinyTag = pokemon.isShiny ? ' ✨ **SHINY!**' : '';

        lines.push(`> ${emoji} **${capitalizedName}**${shinyTag} \`[${idFormatted}]\` • **[ ${typeNames} ]**`);
      });
      lines.push('');
    }
  } else {
    // Numbered list
    lines.push('### 📦 Pokémon Sorteados:');
    pokemons.forEach((pokemon, idx) => {
      const primaryType = pokemon.types[0]?.type.name || 'normal';
      const emoji = TYPE_EMOJIS[primaryType] || '⭐';
      const typeNames = pokemon.types.map((t) => formatPokemonType(t.type.name).toUpperCase()).join(' / ');
      const idFormatted = `#${String(pokemon.id).padStart(4, '0')}`;
      const capitalizedName = pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1);
      const shinyTag = pokemon.isShiny ? ' ✨ **SHINY!**' : '';

      lines.push(`> \`${idx + 1}.\` ${emoji} **${capitalizedName}**${shinyTag} \`[${idFormatted}]\` • **[ ${typeNames} ]**`);
    });
    lines.push('');
  }

  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  if (filters && filters.length > 0) {
    lines.push(`🎯 **Filtros Utilizados:** \`${filters.join(' • ')}\``);
  }

  return lines.join('\n');
}

export function formatDraftOrderForDiscord(order: string[]): string {
  const lines: string[] = [];
  lines.push('# 🎯 ` POKEGAMBA ` • ORDEM OFICIAL DO SORTEIO DOS INICIAIS 🏆');
  lines.push('');
  lines.push('A roleta girou no estilo *Spin The Wheel* e definiu a ordem em que os treinadores sortearão seus Pokémon iniciais:');
  lines.push('');

  order.forEach((trainer, index) => {
    const pos = index + 1;
    lines.push(`> **${pos}º Lugar:** \` ${trainer} \``);
  });

  lines.push('');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('🌟 *Que venham os melhores iniciais para a jornada!*');
  return lines.join('\n');
}

export function formatTypesDraftForDiscord(
  claimedTypes: Record<string, string>,
  claimedTypePokemons?: Record<string, Pokemon[]>
): string {
  const lines: string[] = [];
  lines.push('# 🎨 ` POKEGAMBA ` • DRAFT DE TIPOS ELEMENTAIS 🎲');
  lines.push('');

  const claimedEntries = Object.entries(claimedTypes);
  if (claimedEntries.length === 0) {
    lines.push('_Nenhum tipo foi sorteado ainda._');
    lines.push(`📊 **Roleta:** ${ALL_POKEMON_TYPES.length} tipos disponíveis.`);
    return lines.join('\n');
  }

  // Group types by trainer (preserving assignment order)
  const byTrainer = new Map<string, string[]>();
  const unassigned: string[] = [];

  claimedEntries.forEach(([typeKey, trainer]) => {
    const cleanTrainer = trainer?.trim();
    if (cleanTrainer) {
      if (!byTrainer.has(cleanTrainer)) {
        byTrainer.set(cleanTrainer, []);
      }
      byTrainer.get(cleanTrainer)!.push(typeKey);
    } else {
      unassigned.push(typeKey);
    }
  });

  const formatTypePokemonLine = (t: string) => {
    const emoji = getTypeVisualMeta(t).emoji;
    const base = `${emoji} **${formatPokemonType(t).toUpperCase()}**`;
    const pokes = claimedTypePokemons?.[t];
    if (!pokes || pokes.length === 0) return base;
    const pokeNames = pokes
      .map((p) => p.name.charAt(0).toUpperCase() + p.name.slice(1))
      .join(', ');
    return `${base} (${pokeNames})`;
  };

  if (byTrainer.size > 0) {
    lines.push('### 👑 Tipos Conquistados pelos Treinadores:');
    byTrainer.forEach((typesList, trainer) => {
      const formattedTypes = typesList.map(formatTypePokemonLine).join(' • ');
      lines.push(`• **${trainer}** ➔ ${formattedTypes}`);
    });
    lines.push('');
  }

  if (unassigned.length > 0) {
    lines.push('### 🎲 Tipos Sorteados (Sem Treinador):');
    unassigned.forEach((t) => {
      lines.push(`• ${formatTypePokemonLine(t)}`);
    });
    lines.push('');
  }

  const remainingCount = ALL_POKEMON_TYPES.filter((t) => !(t in claimedTypes)).length;
  lines.push(`📊 **Restantes na Roleta:** \`${remainingCount}\` tipo(s) disponíveis.`);
  return lines.join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  } catch (err) {
    console.error('Falha ao copiar texto:', err);
    return false;
  }
}
