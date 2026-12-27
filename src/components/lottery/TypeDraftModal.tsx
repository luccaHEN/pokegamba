import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Copy,
  Crown,
  Dices,
  Eye,
  Grid2X2,
  Image as ImageIcon,
  RefreshCw,
  Shuffle,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { Pokemon } from '../../types/pokemon';
import { cn } from '../../utils/cn';
import { copyToClipboard, formatLotteryForDiscord } from '../../utils/discord';
import { copyImageBlobToClipboard, downloadImageBlob, generateLotteryCardImage } from '../../utils/cardGenerator';
import {
  getNextPendingPokemonTrainer,
  getTypeDraftRoundInfo,
  replaceClaimedType,
} from '../../utils/typeDraft';
import { ALL_POKEMON_TYPES, getTypeIconUrl, getTypeVisualMeta } from '../../utils/typeMeta';
import { PokemonTypeBadge, formatPokemonType } from '../pokemon/PokemonTypeBadge';
import { Button } from '../ui/Button';
import { TypeWheel, type TypeWheelHandle } from './TypeWheel';
import raticateImg from '../../assets/raticate.png';

interface TypeDraftModalProps {
  isOpen: boolean;
  initialTrainer?: string | null;
  initialRerollTarget?: { typeKey: string; trainer: string } | null;
  onClose: () => void;
  orderedParticipants: string[];
  draftOrder: string[];
  availableWheelTypes: string[];
  claimedTypes: Record<string, string>;
  claimedTypePokemons: Record<string, Pokemon[]>;
  rolledTypes: Record<string, boolean>;
  typeQuantity: number;
  isDrawingPokemon: boolean;
  rerollingIndex: number | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSpinComplete: (winnerType: string, trainer: string) => void;
  onReplaceType: (oldTypeKey: string, newTypeKey: string, trainer: string) => void;
  onAssignManualType: (typeKey: string, trainer: string) => void;
  onDrawPokemonsForType: (typeKey: string, trainer: string) => Promise<void>;
  onDrawAllTypesForTrainer: (trainer: string) => Promise<void>;
  onRerollSinglePokemon: (typeKey: string, index: number) => Promise<void>;
  onViewTypeInFullModal: (typeKey: string, trainer: string) => void;
  onViewTrainerInFullModal: (trainer: string) => void;
  onQuickShuffleOrder: () => string[];
  onUnlinkType: (typeKey: string) => void;
  onResetDraft: () => void;
}

function getPokemonSprite(pokemon: Pokemon): string {
  if (pokemon.id === 20 || pokemon.name === 'raticate' || pokemon.name === 'raticate-alola') {
    return raticateImg;
  }
  return (
    pokemon.sprites.other?.['official-artwork']?.front_default ||
    pokemon.sprites.front_default ||
    ''
  );
}

export function TypeDraftModal({
  isOpen,
  initialTrainer,
  initialRerollTarget,
  onClose,
  orderedParticipants,
  draftOrder,
  availableWheelTypes,
  claimedTypes,
  claimedTypePokemons,
  rolledTypes,
  typeQuantity,
  isDrawingPokemon,
  rerollingIndex,
  soundEnabled,
  onToggleSound,
  onSpinComplete,
  onReplaceType,
  onAssignManualType,
  onDrawPokemonsForType,
  onDrawAllTypesForTrainer,
  onRerollSinglePokemon,
  onViewTypeInFullModal,
  onViewTrainerInFullModal,
  onQuickShuffleOrder,
  onUnlinkType,
  onResetDraft,
}: TypeDraftModalProps) {
  const wheelRef = useRef<TypeWheelHandle>(null);
  const spinningTrainerRef = useRef<string>('');
  const rerollTargetRef = useRef<{ oldTypeKey: string; trainer: string } | null>(null);
  const pendingAutoSpinRef = useRef<boolean>(false);

  const [modalStep, setModalStep] = useState<'types' | 'pokemon'>('types');
  const [activeTrainer, setActiveTrainer] = useState<string>('');
  const [activeUnassignedType, setActiveUnassignedType] = useState<string | null>(null);
  const [activeRerollOldType, setActiveRerollOldType] = useState<string | null>(null);
  const [lastWonResult, setLastWonResult] = useState<{ typeKey: string; trainer: string } | null>(null);
  const [isSpinningWheel, setIsSpinningWheel] = useState(false);
  const [inputMode, setInputMode] = useState<'wheel' | 'manual'>('wheel');
  const [copiedText, setCopiedText] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [shuffledNotice, setShuffledNotice] = useState(false);

  const roundInfo = getTypeDraftRoundInfo(orderedParticipants, claimedTypes);
  const allTrainersHaveTwoTypes =
    orderedParticipants.length > 0 &&
    orderedParticipants.every(
      (trainer) =>
        Object.values(claimedTypes).filter((owner) => owner === trainer).length >= 2
    );
  const nextPendingPokemonTrainer = getNextPendingPokemonTrainer(
    orderedParticipants,
    claimedTypes,
    rolledTypes,
    claimedTypePokemons
  );

  useEffect(() => {
    if (!isOpen) return;

    rerollTargetRef.current = null;
    spinningTrainerRef.current = '';
    pendingAutoSpinRef.current = false;
    setActiveRerollOldType(null);
    setLastWonResult(null);
    setInputMode('wheel');
    setCopiedText(false);
    setCopiedImage(false);

    if (initialRerollTarget && availableWheelTypes.length > 0) {
      setModalStep('types');
      setActiveTrainer(initialRerollTarget.trainer);
      setActiveUnassignedType(Object.keys(claimedTypes)[0] || null);
      setActiveRerollOldType(initialRerollTarget.typeKey);
      rerollTargetRef.current = {
        oldTypeKey: initialRerollTarget.typeKey,
        trainer: initialRerollTarget.trainer,
      };
      spinningTrainerRef.current = initialRerollTarget.trainer;
      pendingAutoSpinRef.current = true;
      return;
    }

    const allDoneTypes =
      orderedParticipants.length > 0 &&
      orderedParticipants.every(
        (trainer) =>
          Object.values(claimedTypes).filter((owner) => owner === trainer).length >= 2
      );

    if (allDoneTypes) {
      setModalStep('pokemon');
      const targetTrainer =
        (initialTrainer && orderedParticipants.includes(initialTrainer) ? initialTrainer : '') ||
        nextPendingPokemonTrainer ||
        orderedParticipants[0] ||
        '';
      setActiveTrainer(targetTrainer);
      setActiveUnassignedType(null);
    } else {
      setModalStep('types');
      const startTrainer =
        (initialTrainer && orderedParticipants.includes(initialTrainer) ? initialTrainer : '') ||
        roundInfo.nextTrainer ||
        orderedParticipants[0] ||
        '';
      setActiveTrainer(startTrainer);
      setActiveUnassignedType(Object.keys(claimedTypes)[0] || null);
    }
    // Initialize only when modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialTrainer, initialRerollTarget]);

  useEffect(() => {
    if (
      isOpen &&
      modalStep === 'types' &&
      inputMode === 'wheel' &&
      pendingAutoSpinRef.current &&
      wheelRef.current &&
      !isSpinningWheel &&
      availableWheelTypes.length > 0
    ) {
      pendingAutoSpinRef.current = false;
      wheelRef.current.spin();
    }
  }, [isOpen, modalStep, inputMode, isSpinningWheel, availableWheelTypes.length]);

  if (!isOpen) return null;

  const claimedEntries = Object.entries(claimedTypes);
  const totalClaimedCount = claimedEntries.length;
  const totalRolledCount = claimedEntries.filter(
    ([t]) => Boolean(rolledTypes[t]) && (claimedTypePokemons[t]?.length || 0) > 0
  ).length;

  const activeTrainerTypes = activeTrainer
    ? claimedEntries
        .filter(([, owner]) => owner === activeTrainer)
        .map(([typeKey]) => typeKey)
    : claimedEntries.map(([typeKey]) => typeKey);

  const activeTrainerRoundNumber = activeTrainerTypes.length + 1;
  const activeTrainerAllPokemons = activeTrainerTypes.flatMap(
    (t) => claimedTypePokemons[t] || []
  );
  const activeTrainerHasPendingTypes =
    activeTrainerTypes.length > 0 &&
    activeTrainerTypes.some(
      (t) => !rolledTypes[t] || (claimedTypePokemons[t]?.length || 0) === 0
    );
  const activeTrainerAllRolled =
    activeTrainerTypes.length > 0 && !activeTrainerHasPendingTypes && activeTrainerAllPokemons.length > 0;

  const advanceAfterTypeAssignment = (
    winnerType: string,
    owner: string,
    replacedOldTypeKey?: string
  ) => {
    const simulatedClaimed = replacedOldTypeKey
      ? replaceClaimedType(claimedTypes, replacedOldTypeKey, winnerType, owner)
      : { ...claimedTypes, [winnerType]: owner };
    setLastWonResult({ typeKey: winnerType, trainer: owner });

    if (orderedParticipants.length === 0) {
      setActiveUnassignedType(winnerType);
      return;
    }

    const nextInfo = getTypeDraftRoundInfo(orderedParticipants, simulatedClaimed);
    setActiveTrainer(nextInfo.nextTrainer);
  };

  const startWheelSpinForTrainer = (trainer: string, rerollOldType?: string) => {
    if (isSpinningWheel || isDrawingPokemon || availableWheelTypes.length === 0) return;
    spinningTrainerRef.current = trainer;
    rerollTargetRef.current = rerollOldType ? { oldTypeKey: rerollOldType, trainer } : null;
    setActiveTrainer(trainer);
    setActiveRerollOldType(rerollOldType || null);
    setInputMode('wheel');
    setModalStep('types');

    if (modalStep === 'types' && inputMode === 'wheel' && wheelRef.current) {
      wheelRef.current.spin();
    } else {
      pendingAutoSpinRef.current = true;
    }
  };

  const handleWheelSpinStart = () => {
    if (!spinningTrainerRef.current) {
      spinningTrainerRef.current = activeTrainer;
    }
    setIsSpinningWheel(true);
  };

  const handleWheelSpinComplete = (winnerType: string) => {
    setIsSpinningWheel(false);
    const rerollTarget = rerollTargetRef.current;
    const owner = rerollTarget ? rerollTarget.trainer : spinningTrainerRef.current || activeTrainer;
    spinningTrainerRef.current = '';
    rerollTargetRef.current = null;
    setActiveRerollOldType(null);

    if (!winnerType) return;

    if (rerollTarget) {
      onReplaceType(rerollTarget.oldTypeKey, winnerType, owner);
      advanceAfterTypeAssignment(winnerType, owner, rerollTarget.oldTypeKey);
    } else {
      onSpinComplete(winnerType, owner);
      advanceAfterTypeAssignment(winnerType, owner);
    }
  };

  const handlePickManual = (typeKey: string) => {
    if (isSpinningWheel || isDrawingPokemon) return;
    onAssignManualType(typeKey, activeTrainer);
    advanceAfterTypeAssignment(typeKey, activeTrainer);
  };

  const handleGoToPokemonPhase = () => {
    if (isSpinningWheel || isDrawingPokemon) return;
    if (orderedParticipants.length > 0) {
      setActiveTrainer(nextPendingPokemonTrainer || orderedParticipants[0]);
    } else {
      setActiveUnassignedType(claimedEntries[0]?.[0] || null);
    }
    setCopiedText(false);
    setCopiedImage(false);
    setModalStep('pokemon');
  };

  const handleSelectTrainerInPokemonStep = (trainer: string) => {
    if (isDrawingPokemon) return;
    setActiveTrainer(trainer);
    setCopiedText(false);
    setCopiedImage(false);
  };

  // Copy all Pokémon of activeTrainer (or activeUnassignedType if no trainers)
  const copyTargetPokemons =
    orderedParticipants.length > 0
      ? activeTrainerAllPokemons
      : activeUnassignedType
        ? claimedTypePokemons[activeUnassignedType] || []
        : [];
  const copyTargetTypes =
    orderedParticipants.length > 0
      ? activeTrainerTypes
      : activeUnassignedType
        ? [activeUnassignedType]
        : [];

  const handleCopyDrawnText = async () => {
    if (copyTargetPokemons.length === 0) return;
    const owners = activeTrainer ? Array(copyTargetPokemons.length).fill(activeTrainer) : undefined;
    const text = formatLotteryForDiscord(
      copyTargetPokemons,
      owners,
      copyTargetTypes.map((t) => `Tipo: ${formatPokemonType(t)}`)
    );
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2500);
    }
  };

  const handleCopyDrawnImage = async () => {
    if (isGeneratingImage || copyTargetPokemons.length === 0) return;
    setIsGeneratingImage(true);
    try {
      const owners = activeTrainer ? Array(copyTargetPokemons.length).fill(activeTrainer) : [];
      const blob = await generateLotteryCardImage(copyTargetPokemons, owners);
      const copied = await copyImageBlobToClipboard(blob);
      if (copied) {
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 2500);
      } else {
        downloadImageBlob(blob, `sorteio-${activeTrainer || 'tipos'}-${Date.now()}.png`);
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 2500);
      }
    } catch (err) {
      console.error('Erro ao gerar imagem do card:', err);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[115] bg-cobble-950/95 backdrop-blur-xl p-2 sm:p-4 flex items-center justify-center overflow-y-auto"
        onClick={() => {
          if (!isSpinningWheel && !isDrawingPokemon) onClose();
        }}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 12 }}
          transition={{ type: 'spring', damping: 22, stiffness: 260 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-cobble-900 border-2 border-cobble-700 rounded-3xl shadow-2xl max-w-5xl w-full max-h-[92dvh] flex flex-col overflow-hidden"
        >
          {/* Header with Phase Tabs */}
          <div className="px-5 py-3 bg-cobble-800/90 border-b border-cobble-700 flex items-center justify-between gap-3 flex-wrap shrink-0">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-400 shrink-0" />
                <h3 className="text-base sm:text-lg font-black text-white">
                  Draft por Tipo
                </h3>
              </div>

              <div className="flex items-center gap-1 bg-cobble-950/90 p-1 rounded-xl border border-cobble-700">
                <button
                  type="button"
                  onClick={() => {
                    if (isSpinningWheel || isDrawingPokemon) return;
                    setModalStep('types');
                    if (orderedParticipants.length > 0) {
                      setActiveTrainer(roundInfo.nextTrainer || orderedParticipants[0]);
                    }
                  }}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5',
                    modalStep === 'types'
                      ? 'bg-blue-600 text-white'
                      : 'text-cobble-300 hover:text-white'
                  )}
                >
                  <span>1. Sortear Tipos</span>
                  {allTrainersHaveTwoTypes && (
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleGoToPokemonPhase}
                  disabled={totalClaimedCount === 0 || isSpinningWheel || isDrawingPokemon}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40',
                    modalStep === 'pokemon'
                      ? 'bg-yellow-400 text-slate-950'
                      : 'text-cobble-300 hover:text-white'
                  )}
                >
                  <span>2. Sortear Pokémon</span>
                  {totalClaimedCount > 0 && (
                    <span className="text-[10px] opacity-80">
                      ({totalRolledCount}/{totalClaimedCount})
                    </span>
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSpinningWheel || isDrawingPokemon}
              className="p-1.5 rounded-lg text-cobble-400 hover:text-white hover:bg-cobble-700 transition-colors cursor-pointer disabled:opacity-40 shrink-0"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* PHASE 1 & 2: SPINNING TYPES ONE TRAINER AFTER ANOTHER */}
          {modalStep === 'types' ? (
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Wheel / Manual */}
              <div className="lg:col-span-6 flex flex-col items-center gap-3 bg-cobble-950/55 border border-cobble-800 rounded-2xl p-4">
                <div className="w-full flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-cobble-900 p-1 rounded-xl border border-cobble-700">
                    <button
                      type="button"
                      onClick={() => setInputMode('wheel')}
                      disabled={isSpinningWheel}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer transition-colors',
                        inputMode === 'wheel'
                          ? 'bg-blue-600 text-white'
                          : 'text-cobble-300 hover:text-white'
                      )}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Roleta</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode('manual')}
                      disabled={isSpinningWheel}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-black flex items-center gap-1 cursor-pointer transition-colors',
                        inputMode === 'manual'
                          ? 'bg-emerald-600 text-white'
                          : 'text-cobble-300 hover:text-white'
                      )}
                    >
                      <Grid2X2 className="w-3.5 h-3.5" />
                      <span>Escolher</span>
                    </button>
                  </div>

                  <span className="text-xs font-bold text-cobble-400">
                    {availableWheelTypes.length}/{ALL_POKEMON_TYPES.length} na roleta
                  </span>
                </div>

                {activeRerollOldType ? (
                  <div className="w-full rounded-xl bg-amber-500/15 border border-amber-400/60 px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5 truncate">
                      <RefreshCw className={cn('w-4 h-4 text-amber-300 shrink-0', isSpinningWheel && 'animate-spin')} />
                      <span className="truncate">
                        Rolando novamente para{' '}
                        <strong className="text-white">{activeTrainer || 'o draft'}</strong>:
                      </span>
                    </span>
                    <PokemonTypeBadge type={activeRerollOldType} className="!text-[10px]" />
                  </div>
                ) : (
                  activeTrainer &&
                  !allTrainersHaveTwoTypes && (
                    <div className="w-full rounded-xl bg-blue-500/15 border border-blue-400/50 px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-blue-200 flex items-center gap-1.5 truncate">
                        <Crown className="w-4 h-4 text-yellow-400 shrink-0" />
                        <span className="truncate">
                          Próximo giro: <strong className="text-white">{activeTrainer}</strong>
                        </span>
                      </span>
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-blue-600 text-white shrink-0">
                        {activeTrainerRoundNumber}º Tipo
                      </span>
                    </div>
                  )
                )}

                {availableWheelTypes.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-sm font-black text-white">
                      Todos os 18 tipos já foram sorteados!
                    </p>
                    <Button
                      onClick={() => {
                        setLastWonResult(null);
                        onResetDraft();
                      }}
                      size="sm"
                      className="!bg-blue-600 hover:!bg-blue-500 text-white font-black text-xs px-4 py-2 rounded-xl"
                    >
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                      Reiniciar 18 Tipos
                    </Button>
                  </div>
                ) : inputMode === 'wheel' ? (
                  <>
                    <TypeWheel
                      ref={wheelRef}
                      types={availableWheelTypes}
                      selectedType={lastWonResult?.typeKey || null}
                      isSpinning={isSpinningWheel}
                      onSpinStart={handleWheelSpinStart}
                      onSpinComplete={handleWheelSpinComplete}
                      soundEnabled={soundEnabled}
                      onToggleSound={onToggleSound}
                      disabled={isDrawingPokemon}
                      size={320}
                    />

                    {allTrainersHaveTwoTypes && !activeRerollOldType ? (
                      <div className="w-full space-y-2">
                        <Button
                          onClick={handleGoToPokemonPhase}
                          disabled={isSpinningWheel}
                          size="sm"
                          className="w-full py-3 text-sm font-black rounded-xl !bg-gradient-to-r !from-yellow-400 !to-yellow-500 hover:!from-yellow-300 hover:!to-yellow-400 !text-slate-950 shadow-lg cursor-pointer"
                        >
                          <Zap className="w-4 h-4 mr-1.5" />
                          Todos têm 2 tipos! Sortear os Pokémon
                        </Button>
                        {lastWonResult && lastWonResult.typeKey in claimedTypes && availableWheelTypes.length > 0 && (
                          <Button
                            onClick={() =>
                              startWheelSpinForTrainer(lastWonResult.trainer, lastWonResult.typeKey)
                            }
                            disabled={isSpinningWheel || isDrawingPokemon}
                            variant="secondary"
                            size="sm"
                            className="w-full py-2 text-xs font-black rounded-xl !bg-blue-600/20 hover:!bg-blue-600/35 !border-blue-500/50 !text-blue-200 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                            Rolar {formatPokemonType(lastWonResult.typeKey)} Novamente ({lastWonResult.trainer})
                          </Button>
                        )}
                      </div>
                    ) : (
                      <Button
                        onClick={() =>
                          startWheelSpinForTrainer(activeTrainer, activeRerollOldType || undefined)
                        }
                        disabled={isSpinningWheel || isDrawingPokemon}
                        size="sm"
                        className="w-full py-3 text-sm font-black rounded-xl !bg-blue-600 hover:!bg-blue-500 text-white border border-blue-700 shadow-lg cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 mr-1.5" />
                        {isSpinningWheel
                          ? `Girando para ${spinningTrainerRef.current || activeTrainer}...`
                          : activeRerollOldType
                            ? `Rolar novamente para ${activeTrainer || 'o draft'}`
                            : activeTrainer
                              ? `Girar ${activeTrainerRoundNumber}º Tipo para ${activeTrainer}`
                              : 'Girar Roleta de Tipo!'}
                      </Button>
                    )}
                  </>
                ) : (
                  <div className="w-full space-y-2.5">
                    <p className="text-xs font-bold text-cobble-300">
                      Escolha um tipo para{' '}
                      <strong className="text-yellow-300">{activeTrainer || 'o draft'}</strong>:
                    </p>
                    <div className="grid grid-cols-3 gap-2 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
                      {availableWheelTypes.map((typeKey) => {
                        const meta = getTypeVisualMeta(typeKey);
                        return (
                          <button
                            key={typeKey}
                            type="button"
                            onClick={() => handlePickManual(typeKey)}
                            disabled={isSpinningWheel || isDrawingPokemon}
                            style={{ borderColor: `${meta.color}66` }}
                            className="rounded-xl border bg-cobble-900 hover:bg-cobble-800 p-2 flex flex-col items-center gap-1 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer"
                          >
                            <div
                              className="w-8 h-8 rounded-full flex items-center justify-center shadow"
                              style={{ backgroundColor: meta.color }}
                            >
                              <img
                                src={getTypeIconUrl(typeKey)}
                                alt={formatPokemonType(typeKey)}
                                className="w-4 h-4 object-contain"
                              />
                            </div>
                            <span className="text-[11px] font-black text-white capitalize">
                              {formatPokemonType(typeKey)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Clean Player Sequence List */}
              <div className="lg:col-span-6 flex flex-col gap-3">
                {lastWonResult && (
                  <motion.div
                    key={`${lastWonResult.typeKey}-${lastWonResult.trainer}`}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl bg-emerald-500/15 border border-emerald-400/50 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-emerald-200 flex items-center gap-1.5">
                        <span>🎉</span>
                        <span>
                          {lastWonResult.trainer
                            ? `${lastWonResult.trainer} ganhou`
                            : 'Tipo sorteado:'}
                        </span>
                      </span>
                      <PokemonTypeBadge type={lastWonResult.typeKey} />
                    </div>

                    {lastWonResult.typeKey in claimedTypes && (
                      <button
                        type="button"
                        onClick={() =>
                          startWheelSpinForTrainer(lastWonResult.trainer, lastWonResult.typeKey)
                        }
                        disabled={isSpinningWheel || isDrawingPokemon || availableWheelTypes.length === 0}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-black flex items-center gap-1 shadow transition-colors cursor-pointer disabled:opacity-40"
                        title={
                          availableWheelTypes.length === 0
                            ? 'Nenhum outro tipo disponível na roleta'
                            : `Não quer ${formatPokemonType(lastWonResult.typeKey)}? Rolar este tipo novamente`
                        }
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Rolar Novamente</span>
                      </button>
                    )}
                  </motion.div>
                )}

                <div className="bg-cobble-950/60 border border-cobble-800 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-wider text-cobble-300">
                      Ordem dos Treinadores
                    </span>
                    <div className="flex items-center gap-2">
                      {orderedParticipants.length >= 2 && !allTrainersHaveTwoTypes && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isSpinningWheel) return;
                            const nextOrder = onQuickShuffleOrder();
                            const nextInfo = getTypeDraftRoundInfo(nextOrder, claimedTypes);
                            if (nextInfo.nextTrainer) {
                              setActiveTrainer(nextInfo.nextTrainer);
                            }
                            setShuffledNotice(true);
                            setTimeout(() => setShuffledNotice(false), 1800);
                          }}
                          disabled={isSpinningWheel}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/45 text-yellow-300 hover:text-white text-[11px] font-black flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40"
                          title="Sortear rapidamente a ordem dos treinadores"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>{shuffledNotice ? 'Ordem Sorteada!' : 'Sortear Ordem'}</span>
                        </button>
                      )}
                      {orderedParticipants.length > 0 && (
                        <span className="text-[11px] font-bold text-blue-300">
                          {allTrainersHaveTwoTypes
                            ? '2 tipos completos ✓'
                            : `Rodada ${roundInfo.currentRound}/2 (${roundInfo.completedInRound}/${roundInfo.totalTrainers})`}
                        </span>
                      )}
                    </div>
                  </div>

                  {orderedParticipants.length > 0 ? (
                    <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
                      {orderedParticipants.map((name) => {
                        const typesOfTrainer = claimedEntries
                          .filter(([, owner]) => owner === name)
                          .map(([typeKey]) => typeKey);
                        const isTurn = activeTrainer === name && !allTrainersHaveTwoTypes;
                        const draftIdx = draftOrder.indexOf(name);

                        return (
                          <div
                            key={name}
                            onClick={() => {
                              if (!isSpinningWheel) setActiveTrainer(name);
                            }}
                            className={cn(
                              'rounded-xl border px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-all',
                              isTurn
                                ? 'bg-blue-500/15 border-blue-400 shadow-sm'
                                : 'bg-cobble-900/75 border-cobble-800 hover:border-cobble-600'
                            )}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {draftIdx !== -1 && (
                                <span className="text-[11px] font-black text-yellow-400 font-mono shrink-0">
                                  {draftIdx + 1}º
                                </span>
                              )}
                              <span className="text-xs font-black text-white truncate">
                                {name}
                              </span>
                              {isTurn && (
                                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-600 text-white shrink-0">
                                  Vez
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {[0, 1].map((slotIdx) => {
                                const tKey = typesOfTrainer[slotIdx];
                                if (!tKey) {
                                  return (
                                    <span
                                      key={slotIdx}
                                      className="text-[10px] font-bold text-cobble-500 border border-dashed border-cobble-700 rounded-lg px-2 py-0.5"
                                    >
                                      {slotIdx + 1}º
                                    </span>
                                  );
                                }
                                return (
                                  <div
                                    key={tKey}
                                    className="inline-flex items-center gap-1 bg-cobble-950 border border-cobble-700 rounded-lg px-1 py-0.5"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <PokemonTypeBadge type={tKey} className="!text-[10px] !px-1.5 !py-0" />
                                    <button
                                      type="button"
                                      onClick={() => startWheelSpinForTrainer(name, tKey)}
                                      disabled={isSpinningWheel || isDrawingPokemon || availableWheelTypes.length === 0}
                                      className="text-cobble-400 hover:text-blue-300 transition-colors cursor-pointer disabled:opacity-40"
                                      title={
                                        availableWheelTypes.length === 0
                                          ? 'Nenhum outro tipo disponível na roleta'
                                          : `Rolar ${formatPokemonType(tKey)} novamente`
                                      }
                                    >
                                      <RefreshCw className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveTrainer(name);
                                        onUnlinkType(tKey);
                                      }}
                                      disabled={isSpinningWheel}
                                      className="text-cobble-500 hover:text-red-400 cursor-pointer"
                                      title={`Remover ${formatPokemonType(tKey)}`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-cobble-400">
                        Tipos sorteados ({totalClaimedCount}):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {claimedEntries.map(([tKey]) => (
                          <div
                            key={tKey}
                            className="inline-flex items-center gap-1 bg-cobble-900 border border-cobble-700 rounded-lg px-1.5 py-0.5"
                          >
                            <PokemonTypeBadge type={tKey} className="!text-[10px]" />
                            <button
                              type="button"
                              onClick={() => startWheelSpinForTrainer('', tKey)}
                              disabled={isSpinningWheel || isDrawingPokemon || availableWheelTypes.length === 0}
                              className="text-cobble-400 hover:text-blue-300 cursor-pointer disabled:opacity-40"
                              title={
                                availableWheelTypes.length === 0
                                  ? 'Nenhum outro tipo disponível na roleta'
                                  : `Rolar ${formatPokemonType(tKey)} novamente`
                              }
                            >
                              <RefreshCw className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUnlinkType(tKey)}
                              className="text-cobble-500 hover:text-red-400 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {totalClaimedCount > 0 && (
                  <Button
                    onClick={handleGoToPokemonPhase}
                    disabled={isSpinningWheel || isDrawingPokemon}
                    variant={allTrainersHaveTwoTypes ? 'primary' : 'secondary'}
                    size="sm"
                    className={cn(
                      'w-full py-2.5 text-xs font-black rounded-xl cursor-pointer',
                      allTrainersHaveTwoTypes &&
                        '!bg-gradient-to-r !from-yellow-400 !to-yellow-500 hover:!from-yellow-300 hover:!to-yellow-400 !text-slate-950'
                    )}
                  >
                    <Dices className="w-4 h-4 mr-1.5" />
                    Ir para Sortear Pokémon ({totalRolledCount}/{totalClaimedCount})
                  </Button>
                )}
              </div>
            </div>
          ) : (
            /* PHASE 3: DRAW BOTH TYPES (e.g. 3 + 3 = 6 POKEMON) AT ONCE PER TRAINER */
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
              {/* Trainer Selector Bar */}
              {orderedParticipants.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {orderedParticipants.map((name) => {
                    const typesOfTrainer = claimedEntries
                      .filter(([, owner]) => owner === name)
                      .map(([typeKey]) => typeKey);
                    const isSelected = activeTrainer === name;
                    const pokemonCount = typesOfTrainer.reduce(
                      (sum, t) => sum + (claimedTypePokemons[t]?.length || 0),
                      0
                    );
                    const allTrainerDone =
                      typesOfTrainer.length > 0 &&
                      typesOfTrainer.every(
                        (t) => Boolean(rolledTypes[t]) && (claimedTypePokemons[t]?.length || 0) > 0
                      );

                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => handleSelectTrainerInPokemonStep(name)}
                        disabled={isDrawingPokemon}
                        className={cn(
                          'px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer',
                          isSelected
                            ? 'bg-yellow-400 text-slate-950 border-yellow-300 font-black shadow'
                            : 'bg-cobble-950/70 text-cobble-200 border-cobble-700 hover:border-cobble-500'
                        )}
                      >
                        <span>👑 {name}</span>
                        <span
                          className={cn(
                            'text-[10px] px-1.5 rounded-full font-black',
                            isSelected
                              ? 'bg-slate-950/20 text-slate-950'
                              : allTrainerDone
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-cobble-800 text-cobble-400'
                          )}
                        >
                          {pokemonCount}/{typesOfTrainer.length * typeQuantity}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Main Pokémon Box */}
              <div className="flex-1 bg-cobble-950/70 border border-cobble-700/80 rounded-2xl p-5 flex flex-col justify-between gap-4 min-h-[340px]">
                {isDrawingPokemon ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                      className="w-12 h-12 rounded-full border-4 border-yellow-400 border-t-transparent mb-3"
                    />
                    <h4 className="text-lg font-black text-white">
                      Sorteando {activeTrainerTypes.length * typeQuantity} Pokémon de uma vez...
                    </h4>
                    {activeTrainer && (
                      <p className="text-xs text-yellow-300 font-bold mt-1">
                        👑 {activeTrainer} •{' '}
                        {activeTrainerTypes.map((t) => formatPokemonType(t)).join(' + ')}
                      </p>
                    )}
                  </div>
                ) : orderedParticipants.length > 0 ? (
                  activeTrainerTypes.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-3">
                      <p className="text-sm font-bold text-cobble-300">
                        {activeTrainer} ainda não tem tipos sorteados.
                      </p>
                      <Button
                        onClick={() => setModalStep('types')}
                        size="sm"
                        className="!bg-blue-600 hover:!bg-blue-500 text-white font-black text-xs px-4 py-2 rounded-xl cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                        Voltar para Sortear Tipos
                      </Button>
                    </div>
                  ) : activeTrainerHasPendingTypes ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-5">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-cobble-400 mb-2">
                          Tipos de 👑 {activeTrainer}
                        </p>
                        <div className="flex items-center justify-center gap-3 flex-wrap">
                          {activeTrainerTypes.map((tKey, idx) => (
                            <div
                              key={tKey}
                              className="flex items-center gap-2 bg-cobble-900 border border-cobble-700 rounded-xl px-3.5 py-2"
                            >
                              <span className="text-xs font-black text-cobble-400">
                                {idx + 1}º ({typeQuantity})
                              </span>
                              <PokemonTypeBadge type={tKey} className="text-sm px-3 py-0.5" />
                              <button
                                type="button"
                                onClick={() => startWheelSpinForTrainer(activeTrainer, tKey)}
                                disabled={isDrawingPokemon || availableWheelTypes.length === 0}
                                className="px-2 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/40 text-blue-200 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40"
                                title={
                                  availableWheelTypes.length === 0
                                    ? 'Nenhum outro tipo disponível na roleta'
                                    : `Não quer ${formatPokemonType(tKey)}? Rolar este tipo novamente`
                                }
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Rolar Tipo</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <Button
                        onClick={() => onDrawAllTypesForTrainer(activeTrainer)}
                        disabled={isDrawingPokemon}
                        size="sm"
                        className="px-8 py-3.5 text-sm sm:text-base font-black rounded-xl !bg-gradient-to-r !from-yellow-400 !to-yellow-500 hover:!from-yellow-300 hover:!to-yellow-400 !text-slate-950 shadow-xl cursor-pointer"
                      >
                        <Zap className="w-5 h-5 mr-2" />
                        Sortear {activeTrainerTypes.length * typeQuantity} Pokémon de uma vez ({activeTrainer})
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-emerald-400" />
                            <span className="text-sm font-black text-white">
                              👑 {activeTrainer} • {activeTrainerAllPokemons.length} Pokémon sorteados
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onViewTrainerInFullModal(activeTrainer)}
                            className="px-2.5 py-1 rounded-lg bg-cobble-800 hover:bg-cobble-700 border border-cobble-600 text-xs font-bold text-yellow-300 flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Abrir Cards Grandes</span>
                          </button>
                        </div>

                        {/* Grouped sections for 1st & 2nd type together */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                          {activeTrainerTypes.map((tKey, slotIdx) => {
                            const pokes = claimedTypePokemons[tKey] || [];
                            const meta = getTypeVisualMeta(tKey);
                            return (
                              <div
                                key={tKey}
                                style={{ borderColor: `${meta.color}55` }}
                                className="rounded-2xl border bg-cobble-900/80 p-3 space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-black text-cobble-400">
                                      {slotIdx + 1}º Tipo
                                    </span>
                                    <PokemonTypeBadge type={tKey} />
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => startWheelSpinForTrainer(activeTrainer, tKey)}
                                      disabled={isDrawingPokemon || availableWheelTypes.length === 0}
                                      className="px-2 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/40 text-[11px] font-bold text-blue-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                                      title={
                                        availableWheelTypes.length === 0
                                          ? 'Nenhum outro tipo disponível na roleta'
                                          : `Rolar ${formatPokemonType(tKey)} novamente na roleta`
                                      }
                                    >
                                      <RefreshCw className="w-3 h-3" />
                                      <span>Rolar Tipo</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDrawPokemonsForType(tKey, activeTrainer)}
                                      disabled={isDrawingPokemon}
                                      className="px-2 py-1 rounded-lg bg-cobble-800 hover:bg-cobble-700 border border-cobble-600 text-[11px] font-bold text-cobble-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                                      title={`Re-sortear apenas os ${typeQuantity} de ${formatPokemonType(tKey)}`}
                                    >
                                      <RefreshCw className="w-3 h-3" />
                                      <span>Re-sortear</span>
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2">
                                  {pokes.map((p, idx) => (
                                    <div
                                      key={`${p.id}-${idx}`}
                                      className="rounded-xl bg-cobble-950/90 border border-cobble-800 p-2 flex flex-col items-center text-center relative group"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => onRerollSinglePokemon(tKey, idx)}
                                        disabled={rerollingIndex !== null || isDrawingPokemon}
                                        className="absolute top-1 right-1 p-1 rounded-md bg-cobble-900 border border-cobble-700 text-cobble-400 hover:text-yellow-300 hover:border-yellow-400 transition-colors cursor-pointer disabled:opacity-40"
                                        title={`Re-sortear apenas ${p.name}`}
                                      >
                                        <RefreshCw
                                          className={cn(
                                            'w-2.5 h-2.5',
                                            rerollingIndex === idx && 'animate-spin text-yellow-400'
                                          )}
                                        />
                                      </button>

                                      <Link
                                        to={`/pokemon/${p.id}`}
                                        className="flex flex-col items-center w-full mt-1"
                                      >
                                        <img
                                          src={getPokemonSprite(p)}
                                          alt={p.name}
                                          className="w-16 h-16 object-contain drop-shadow group-hover:scale-105 transition-transform"
                                        />
                                        <span className="text-[10px] font-mono text-cobble-400 mt-0.5">
                                          #{String(p.id).padStart(3, '0')}
                                        </span>
                                        <span className="text-xs font-black text-white capitalize truncate w-full">
                                          {p.name}
                                        </span>
                                      </Link>

                                      <div className="flex flex-wrap justify-center gap-0.5 mt-1">
                                        {p.types.map((t) => (
                                          <PokemonTypeBadge
                                            key={t.type.name}
                                            type={t.type.name}
                                            className="!text-[8px] !px-1 !py-0"
                                          />
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {activeTrainerAllRolled && (
                        <div className="space-y-2.5 pt-2 border-t border-cobble-800">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={handleCopyDrawnText}
                              className={cn(
                                'py-2 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                                copiedText
                                  ? 'bg-emerald-600 border-emerald-500 text-white'
                                  : 'bg-[#5865F2]/25 hover:bg-[#5865F2]/40 border-[#5865F2]/60 text-[#c7d2fe] hover:text-white'
                              )}
                            >
                              {copiedText ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                              <span>
                                {copiedText
                                  ? 'Texto Copiado!'
                                  : `Copiar Texto Discord (${activeTrainerAllPokemons.length})`}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={handleCopyDrawnImage}
                              disabled={isGeneratingImage}
                              className={cn(
                                'py-2 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50',
                                copiedImage
                                  ? 'bg-emerald-600 border-emerald-500 text-white'
                                  : 'bg-emerald-600/25 hover:bg-emerald-600/40 border-emerald-500/60 text-emerald-200 hover:text-white'
                              )}
                            >
                              {copiedImage ? (
                                <Check className="w-4 h-4" />
                              ) : (
                                <ImageIcon className="w-4 h-4" />
                              )}
                              <span>
                                {isGeneratingImage
                                  ? 'Gerando...'
                                  : copiedImage
                                    ? 'Imagem Copiada!'
                                    : `Copiar Card Imagem (${activeTrainerAllPokemons.length})`}
                              </span>
                            </button>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            {nextPendingPokemonTrainer &&
                            nextPendingPokemonTrainer !== activeTrainer ? (
                              <Button
                                onClick={() => {
                                  setCopiedText(false);
                                  setCopiedImage(false);
                                  setActiveTrainer(nextPendingPokemonTrainer);
                                }}
                                size="sm"
                                className="flex-1 py-2.5 text-xs sm:text-sm font-black rounded-xl !bg-blue-600 hover:!bg-blue-500 text-white cursor-pointer"
                              >
                                <ArrowRight className="w-4 h-4 mr-1.5" />
                                Próximo Treinador: {nextPendingPokemonTrainer}
                              </Button>
                            ) : (
                              <Button
                                onClick={onClose}
                                size="sm"
                                className="flex-1 py-2.5 text-xs sm:text-sm font-black rounded-xl !bg-emerald-600 hover:!bg-emerald-500 text-white cursor-pointer"
                              >
                                <Check className="w-4 h-4 mr-1.5" />
                                Tudo Completo! Ver Quadro
                              </Button>
                            )}

                            <Button
                              onClick={() => onDrawAllTypesForTrainer(activeTrainer)}
                              variant="secondary"
                              size="sm"
                              className="py-2.5 px-4 text-xs font-bold rounded-xl cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                              Re-sortear os {activeTrainerAllPokemons.length}
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  )
                ) : (
                  /* Fallback when no trainers were added */
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {claimedEntries.map(([tKey]) => (
                        <button
                          key={tKey}
                          type="button"
                          onClick={() => setActiveUnassignedType(tKey)}
                          className={cn(
                            'px-3 py-1 rounded-xl border cursor-pointer',
                            activeUnassignedType === tKey
                              ? 'border-yellow-400 bg-yellow-500/20'
                              : 'border-cobble-700 bg-cobble-900'
                          )}
                        >
                          <PokemonTypeBadge type={tKey} />
                        </button>
                      ))}
                    </div>

                    {activeUnassignedType && (
                      <div className="space-y-3">
                        {(claimedTypePokemons[activeUnassignedType]?.length || 0) > 0 ? (
                          <>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {(claimedTypePokemons[activeUnassignedType] || []).map((p, idx) => (
                                <div
                                  key={`${p.id}-${idx}`}
                                  className="rounded-xl bg-cobble-900 border border-cobble-700 p-3 flex flex-col items-center text-center"
                                >
                                  <img
                                    src={getPokemonSprite(p)}
                                    alt={p.name}
                                    className="w-20 h-20 object-contain"
                                  />
                                  <span className="text-xs font-black text-white capitalize mt-1">
                                    {p.name}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="flex gap-2 flex-wrap">
                              <Button
                                onClick={handleCopyDrawnText}
                                size="sm"
                                className="flex-1 !bg-[#5865F2] text-white font-bold text-xs rounded-xl cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5 mr-1.5" />
                                {copiedText ? 'Copiado!' : 'Copiar Texto'}
                              </Button>
                              <Button
                                onClick={() => startWheelSpinForTrainer('', activeUnassignedType)}
                                disabled={isDrawingPokemon || availableWheelTypes.length === 0}
                                variant="secondary"
                                size="sm"
                                className="px-4 text-xs font-bold rounded-xl !bg-blue-600/20 hover:!bg-blue-600/40 !border-blue-500/40 !text-blue-200 cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                                Rolar Tipo
                              </Button>
                              <Button
                                onClick={() => onViewTypeInFullModal(activeUnassignedType, '')}
                                variant="secondary"
                                size="sm"
                                className="px-4 text-xs font-bold rounded-xl cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 mr-1.5" />
                                Cards Grandes
                              </Button>
                            </div>
                          </>
                        ) : (
                          <div className="flex flex-col sm:flex-row gap-2">
                            <Button
                              onClick={() => onDrawPokemonsForType(activeUnassignedType, '')}
                              size="sm"
                              className="flex-1 py-3 text-sm font-black rounded-xl !bg-yellow-400 !text-slate-950 cursor-pointer"
                            >
                              <Zap className="w-4 h-4 mr-1.5" />
                              Sortear {typeQuantity} Pokémon de {formatPokemonType(activeUnassignedType)}
                            </Button>
                            <Button
                              onClick={() => startWheelSpinForTrainer('', activeUnassignedType)}
                              disabled={isDrawingPokemon || availableWheelTypes.length === 0}
                              variant="secondary"
                              size="sm"
                              className="py-3 px-4 text-xs font-bold rounded-xl !bg-blue-600/20 hover:!bg-blue-600/40 !border-blue-500/40 !text-blue-200 cursor-pointer"
                            >
                              <RefreshCw className="w-4 h-4 mr-1.5" />
                              Rolar Tipo Novamente
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
