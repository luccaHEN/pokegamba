import { useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  Eye,
  Image as ImageIcon,
  RefreshCw,
  Share2,
  Shuffle,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { Pokemon } from '../../types/pokemon';
import { cn } from '../../utils/cn';
import { getNextPendingPokemonTrainer } from '../../utils/typeDraft';
import { ALL_POKEMON_TYPES, getTypeVisualMeta } from '../../utils/typeMeta';
import { PokemonTypeBadge, formatPokemonType } from '../pokemon/PokemonTypeBadge';
import { Button } from '../ui/Button';
import raticateImg from '../../assets/raticate.png';

interface TypeDraftBoardProps {
  orderedParticipants: string[];
  draftOrder: string[];
  claimedTypes: Record<string, string>;
  claimedTypePokemons: Record<string, Pokemon[]>;
  rolledTypes: Record<string, boolean>;
  typeQuantity: number;
  currentRound: number;
  nextSpinTrainer: string;
  isBusy: boolean;
  onOpenRoulette: (trainer?: string) => void;
  onRerollType: (typeKey: string, trainer: string) => void;
  onQuickShuffleOrder: () => void;
  onDrawTypePokemon: (typeKey: string, trainer: string) => void;
  onDrawAllTrainerPokemons: (trainer: string) => void;
  onViewTrainerPokemons: (trainer: string) => void;
  onViewTypePokemons: (typeKey: string, trainer: string) => void;
  onCopyTrainerDiscord: (trainer: string) => Promise<boolean>;
  onUnlinkType: (typeKey: string) => void;
  onCopyDiscord: () => void;
  copiedDiscord: boolean;
  onCopyImageDiscord: () => void;
  copiedImageDiscord: boolean;
  isGeneratingImage: boolean;
  onResetDraft: () => void;
}

function getPokemonSprite(pokemon: Pokemon): string {
  if (pokemon.id === 20 || pokemon.name === 'raticate' || pokemon.name === 'raticate-alola') {
    return raticateImg;
  }
  return (
    pokemon.sprites.front_default ||
    pokemon.sprites.other?.['official-artwork']?.front_default ||
    ''
  );
}

export function TypeDraftBoard({
  orderedParticipants,
  draftOrder,
  claimedTypes,
  claimedTypePokemons,
  rolledTypes,
  typeQuantity,
  currentRound,
  nextSpinTrainer,
  isBusy,
  onOpenRoulette,
  onRerollType,
  onQuickShuffleOrder,
  onDrawTypePokemon,
  onDrawAllTrainerPokemons,
  onViewTrainerPokemons,
  onViewTypePokemons,
  onCopyTrainerDiscord,
  onUnlinkType,
  onCopyDiscord,
  copiedDiscord,
  onCopyImageDiscord,
  copiedImageDiscord,
  isGeneratingImage,
  onResetDraft,
}: TypeDraftBoardProps) {
  const [copiedTrainer, setCopiedTrainer] = useState<string | null>(null);

  const claimedCount = Object.keys(claimedTypes).length;
  const availableCount = ALL_POKEMON_TYPES.length - claimedCount;
  const hasAnyPokemon = Object.values(claimedTypePokemons).some((list) => list && list.length > 0);
  const allTrainersHaveTwoTypes =
    orderedParticipants.length > 0 &&
    orderedParticipants.every(
      (trainer) =>
        Object.values(claimedTypes).filter((owner) => owner === trainer).length >= 2
    );
  const nextPendingTrainer = getNextPendingPokemonTrainer(
    orderedParticipants,
    claimedTypes,
    rolledTypes,
    claimedTypePokemons
  );
  const nextPendingTrainerTypeCount = nextPendingTrainer
    ? Object.values(claimedTypes).filter((owner) => owner === nextPendingTrainer).length
    : 0;

  const handleCopyTrainer = async (trainer: string) => {
    const ok = await onCopyTrainerDiscord(trainer);
    if (ok) {
      setCopiedTrainer(trainer);
      setTimeout(() => setCopiedTrainer((curr) => (curr === trainer ? null : curr)), 2000);
    }
  };

  return (
    <div className="w-full flex-1 min-h-0 flex flex-col gap-2.5">
      {/* Compact Board Toolbar */}
      {(claimedCount > 0 || orderedParticipants.length >= 2) && (
        <div className="flex items-center justify-between gap-2 flex-wrap shrink-0 pb-1 border-b border-cobble-800/80">
          <span className="text-xs font-bold text-cobble-300">
            {claimedCount > 0
              ? `${claimedCount} tipo(s) sorteado(s) • ${availableCount} restante(s)`
              : `${orderedParticipants.length} treinador(es) na ordem do draft`}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {orderedParticipants.length >= 2 && (
              <button
                type="button"
                onClick={onQuickShuffleOrder}
                disabled={isBusy}
                className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/45 text-yellow-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                title="Sortear rapidamente a ordem dos treinadores"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Sortear Ordem</span>
              </button>
            )}

            {claimedCount > 0 && (
              <>
                <button
                  type="button"
                  onClick={onCopyDiscord}
                  className="px-2.5 py-1 rounded-lg bg-[#5865F2]/25 hover:bg-[#5865F2]/40 border border-[#5865F2]/50 text-[#c7d2fe] hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Copiar resumo completo de todos os treinadores"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{copiedDiscord ? 'Tudo Copiado!' : 'Copiar Tudo'}</span>
                </button>

                {hasAnyPokemon && (
                  <button
                    type="button"
                    onClick={onCopyImageDiscord}
                    disabled={isGeneratingImage}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                    title="Copiar imagem com todos os Pokémon sorteados"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{isGeneratingImage ? 'Gerando...' : copiedImageDiscord ? 'Copiada!' : 'Card Geral'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onResetDraft}
                  disabled={isBusy}
                  className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40"
                  title="Reiniciar todo o draft de tipos"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reiniciar</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Board Body */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 custom-scrollbar space-y-2.5">
        {orderedParticipants.length > 0 ? (
          orderedParticipants.map((name) => {
            const trainerTypes = Object.entries(claimedTypes)
              .filter(([, owner]) => owner === name)
              .map(([typeKey]) => typeKey);
            const draftIndex = draftOrder.indexOf(name);
            const orderLabel = draftIndex !== -1 ? `${draftIndex + 1}º` : null;
            const isNext = nextSpinTrainer === name;
            const slotCount = Math.max(2, trainerTypes.length);
            const trainerPokemons = trainerTypes.flatMap((t) => claimedTypePokemons[t] || []);
            const totalPokemons = trainerPokemons.length;

            return (
              <div
                key={name}
                className={cn(
                  'rounded-2xl border p-3 transition-all space-y-2',
                  isNext
                    ? 'bg-blue-950/20 border-blue-400/60 shadow-md'
                    : 'bg-cobble-950/65 border-cobble-700/80'
                )}
              >
                {/* Trainer Row Header */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    {orderLabel && (
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-md bg-cobble-900 border border-cobble-700 text-yellow-400 font-mono shrink-0">
                        {orderLabel}
                      </span>
                    )}
                    <span className="text-sm font-black text-white truncate flex items-center gap-1.5">
                      <span>👑</span>
                      <span className="truncate">{name}</span>
                    </span>
                    <span className="text-[11px] font-bold text-cobble-400 shrink-0">
                      {trainerTypes.length}/2 tipos{totalPokemons > 0 ? ` • ${totalPokemons} Pokémon` : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {trainerTypes.length > 0 &&
                      trainerTypes.some(
                        (t) => !rolledTypes[t] || (claimedTypePokemons[t]?.length || 0) === 0
                      ) && (
                        <button
                          type="button"
                          onClick={() => onDrawAllTrainerPokemons(name)}
                          disabled={isBusy}
                          className="px-2.5 py-1 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black flex items-center gap-1 shadow transition-colors cursor-pointer disabled:opacity-40"
                          title={`Sortear todos os ${trainerTypes.length * typeQuantity} Pokémon de ${name} de uma vez`}
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Sortear {trainerTypes.length * typeQuantity}</span>
                        </button>
                      )}
                    {totalPokemons > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => onViewTrainerPokemons(name)}
                          className="px-2.5 py-1 rounded-lg bg-cobble-800 hover:bg-cobble-700 border border-cobble-600 text-yellow-300 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title={`Ver todos os ${totalPokemons} Pokémon de ${name} em cards grandes`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver ({totalPokemons})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyTrainer(name)}
                          className="px-2.5 py-1 rounded-lg bg-[#5865F2]/25 hover:bg-[#5865F2]/40 border border-[#5865F2]/50 text-[#c7d2fe] hover:text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title={`Copiar os Pokémon de ${name} para colar`}
                        >
                          {copiedTrainer === name ? (
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedTrainer === name ? 'Copiado!' : 'Copiar'}</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenRoulette(name)}
                      disabled={isBusy}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-black flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40',
                        isNext
                          ? 'bg-blue-600 hover:bg-blue-500 text-white shadow'
                          : 'bg-cobble-800 hover:bg-cobble-700 text-cobble-200 border border-cobble-600'
                      )}
                      title={`Abrir roleta para ${name}`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Roleta</span>
                    </button>
                  </div>
                </div>

                {/* Clean Stacked Type Rows (1º Tipo, 2º Tipo) */}
                <div className="space-y-1.5">
                  {Array.from({ length: slotCount }).map((_, slotIdx) => {
                    const typeKey = trainerTypes[slotIdx];
                    const slotLabel = `${slotIdx + 1}º Tipo`;

                    if (!typeKey) {
                      return (
                        <button
                          key={`empty-${slotIdx}`}
                          type="button"
                          onClick={() => onOpenRoulette(name)}
                          disabled={isBusy || availableCount === 0}
                          className="w-full rounded-xl border border-dashed border-cobble-700/80 hover:border-blue-400/70 bg-cobble-900/35 hover:bg-blue-950/20 px-3 py-2 flex items-center justify-between gap-2 text-left transition-all cursor-pointer disabled:opacity-40"
                        >
                          <span className="text-xs font-bold text-cobble-400">
                            {slotLabel} • <span className="text-cobble-500 font-normal">Aguardando sorteio</span>
                          </span>
                          <span className="text-[11px] font-black text-blue-300">
                            + Girar / Escolher
                          </span>
                        </button>
                      );
                    }

                    const meta = getTypeVisualMeta(typeKey);
                    const linkedPokemons = claimedTypePokemons[typeKey] || [];
                    const alreadyRolled = Boolean(rolledTypes[typeKey]) && linkedPokemons.length > 0;

                    return (
                      <div
                        key={typeKey}
                        style={{ borderColor: `${meta.color}55` }}
                        className="rounded-xl border bg-cobble-900/85 p-2 flex flex-col sm:flex-row sm:items-center gap-2.5"
                      >
                        {/* Left: Type label + controls */}
                        <div className="flex items-center justify-between sm:justify-start gap-2 sm:min-w-[250px] shrink-0 flex-wrap">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-black text-cobble-400 shrink-0">
                              {slotIdx + 1}º
                            </span>
                            <PokemonTypeBadge type={typeKey} className="!text-[11px]" />
                            {alreadyRolled && (
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {alreadyRolled && (
                              <button
                                type="button"
                                onClick={() => onViewTypePokemons(typeKey, name)}
                                className="p-1 rounded-lg bg-cobble-800 hover:bg-cobble-700 text-yellow-300 border border-cobble-600 transition-colors cursor-pointer"
                                title={`Ver os ${linkedPokemons.length} Pokémon de ${formatPokemonType(typeKey)}`}
                              >
                                <Eye className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onRerollType(typeKey, name)}
                              disabled={isBusy || availableCount === 0}
                              className="px-2 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 font-bold text-[10px] flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40"
                              title={
                                availableCount === 0
                                  ? 'Nenhum outro tipo disponível na roleta'
                                  : `Rolar ${formatPokemonType(typeKey)} novamente na roleta`
                              }
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Rolar Tipo</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDrawTypePokemon(typeKey, name)}
                              disabled={isBusy}
                              className={cn(
                                'px-2 py-1 rounded-lg font-black text-[10px] flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40',
                                alreadyRolled
                                  ? 'bg-cobble-800 hover:bg-cobble-700 text-cobble-200 border border-cobble-600'
                                  : 'bg-yellow-400 hover:bg-yellow-300 text-slate-950 shadow-sm'
                              )}
                              title={`Sortear ${typeQuantity} Pokémon de ${formatPokemonType(typeKey)}`}
                            >
                              <Dices className="w-3 h-3" />
                              {!alreadyRolled && <span>Sortear {typeQuantity}</span>}
                            </button>
                            <button
                              type="button"
                              onClick={() => onUnlinkType(typeKey)}
                              disabled={isBusy}
                              className="p-1 text-cobble-500 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-40"
                              title={`Remover ${formatPokemonType(typeKey)}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Right: Linked Pokémon cleanly spaced */}
                        {linkedPokemons.length > 0 ? (
                          <div className="flex-1 flex flex-wrap gap-1.5">
                            {linkedPokemons.map((p, idx) => (
                              <button
                                key={`${p.id}-${idx}`}
                                type="button"
                                onClick={() => onViewTypePokemons(typeKey, name)}
                                className="flex items-center gap-1.5 rounded-lg bg-cobble-950/90 border border-cobble-800 hover:border-yellow-400/60 px-2 py-1 transition-colors cursor-pointer group"
                                title="Clique para ver os cards e copiar"
                              >
                                <img
                                  src={getPokemonSprite(p)}
                                  alt={p.name}
                                  className="w-7 h-7 object-contain group-hover:scale-110 transition-transform"
                                  loading="lazy"
                                />
                                <span className="text-xs font-bold text-cobble-100 capitalize">
                                  {p.name}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-cobble-400 italic">
                            Clique em <strong className="text-yellow-300 not-italic">Sortear {typeQuantity}</strong> para puxar os Pokémon
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        ) : claimedCount > 0 ? (
          <div className="space-y-2">
            {Object.keys(claimedTypes).map((typeKey) => {
              const linkedPokemons = claimedTypePokemons[typeKey] || [];
              const meta = getTypeVisualMeta(typeKey);
              return (
                <div
                  key={typeKey}
                  style={{ borderColor: `${meta.color}66` }}
                  className="rounded-2xl border bg-cobble-950/70 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <PokemonTypeBadge type={typeKey} />
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {linkedPokemons.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onViewTypePokemons(typeKey, '')}
                          className="px-2.5 py-1 rounded-lg bg-cobble-800 hover:bg-cobble-700 text-yellow-300 border border-cobble-600 font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver / Copiar</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRerollType(typeKey, '')}
                        disabled={isBusy || availableCount === 0}
                        className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 font-bold text-xs flex items-center gap-1 cursor-pointer disabled:opacity-40"
                        title={
                          availableCount === 0
                            ? 'Nenhum outro tipo disponível na roleta'
                            : `Rolar ${formatPokemonType(typeKey)} novamente na roleta`
                        }
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Rolar Tipo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDrawTypePokemon(typeKey, '')}
                        disabled={isBusy}
                        className="px-2.5 py-1 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <Dices className="w-3.5 h-3.5" />
                        <span>{linkedPokemons.length > 0 ? 'Re-sortear' : `Sortear ${typeQuantity}`}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUnlinkType(typeKey)}
                        disabled={isBusy}
                        className="p-1 text-cobble-400 hover:text-red-400 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {linkedPokemons.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {linkedPokemons.map((p, idx) => (
                        <button
                          key={`${p.id}-${idx}`}
                          type="button"
                          onClick={() => onViewTypePokemons(typeKey, '')}
                          className="flex items-center gap-1.5 rounded-lg bg-cobble-900 border border-cobble-800 hover:border-yellow-400/60 px-2.5 py-1 cursor-pointer"
                        >
                          <img src={getPokemonSprite(p)} alt={p.name} className="w-7 h-7 object-contain" />
                          <span className="text-xs font-bold text-cobble-100 capitalize">{p.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center p-6 rounded-2xl border border-dashed border-cobble-700/80 bg-cobble-950/40">
            <div className="w-14 h-14 rounded-2xl bg-yellow-500/15 border border-yellow-500/40 flex items-center justify-center mb-3">
              <Sparkles className="w-7 h-7 text-yellow-400" />
            </div>
            <h4 className="text-base font-black text-white">
              Selecione os participantes ao lado
            </h4>
            <p className="text-xs text-cobble-400 max-w-md mt-1.5 leading-relaxed">
              Clique nos treinadores à direita para adicioná-los a este sorteio, ajuste os filtros e abra a roleta abaixo para sortear os 2 tipos e os Pokémon de cada participante.
            </p>
          </div>
        )}
      </div>

      {/* Primary Modal Trigger */}
      <div className="pt-1 shrink-0">
        {allTrainersHaveTwoTypes && nextPendingTrainer ? (
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              onClick={() => onDrawAllTrainerPokemons(nextPendingTrainer)}
              disabled={isBusy}
              size="sm"
              className="flex-1 py-3 px-4 text-sm font-black shadow-xl transition-all rounded-xl active:scale-95 cursor-pointer !bg-gradient-to-r !from-yellow-400 !to-yellow-500 hover:!from-yellow-300 hover:!to-yellow-400 !text-slate-950 !border-yellow-600 shadow-yellow-500/20"
            >
              <Zap className="w-4 h-4 mr-1.5 shrink-0" />
              <span className="truncate">
                Sortear {nextPendingTrainerTypeCount * typeQuantity} Pokémon • {nextPendingTrainer}
              </span>
            </Button>
            <Button
              onClick={() => onOpenRoulette(nextPendingTrainer)}
              disabled={isBusy}
              variant="secondary"
              size="sm"
              className="py-3 px-4 text-xs sm:text-sm font-black rounded-xl border-cobble-600 hover:border-yellow-400 cursor-pointer shrink-0"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              <span>Abrir Roleta</span>
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => onOpenRoulette(nextSpinTrainer || undefined)}
            disabled={isBusy}
            size="sm"
            className="w-full py-3 px-5 text-sm sm:text-base font-black shadow-xl transition-all rounded-xl active:scale-95 cursor-pointer !bg-gradient-to-r !from-yellow-400 !to-yellow-500 hover:!from-yellow-300 hover:!to-yellow-400 !text-slate-950 !border-yellow-600 shadow-yellow-500/20"
          >
            <Sparkles className="w-5 h-5 mr-2 shrink-0" />
            <span>
              {nextSpinTrainer
                ? `Abrir Roleta de Tipos • Vez de ${nextSpinTrainer} (${currentRound}º Tipo)`
                : 'Abrir Roleta de Tipos'}
            </span>
          </Button>
        )}
      </div>
    </div>
  );
}
