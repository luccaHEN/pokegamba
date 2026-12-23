export interface TypeVisualMeta {
  color: string;
  textColor: string;
  emoji: string;
}

export const ALL_POKEMON_TYPES = [
  'normal',
  'fire',
  'water',
  'grass',
  'electric',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
] as const;

export const TYPE_VISUAL_META: Record<string, TypeVisualMeta> = {
  normal: { color: '#A8A878', textColor: '#1C1917', emoji: '⚪' },
  fire: { color: '#F08030', textColor: '#FFFFFF', emoji: '🔥' },
  water: { color: '#4B83F2', textColor: '#FFFFFF', emoji: '💧' },
  grass: { color: '#58B947', textColor: '#FFFFFF', emoji: '🌿' },
  electric: { color: '#F5C428', textColor: '#1C1917', emoji: '⚡' },
  ice: { color: '#6DD3D6', textColor: '#0F172A', emoji: '❄️' },
  fighting: { color: '#C9342C', textColor: '#FFFFFF', emoji: '🥊' },
  poison: { color: '#9D46A8', textColor: '#FFFFFF', emoji: '☠️' },
  ground: { color: '#D6AE4F', textColor: '#1C1917', emoji: '🏜️' },
  flying: { color: '#8F7CF2', textColor: '#FFFFFF', emoji: '🦅' },
  psychic: { color: '#F04E85', textColor: '#FFFFFF', emoji: '🔮' },
  bug: { color: '#93AB1B', textColor: '#FFFFFF', emoji: '🐛' },
  rock: { color: '#B09537', textColor: '#FFFFFF', emoji: '🪨' },
  ghost: { color: '#6C519C', textColor: '#FFFFFF', emoji: '👻' },
  dragon: { color: '#6934F5', textColor: '#FFFFFF', emoji: '🐉' },
  dark: { color: '#5A4A42', textColor: '#FFFFFF', emoji: '🌑' },
  steel: { color: '#9AA3BC', textColor: '#0F172A', emoji: '⚙️' },
  fairy: { color: '#E885A4', textColor: '#1C1917', emoji: '✨' },
};

export function getTypeIconUrl(type: string): string {
  const clean = (type || 'normal').toLowerCase().trim();
  return `https://raw.githubusercontent.com/duiker101/pokemon-type-svg-icons/master/icons/${clean}.svg`;
}

export function getTypeVisualMeta(type: string): TypeVisualMeta {
  return TYPE_VISUAL_META[type.toLowerCase()] || {
    color: '#64748B',
    textColor: '#FFFFFF',
    emoji: '⭐',
  };
}
