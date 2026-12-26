import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Dices, Filter, Settings2, Sparkles, RefreshCw, History as HistoryIcon, 
  Users, Plus, X, Share2, Check, Zap, Image as ImageIcon, Crown, AlertTriangle, BookOpen, Volume2, VolumeX, Scale, ChevronDown, ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { drawPokemon, getEvolutionFamilyIds, getPokemonGeneration } from '../utils/lottery';
import type { LotteryFilters } from '../utils/lottery';
import type { Pokemon, LotteryHistorySession } from '../types/pokemon';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { cn } from '../utils/cn';
import { formatLotteryForDiscord, formatTypesDraftForDiscord, copyToClipboard } from '../utils/discord';
import { generateLotteryCardImage, copyImageBlobToClipboard, downloadImageBlob } from '../utils/cardGenerator';

import { Gachapon } from '../components/lottery/Gachapon';
import { TypeWheel, type TypeWheelHandle } from '../components/lottery/TypeWheel';
import { ConfettiOverlay } from '../components/lottery/ConfettiOverlay';
import { CardReveal } from '../components/pokemon/CardReveal';
import { PokemonTypeBadge, formatPokemonType } from '../components/pokemon/PokemonTypeBadge';
import { ALL_POKEMON_TYPES, getTypeIconUrl, getTypeVisualMeta } from '../utils/typeMeta';
import {
  getAvailableWheelTypes,
  getNextPendingTypeTrainer,
  getTypeSpinTargetTrainer,
} from '../utils/typeDraft';
import { StartersDraftBoard } from '../components/lottery/StartersDraftBoard';
import { StartersRoulette } from '../components/lottery/StartersRoulette';
import { StarterShinyDraw } from '../components/lottery/StarterShinyDraw';
import { TrainerWheelModal } from '../components/lottery/TrainerWheelModal';
import { STARTER_POKEMON_DEFS, formatStartersDraftForDiscord, getStarterSpriteUrl } from '../utils/starters';
import type { StarterPokemonDef } from '../utils/starters';
import { pokeApi } from '../services/pokeapi';
import { playStarterSound, stopStarterSound, isStarterVoiceMuted, setStarterVoiceMuted } from '../utils/audio';
import raticateImg from '../assets/raticate.png';

const TYPES = ['all', 'normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];

export default function Lottery() {
  const navigate = useNavigate();

  // Mode selection: Unified 3 tabs (Custom, Type, Starters Draft)
  const [rawLotteryTab, setLotteryTab] = useLocalStorage<'custom' | 'quick' | 'type' | 'starters'>('cobblemon-lottery-tab', 'custom');
  const lotteryTab: 'custom' | 'type' | 'starters' = rawLotteryTab === 'quick' ? 'custom' : rawLotteryTab;

  // Tab 4: Starters Draft State (27 Starters with 0 repeats rule)
  const [claimedStarters, setClaimedStarters] = useLocalStorage<Record<number, string>>('cobblemon-claimed-starters', {});
  const [claimedShinyStarters, setClaimedShinyStarters] = useLocalStorage<Record<number, boolean>>('cobblemon-claimed-shiny-starters', {});

  const [copiedStartersDiscord, setCopiedStartersDiscord] = useState(false);
  const [showResetStartersConfirm, setShowResetStartersConfirm] = useState(false);

  // Starters Roulette Dramatic Overlay State
  const [isSpinningStarter, setIsSpinningStarter] = useState(false);
  const [activeSpinWinnerDef, setActiveSpinWinnerDef] = useState<StarterPokemonDef | null>(null);
  const [activeSpinTrainer, setActiveSpinTrainer] = useState<string>('');
  const [activeSpinFinished, setActiveSpinFinished] = useState(false);
  const [activeSpinPokemon, setActiveSpinPokemon] = useState<Pokemon | null>(null);
  const [activeSpinShinyStage, setActiveSpinShinyStage] = useState<'roulette' | 'shiny_draw' | 'showcase'>('roulette');
  const [activeSpinIsShiny, setActiveSpinIsShiny] = useState<boolean>(false);
  const [copiedStarterDiscordImage, setCopiedStarterDiscordImage] = useState(false);
  const [isGeneratingStarterCard, setIsGeneratingStarterCard] = useState(false);

  // Trainer Wheel Modal State (SpinTheWheel for Draft Order)
  const [isTrainerWheelOpen, setIsTrainerWheelOpen] = useState(false);
  const [draftOrder, setDraftOrder] = useLocalStorage<string[]>('cobblemon-draft-order', []);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true);

  // Pokémon custom voices mute preference
  const [voiceMuted, setVoiceMutedState] = useState<boolean>(() => isStarterVoiceMuted());

  const handleToggleVoiceMute = () => {
    const next = !voiceMuted;
    setVoiceMutedState(next);
    setStarterVoiceMuted(next);
  };

  // History & Session
  const [history, setHistory] = useLocalStorage<LotteryHistorySession[]>('cobblemon-history', []);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [currentSessionParticipants, setCurrentSessionParticipants] = useState<string[]>([]);
  const [currentSessionFilters, setCurrentSessionFilters] = useState<string[]>([]);
  const [copiedDiscord, setCopiedDiscord] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  const handleClearHistory = () => {
    if (window.confirm('Deseja limpar todo o histórico de sorteios desta sessão?')) {
      setHistory([]);
    }
  };

  // Participants State: simple clean list of trainer names
  const [rawParticipants, setRawParticipants] = useLocalStorage<any[]>('cobblemon-participants', []);
  const [newParticipant, setNewParticipant] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useLocalStorage<string>('cobblemon-selected-trainer', 'all');

  // Normalize in case older object structure existed in localStorage
  const participants: string[] = rawParticipants
    .map(p => (typeof p === 'string' ? p : String(p?.name || '')))
    .map(p => p.trim())
    .filter(Boolean);

  // Active target trainer: specific person or 'all' (distribute)
  const activeSelectedTrainer = (selectedTrainer !== 'all' && participants.includes(selectedTrainer))
    ? selectedTrainer
    : (participants.length === 1 ? participants[0] : 'all');

  // Starters Draft: trainers ordered by draftOrder from the wheel, followed by any remaining trainers
  const orderedDraftParticipants = useMemo(() => {
    const fromWheel = draftOrder.filter(name => participants.includes(name));
    const notInWheel = participants.filter(name => !draftOrder.includes(name));
    return [...fromWheel, ...notInWheel];
  }, [draftOrder, participants]);

  // Auto-add last remaining trainer when only 1 is left to be drafted
  useEffect(() => {
    if (participants.length > 1 && draftOrder.length > 0) {
      const remaining = participants.filter(p => !draftOrder.includes(p));
      if (remaining.length === 1) {
        setDraftOrder([...draftOrder, remaining[0]]);
      }
    }
  }, [participants, draftOrder, setDraftOrder]);

  // Tab 1: Custom Filters State
  const [quantity, setQuantity] = useLocalStorage('cobblemon-lottery-quantity', 1);
  const [filters, setFilters] = useLocalStorage<LotteryFilters>('cobblemon-lottery-filters', { 
    type1: 'all', 
    type2: 'all', 
    generation: 0,
    generations: [],
    splitGenerationsEqually: false,
    allowLegendary: true,
    allowMythical: true,
    rarity: 'all',
    evolution: 'all',
    uniqueTypes: true,
    uniqueEvolutions: true
  });

  // Tab 2: Type Roulette & Draft State
  const typeWheelRef = useRef<TypeWheelHandle>(null);
  const pendingTypeTrainerRef = useRef<string>('');
  const explicitSpinTrainerRef = useRef<string>('');
  const [drawnType, setDrawnType] = useState<string | null>(null);
  const [lastTypeAssignment, setLastTypeAssignment] = useState<{ type: string; trainer: string } | null>(null);
  const [isDrawingType, setIsDrawingType] = useState(false);
  const [showTypeConfetti, setShowTypeConfetti] = useState(false);
  const [claimedTypes, setClaimedTypes] = useLocalStorage<Record<string, string>>('cobblemon-claimed-types', {});
  const [rolledTypes, setRolledTypes] = useLocalStorage<Record<string, boolean>>('cobblemon-rolled-types', {});
  const [copiedTypesDiscord, setCopiedTypesDiscord] = useState(false);
  const [typeWheelSound, setTypeWheelSound] = useLocalStorage<boolean>('cobblemon-wheel-sound', true);
  const [typeQuantity, setTypeQuantity] = useLocalStorage<number>('cobblemon-type-lottery-quantity', 6);
  const [typeUniqueSecondaryTypes, setTypeUniqueSecondaryTypes] = useLocalStorage<boolean>('cobblemon-type-unique-secondary', true);
  const [typeUniqueEvolutions, setTypeUniqueEvolutions] = useLocalStorage<boolean>('cobblemon-type-unique-evolutions', true);
  const [typeAllowedGenerations, setTypeAllowedGenerations] = useLocalStorage<number[]>('cobblemon-type-generations', []);
  const [typeAllowLegendary, setTypeAllowLegendary] = useLocalStorage<boolean>('cobblemon-type-allow-legendary', true);
  const [typeAllowStarters, setTypeAllowStarters] = useLocalStorage<boolean>('cobblemon-type-allow-starters', true);
  const [typeEvolution, setTypeEvolution] = useLocalStorage<'all' | 'base' | 'evolved'>('cobblemon-type-evolution', 'all');

  // Draw & Results State
  const [results, setResults] = useLocalStorage<Pokemon[]>('cobblemon-lottery-results', []);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingQueue, setDrawingQueue] = useState<Pokemon[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastDrawConfig, setLastDrawConfig] = useLocalStorage<{ qty: number, filters: LotteryFilters, owner?: string } | null>('cobblemon-last-draw-config', null);
  const [rerollingIndex, setRerollingIndex] = useState<number | null>(null);

  // ==================== HANDLERS: PARTICIPANTS ====================
  const handleAddParticipant = () => {
    const trimmed = newParticipant.trim();
    if (!trimmed) return;
    if (participants.some(p => p.toLowerCase() === trimmed.toLowerCase())) return;
    setRawParticipants([...participants, trimmed]);
    setNewParticipant('');
    if (participants.length === 0) {
      setSelectedTrainer(trimmed);
    }
  };

  const handleRemoveParticipant = (index: number) => {
    const removedName = participants[index];
    const nextList = participants.filter((_, i) => i !== index);
    setRawParticipants(nextList);
    if (selectedTrainer === removedName) {
      setSelectedTrainer(nextList.length > 0 ? nextList[0] : 'all');
    }
  };

  const handleClearParticipants = () => {
    setRawParticipants([]);
    setSelectedTrainer('all');
  };

  // ==================== HANDLERS: FILTERS ====================
  const selectedGenerations = useMemo(() => {
    if (filters.generations && filters.generations.length > 0) {
      return filters.generations;
    }
    if (filters.generation && filters.generation > 0) {
      return [filters.generation];
    }
    return [];
  }, [filters.generations, filters.generation]);

  const handleToggleGeneration = (genId: number) => {
    setFilters(prev => {
      const current = prev.generations && prev.generations.length > 0 
        ? prev.generations 
        : (prev.generation && prev.generation > 0 ? [prev.generation] : []);
      
      let nextGens: number[];
      if (current.includes(genId)) {
        nextGens = current.filter(id => id !== genId);
      } else {
        nextGens = [...current, genId].sort((a, b) => a - b);
      }

      return {
        ...prev,
        generation: nextGens.length === 1 ? nextGens[0] : 0,
        generations: nextGens,
        splitGenerationsEqually: nextGens.length >= 2 ? prev.splitGenerationsEqually : false,
      };
    });
  };

  const handleSelectAllGenerations = () => {
    setFilters(prev => ({
      ...prev,
      generation: 0,
      generations: [],
      splitGenerationsEqually: false,
    }));
  };

  const handleToggleSplitGenerations = () => {
    setFilters(prev => ({
      ...prev,
      splitGenerationsEqually: !prev.splitGenerationsEqually,
    }));
  };

  const resetFilters = () => {
    setQuantity(1);
    setFilters({
      type1: 'all',
      type2: 'all',
      generation: 0,
      generations: [],
      splitGenerationsEqually: false,
      allowLegendary: true,
      allowMythical: true,
      rarity: 'all',
      evolution: 'all',
      uniqueTypes: true,
      uniqueEvolutions: true
    });
  };

  const updateFilter = (key: keyof LotteryFilters, value: any) => {
    setFilters(prev => {
      const next = { ...prev, [key]: value };
      if (key === 'rarity' && ['legendary', 'mythical'].includes(value)) {
        next.evolution = 'all';
      }
      if (key === 'type1' && value !== 'all' && next.type2 === value) {
        next.type2 = 'all';
      }
      if (key === 'type2' && value !== 'all' && value !== 'none' && next.type1 === value) {
        next.type1 = 'all';
      }
      return next;
    });
  };

  const isEvolutionDisabled = ['legendary', 'mythical'].includes(filters.rarity || 'all');
  const hasCustomTypeConfig =
    typeQuantity !== 6 ||
    !typeUniqueSecondaryTypes ||
    !typeUniqueEvolutions ||
    !typeAllowLegendary ||
    !typeAllowStarters ||
    typeAllowedGenerations.length > 0 ||
    typeEvolution !== 'all';

  const availableWheelTypes = useMemo(
    () => getAvailableWheelTypes(claimedTypes),
    [claimedTypes]
  );

  const typeSpinTargetTrainer = useMemo(
    () =>
      getTypeSpinTargetTrainer(
        participants,
        activeSelectedTrainer,
        orderedDraftParticipants,
        claimedTypes
      ),
    [participants, activeSelectedTrainer, orderedDraftParticipants, claimedTypes]
  );

  const activeTypeOwner = useMemo(() => {
    if (!drawnType) return '';
    if (drawnType in claimedTypes) return claimedTypes[drawnType];
    if (lastTypeAssignment?.type === drawnType) return lastTypeAssignment.trainer;
    return '';
  }, [drawnType, claimedTypes, lastTypeAssignment]);

  // ==================== HANDLERS: TYPE ROULETTE ====================
  const handleSpinTypeWheel = (targetTrainer?: string) => {
    if (isDrawingType || isDrawing || availableWheelTypes.length === 0) return;
    explicitSpinTrainerRef.current = targetTrainer || '';
    typeWheelRef.current?.spin();
  };

  const handleTypeWheelSpinStart = () => {
    pendingTypeTrainerRef.current = explicitSpinTrainerRef.current || typeSpinTargetTrainer;
    explicitSpinTrainerRef.current = '';
    setIsDrawingType(true);
    setErrorMsg(null);
  };

  const handleTypeWheelSpinComplete = (winnerType: string) => {
    setIsDrawingType(false);
    if (!winnerType) return;

    const assignedTrainer = pendingTypeTrainerRef.current;
    setDrawnType(winnerType);
    setLastTypeAssignment({ type: winnerType, trainer: assignedTrainer });

    const nextClaimed = { ...claimedTypes, [winnerType]: assignedTrainer };
    setClaimedTypes(nextClaimed);

    setShowTypeConfetti(true);
    setTimeout(() => setShowTypeConfetti(false), 2600);

    const nextPendingTrainer = getNextPendingTypeTrainer(orderedDraftParticipants, nextClaimed);
    if (nextPendingTrainer) {
      setSelectedTrainer(nextPendingTrainer);
    } else if (participants.length > 1) {
      setSelectedTrainer('all');
    }
  };

  const handleSelectDrawnType = (typeKey: string, owner?: string) => {
    if (isDrawingType || isDrawing) return;
    const resolvedOwner = owner ?? claimedTypes[typeKey] ?? '';
    setDrawnType(typeKey);
    setLastTypeAssignment({ type: typeKey, trainer: resolvedOwner });
  };

  const handleUnlinkClaimedType = (typeKey: string) => {
    if (isDrawingType) return;
    const nextClaimed = { ...claimedTypes };
    delete nextClaimed[typeKey];
    setClaimedTypes(nextClaimed);

    setRolledTypes((prev) => {
      if (!(typeKey in prev)) return prev;
      const next = { ...prev };
      delete next[typeKey];
      return next;
    });

    if (lastTypeAssignment?.type === typeKey) {
      setLastTypeAssignment(null);
    }
    if (drawnType === typeKey) {
      const remainingDrawn = Object.keys(nextClaimed);
      const fallbackType = remainingDrawn.length > 0 ? remainingDrawn[remainingDrawn.length - 1] : null;
      setDrawnType(fallbackType);
      if (fallbackType) {
        setLastTypeAssignment({ type: fallbackType, trainer: nextClaimed[fallbackType] || '' });
      }
    }
  };

  const handleResetTypesDraft = () => {
    if (isDrawingType) return;
    setClaimedTypes({});
    setRolledTypes({});
    setDrawnType(null);
    setLastTypeAssignment(null);
    if (orderedDraftParticipants.length > 0) {
      setSelectedTrainer(orderedDraftParticipants[0]);
    }
  };

  const handleCopyTypesDiscord = async () => {
    const text = formatTypesDraftForDiscord(claimedTypes);
    const success = await copyToClipboard(text);
    if (success) {
      setCopiedTypesDiscord(true);
      setTimeout(() => setCopiedTypesDiscord(false), 2500);
    }
  };

  const handleToggleTypeGeneration = (genId: number) => {
    setTypeAllowedGenerations((prev) =>
      prev.includes(genId) ? prev.filter((id) => id !== genId) : [...prev, genId].sort((a, b) => a - b)
    );
  };

  const handleResetTypeConfig = () => {
    setTypeQuantity(6);
    setTypeUniqueSecondaryTypes(true);
    setTypeUniqueEvolutions(true);
    setTypeAllowLegendary(true);
    setTypeAllowStarters(true);
    setTypeAllowedGenerations([]);
    setTypeEvolution('all');
  };

  // ==================== CORE DRAW FUNCTION ====================
  const handleDraw = async (overrideQty?: number, overrideFilters?: LotteryFilters, overrideOwner?: string) => {
    setIsDrawing(true);
    setResults([]);
    setErrorMsg(null);

    const activeQty = overrideQty || quantity;
    const activeFilters = overrideFilters || filters;

    // Determine trainer ownership (explicit override, specific selected trainer, or round-robin among all)
    let finalOwners: string[] = [];
    if (overrideOwner) {
      finalOwners = Array(activeQty).fill(overrideOwner);
    } else if (participants.length > 0) {
      if (activeSelectedTrainer !== 'all') {
        finalOwners = Array(activeQty).fill(activeSelectedTrainer);
      } else {
        for (let i = 0; i < activeQty; i++) {
          finalOwners.push(participants[i % participants.length]);
        }
      }
    }

    setCurrentSessionParticipants(finalOwners);
    setLastDrawConfig({ qty: activeQty, filters: activeFilters, owner: overrideOwner });
    
    try {
      const drawnPokemon: Pokemon[] = [];
      const drawnIds: number[] = [];
      const drawnTypes: string[] = [];
      const drawnEvolutionChainUrls: string[] = [];
      const isUniqueEvolutions = activeFilters.uniqueEvolutions !== false;
      
      const allowLegendary = activeFilters.allowLegendary ?? true;
      const allowMythical = activeFilters.allowMythical ?? true;

      const selectedGens = (activeFilters.generations && activeFilters.generations.length > 0)
        ? activeFilters.generations
        : (activeFilters.generation && activeFilters.generation > 0 ? [activeFilters.generation] : []);

      let targetGensPerSlot: (number | null)[] = [];
      if (activeFilters.splitGenerationsEqually && selectedGens.length > 1) {
        const countPerGen = Math.floor(activeQty / selectedGens.length);
        const remainder = activeQty % selectedGens.length;
        const shuffledGens = [...selectedGens].sort(() => Math.random() - 0.5);
        const allocations: number[] = [];

        selectedGens.forEach(g => {
          let count = countPerGen;
          if (shuffledGens.slice(0, remainder).includes(g)) {
            count++;
          }
          for (let c = 0; c < count; c++) {
            allocations.push(g);
          }
        });

        targetGensPerSlot = allocations.sort(() => Math.random() - 0.5);
      }

      if (!activeFilters.uniqueTypes && !isUniqueEvolutions && activeQty > 1) {
        // Fast parallel draw when unique-type/evolution chaining isn't required
        const parallelResults = await Promise.all(
          Array.from({ length: activeQty }, async (_, i) => {
            const slotGen = targetGensPerSlot[i] || null;
            const currentSlotFilters: LotteryFilters = slotGen
              ? { ...activeFilters, generation: slotGen, generations: [slotGen] }
              : activeFilters;
            try {
              return await drawPokemon(currentSlotFilters, allowLegendary, allowMythical, drawnIds, [], []);
            } catch (slotErr) {
              if (slotGen) {
                return await drawPokemon(activeFilters, allowLegendary, allowMythical, drawnIds, [], []);
              }
              throw slotErr;
            }
          })
        );
        for (const p of parallelResults) {
          if (!drawnIds.includes(p.id)) {
            drawnPokemon.push(p);
            drawnIds.push(p.id);
          } else {
            try {
              const fallback = await drawPokemon(activeFilters, allowLegendary, allowMythical, drawnIds, [], []);
              drawnPokemon.push(fallback);
              drawnIds.push(fallback.id);
            } catch {
              drawnPokemon.push(p);
            }
          }
        }
      } else {
        for (let i = 0; i < activeQty; i++) {
          try {
            const excludeTypes = activeFilters.uniqueTypes ? drawnTypes : [];
            const slotGen = targetGensPerSlot[i] || null;
            const currentSlotFilters: LotteryFilters = slotGen
              ? { ...activeFilters, generation: slotGen, generations: [slotGen] }
              : activeFilters;

            let p: Pokemon;
            try {
              p = await drawPokemon(
                currentSlotFilters, 
                allowLegendary, 
                allowMythical, 
                drawnIds, 
                excludeTypes,
                drawnEvolutionChainUrls
              );
            } catch (slotErr) {
              if (slotGen) {
                p = await drawPokemon(
                  activeFilters, 
                  allowLegendary, 
                  allowMythical, 
                  drawnIds, 
                  excludeTypes,
                  drawnEvolutionChainUrls
                );
              } else {
                throw slotErr;
              }
            }
            drawnPokemon.push(p);
            drawnIds.push(p.id);

            if (isUniqueEvolutions) {
              try {
                const [familyIds, species] = await Promise.all([
                  getEvolutionFamilyIds(p.id),
                  pokeApi.getPokemonSpecies(p.id)
                ]);
                familyIds.forEach(id => {
                  if (!drawnIds.includes(id)) {
                    drawnIds.push(id);
                  }
                });
                if (species.evolution_chain?.url && !drawnEvolutionChainUrls.includes(species.evolution_chain.url)) {
                  drawnEvolutionChainUrls.push(species.evolution_chain.url);
                }
              } catch (err) {
                console.warn("Não foi possível registrar cadeia evolutiva para exclusão:", err);
              }
            }

            p.types.forEach(t => {
              if (!drawnTypes.includes(t.type.name)) {
                drawnTypes.push(t.type.name);
              }
            });
          } catch (e) {
            console.warn("Não foi possível sortear mais Pokémon para os filtros atuais.");
            break;
          }
        }
      }

      if (drawnPokemon.length === 0) {
        throw new Error("A máquina procurou por todo lado, mas nenhum Pokémon existe com essa combinação de filtros ou regras de tipos!");
      }
      
      setDrawingQueue(drawnPokemon);
      await new Promise(resolve => setTimeout(resolve, 300));
      
      setResults(drawnPokemon);
      
      let gensLabel = '';
      if (selectedGens.length > 0) {
        gensLabel = `Gen${selectedGens.length > 1 ? 's' : ''}: ${[...selectedGens].sort((a,b)=>a-b).join(', ')}${activeFilters.splitGenerationsEqually && selectedGens.length > 1 ? ' (Divididos igualmente)' : ''}`;
      }

      const sessionFilters = [
        activeFilters.type1 && activeFilters.type1 !== 'all'
          ? (activeFilters.type2 && activeFilters.type2 !== 'all'
              ? `Tipo 1: ${formatPokemonType(activeFilters.type1)}`
              : `Contém tipo: ${formatPokemonType(activeFilters.type1)} (1º ou 2º)`)
          : '',
        activeFilters.type2 && activeFilters.type2 !== 'all' ? (activeFilters.type2 === 'none' ? 'Tipo 2: Nenhum' : `Tipo 2: ${formatPokemonType(activeFilters.type2)}`) : '',
        gensLabel,
        activeFilters.rarity && activeFilters.rarity !== 'all' ? `Raridade: ${activeFilters.rarity}` : '',
        activeFilters.allowLegendary === false ? 'Sem lendários' : '',
        activeFilters.allowStarters === false ? 'Sem iniciais' : '',
        activeFilters.evolution && activeFilters.evolution !== 'all' ? `Evolução: ${activeFilters.evolution}` : '',
        activeFilters.uniqueTypes ? 'Sem tipos repetidos' : '',
        isUniqueEvolutions ? 'Sem evoluções repetidas' : ''
      ].filter(Boolean);

      setCurrentSessionFilters(sessionFilters);

      const newHistorySession: LotteryHistorySession = {
        id: crypto.randomUUID(),
        pokemons: drawnPokemon,
        date: new Date().toISOString(),
        quantityRequested: activeQty,
        filters: sessionFilters,
        participants: finalOwners.length > 0 ? finalOwners : undefined
      };
      
      setHistory([newHistorySession, ...history]);
      
    } catch (error: any) {
      console.error(error);
      setErrorMsg(error.message || 'Erro ao realizar o sorteio. Combinação de filtros muito restrita ou impossível!');
    } finally {
      setIsDrawing(false);
      setDrawingQueue([]);
    }
  };

  // Draw Pokemons of Drawn Type (or any previously drawn type)
  const handleDrawFromRouletteType = (overrideType?: string, overrideOwner?: string) => {
    const targetType = overrideType || drawnType;
    if (!targetType) return;

    const resolvedOwner =
      overrideOwner !== undefined
        ? overrideOwner
        : (targetType in claimedTypes ? claimedTypes[targetType] : activeTypeOwner);

    if (overrideType && overrideType !== drawnType) {
      setDrawnType(overrideType);
      setLastTypeAssignment({ type: overrideType, trainer: resolvedOwner });
    }

    const typeFilters: LotteryFilters = {
      type1: targetType,
      type2: 'all',
      generation: typeAllowedGenerations.length === 1 ? typeAllowedGenerations[0] : 0,
      generations: typeAllowedGenerations,
      rarity: 'all',
      evolution: typeEvolution,
      allowLegendary: typeAllowLegendary,
      allowMythical: typeAllowLegendary,
      allowStarters: typeAllowStarters,
      uniqueTypes: typeUniqueSecondaryTypes,
      uniqueEvolutions: typeUniqueEvolutions
    };

    setRolledTypes((prev) => ({ ...prev, [targetType]: true }));
    handleDraw(typeQuantity, typeFilters, resolvedOwner || undefined);
  };

  // ==================== HANDLERS: STARTERS DRAFT (27 STARTERS) ====================
  const handleDrawStarter = (targetTrainerName?: string) => {
    if (isDrawing || isSpinningStarter) return;
    setErrorMsg(null);

    // Available starters (not yet claimed by anyone!)
    const available = STARTER_POKEMON_DEFS.filter(s => !claimedStarters[s.id]);
    if (available.length === 0) {
      setErrorMsg("Todos os 27 Pokémon iniciais já foram sorteados! Reinicie o pool para começar uma nova rodada.");
      return;
    }

    // Determine target trainer (prioritizes draft order from the trainer wheel if defined)
    const recipient = targetTrainerName || 
      (activeSelectedTrainer !== 'all' 
        ? activeSelectedTrainer 
        : (draftOrder.length > 0 
            ? (draftOrder.find(p => !Object.values(claimedStarters).includes(p)) || participants.find(p => !Object.values(claimedStarters).includes(p)) || participants[0] || 'Treinador')
            : (participants.length > 0 ? (participants.find(p => !Object.values(claimedStarters).includes(p)) || participants[0]) : 'Treinador')));

    // Check if recipient already has a starter
    const existingStarterId = Object.entries(claimedStarters).find(([_, trainer]) => trainer === recipient)?.[0];
    if (existingStarterId) {
      const starterDef = STARTER_POKEMON_DEFS.find(s => s.id === Number(existingStarterId));
      setErrorMsg(`${recipient} já recebeu o inicial ${starterDef?.name || 'dele'} neste draft! Para sortear novamente, reinicie o pool ou selecione outro participante.`);
      return;
    }

    // Pick random winner from available starters
    const winnerDef = available[Math.floor(Math.random() * available.length)];

    // Launch the dramatic Roulette modal!
    setActiveSpinFinished(false);
    setActiveSpinPokemon(null);
    setActiveSpinWinnerDef(winnerDef);
    setActiveSpinTrainer(recipient);
    setActiveSpinShinyStage('roulette');
    setActiveSpinIsShiny(false);
    setIsSpinningStarter(true);
  };

  const handleStartersRouletteComplete = () => {
    if (!activeSpinWinnerDef) return;
    // Brief pause so player sees the chosen Pokémon on the roulette, then transition to 8-card shiny draw!
    setTimeout(() => {
      setActiveSpinShinyStage('shiny_draw');
    }, 750);
  };

  const handleShinyDrawComplete = async (isShiny: boolean) => {
    if (!activeSpinWinnerDef) return;
    setActiveSpinIsShiny(isShiny);
    setActiveSpinShinyStage('showcase');
    setActiveSpinFinished(true);

    // Play custom recorded friend audio for the winning starter
    playStarterSound(activeSpinWinnerDef.id);

    try {
      // Fetch full Pokemon object from PokeAPI
      const p = await pokeApi.getPokemon(activeSpinWinnerDef.id);
      p.isShiny = isShiny;
      if (isShiny) {
        const shinySprite = p.sprites.other?.['official-artwork']?.front_shiny || p.sprites.front_shiny || p.sprites.front_default;
        p.sprites.front_default = shinySprite;
      }
      setActiveSpinPokemon(p);

      // Claim starter for recipient in state and localStorage
      const nextClaimed = { ...claimedStarters, [activeSpinWinnerDef.id]: activeSpinTrainer };
      setClaimedStarters(nextClaimed);
      const nextPendingTrainer = orderedDraftParticipants.find(
        p => !Object.values(nextClaimed).includes(p)
      );
      if (nextPendingTrainer) {
        setSelectedTrainer(nextPendingTrainer);
      }
      if (isShiny) {
        setClaimedShinyStarters(prev => ({ ...prev, [activeSpinWinnerDef.id]: true }));
      }

      // Add to history right away
      const shinyTag = isShiny ? ' ✨ [SHINY!]' : '';
      const newHistorySession: LotteryHistorySession = {
        id: crypto.randomUUID(),
        pokemons: [p],
        date: new Date().toISOString(),
        quantityRequested: 1,
        filters: [`🌟 Draft Iniciais: ${activeSpinWinnerDef.name}${shinyTag} (${activeSpinWinnerDef.generationName})`],
        participants: [activeSpinTrainer]
      };
      setHistory([newHistorySession, ...history]);

    } catch (err: any) {
      console.error(err);
      setErrorMsg("Erro ao buscar dados do Pokémon inicial sorteado. Tente novamente!");
    }
  };

  const handleOpenWinnerDetails = () => {
    stopStarterSound();
    const starterId = activeSpinWinnerDef?.id || activeSpinPokemon?.id;
    const isShiny = activeSpinIsShiny;
    setIsSpinningStarter(false);
    setActiveSpinFinished(false);
    setActiveSpinWinnerDef(null);
    setActiveSpinPokemon(null);
    setActiveSpinShinyStage('roulette');
    setActiveSpinIsShiny(false);
    if (starterId) {
      navigate(`/pokemon/${starterId}${isShiny ? '?shiny=true' : ''}`);
    }
  };

  const handleCopyStarterDiscordCard = async () => {
    if (isGeneratingStarterCard || !activeSpinWinnerDef) return;
    setIsGeneratingStarterCard(true);
    try {
      let p = activeSpinPokemon;
      if (!p) {
        p = await pokeApi.getPokemon(activeSpinWinnerDef.id);
        p.isShiny = activeSpinIsShiny;
        if (activeSpinIsShiny) {
          const shinySprite = p.sprites.other?.['official-artwork']?.front_shiny || p.sprites.front_shiny || p.sprites.front_default;
          p.sprites.front_default = shinySprite;
        }
      }
      const blob = await generateLotteryCardImage([p], [activeSpinTrainer]);
      const copied = await copyImageBlobToClipboard(blob);
      if (copied) {
        setCopiedStarterDiscordImage(true);
        setTimeout(() => setCopiedStarterDiscordImage(false), 2500);
      } else {
        downloadImageBlob(blob, `card-${activeSpinWinnerDef.name.toLowerCase()}-${Date.now()}.png`);
        setCopiedStarterDiscordImage(true);
        setTimeout(() => setCopiedStarterDiscordImage(false), 2500);
      }
    } catch (err) {
      console.error('Erro ao gerar card do Discord:', err);
    } finally {
      setIsGeneratingStarterCard(false);
    }
  };

  const handleNextStarterSpin = () => {
    stopStarterSound();
    // Find the next participant who does not have a starter yet (prioritizes draft order if defined)
    const trainerPool = draftOrder.length > 0 ? draftOrder : participants;
    const pendingTrainers = trainerPool.filter(p => !Object.values(claimedStarters).includes(p));
    const nextTrainer = pendingTrainers.length > 0 ? pendingTrainers[0] : null;

    if (nextTrainer) {
      setSelectedTrainer(nextTrainer);
    }

    setIsSpinningStarter(false);
    setActiveSpinFinished(false);
    setActiveSpinWinnerDef(null);
    setActiveSpinPokemon(null);
    setActiveSpinShinyStage('roulette');
    setActiveSpinIsShiny(false);

    setTimeout(() => {
      handleDrawStarter(nextTrainer || undefined);
    }, 250);
  };

  const handleCloseRoulette = () => {
    stopStarterSound();
    setIsSpinningStarter(false);
    setActiveSpinFinished(false);
    setActiveSpinWinnerDef(null);
    setActiveSpinPokemon(null);
    setActiveSpinShinyStage('roulette');
    setActiveSpinIsShiny(false);
  };

  const handleDrawAllRemainingStarters = async () => {
    if (isDrawing) return;
    setErrorMsg(null);

    // List of participants who don't have a starter yet
    const pendingParticipants = participants.filter(p => !Object.values(claimedStarters).includes(p));
    if (pendingParticipants.length === 0) {
      setErrorMsg("Todos os participantes cadastrados já possuem um inicial sorteado!");
      return;
    }

    const available = STARTER_POKEMON_DEFS.filter(s => !claimedStarters[s.id]);
    if (available.length < pendingParticipants.length) {
      setErrorMsg(`Não há iniciais suficientes disponíveis (${available.length} restantes) para ${pendingParticipants.length} participantes!`);
      return;
    }

    setIsDrawing(true);
    setResults([]);

    try {
      // Shuffle available starters
      const shuffled = [...available].sort(() => Math.random() - 0.5);
      const chosenDefs = shuffled.slice(0, pendingParticipants.length);

      const drawnPokemons: Pokemon[] = [];
      const updatedClaimed = { ...claimedStarters };
      const owners: string[] = [];

      const fetched = await Promise.all(
        pendingParticipants.map((participant, i) => {
          const starter = chosenDefs[i];
          updatedClaimed[starter.id] = participant;
          owners.push(participant);
          return pokeApi.getPokemon(starter.id);
        })
      );
      drawnPokemons.push(...fetched);

      setDrawingQueue(drawnPokemons);
      await new Promise(r => setTimeout(r, 1000));

      setClaimedStarters(updatedClaimed);
      setResults(drawnPokemons);
      setCurrentSessionParticipants(owners);
      setCurrentSessionFilters([`🌟 Draft dos 27 Iniciais (${drawnPokemons.length} Treinadores)`]);

      const newHistorySession: LotteryHistorySession = {
        id: crypto.randomUUID(),
        pokemons: drawnPokemons,
        date: new Date().toISOString(),
        quantityRequested: drawnPokemons.length,
        filters: [`🌟 Draft Sequencial (${drawnPokemons.length} Treinadores)`],
        participants: owners
      };
      setHistory([newHistorySession, ...history]);

    } catch (err: any) {
      console.error(err);
      setErrorMsg("Erro ao realizar o sorteio dos iniciais.");
    } finally {
      setIsDrawing(false);
      setDrawingQueue([]);
    }
  };

  const handleResetStarters = () => {
    setShowResetStartersConfirm(true);
  };

  const confirmResetStarters = () => {
    setClaimedStarters({});
    setClaimedShinyStarters({});
    setShowResetStartersConfirm(false);
  };

  const handleCopyStartersDiscord = async () => {
    const text = formatStartersDraftForDiscord(claimedStarters, claimedShinyStarters);
    const success = await copyToClipboard(text);
    if (success) {
      setCopiedStartersDiscord(true);
      setTimeout(() => setCopiedStartersDiscord(false), 2500);
    }
  };

  // Master Spin Trigger: Executes according to active tab
  const handleMasterSpin = () => {
    if (lotteryTab === 'starters') {
      handleDrawStarter();
    } else if (lotteryTab === 'custom') {
      handleDraw();
    } else if (lotteryTab === 'type') {
      if (drawnType && !isDrawingType) {
        handleDrawFromRouletteType();
      } else {
        handleSpinTypeWheel();
      }
    }
  };

  // ==================== HANDLER: SINGLE POKEMON RE-ROLL ====================
  const handleSingleReroll = async (index: number) => {
    if (rerollingIndex !== null || isDrawing || isSpinningStarter) return;
    const targetPokemon = results[index];
    if (!targetPokemon) return;

    setRerollingIndex(index);
    setErrorMsg(null);

    try {
      if (lotteryTab === 'starters') {
        const otherClaimedIds = Object.keys(claimedStarters)
          .map(Number)
          .filter(id => id !== targetPokemon.id);
        const availableDefs = STARTER_POKEMON_DEFS.filter(
          s => !otherClaimedIds.includes(s.id) && s.id !== targetPokemon.id
        );

        if (availableDefs.length === 0) {
          throw new Error("Não há outros Pokémon iniciais disponíveis para sortear!");
        }

        const newDef = availableDefs[Math.floor(Math.random() * availableDefs.length)];
        const newPokemon = await pokeApi.getPokemon(newDef.id);

        const currentOwner = currentSessionParticipants[index] || claimedStarters[targetPokemon.id] || 'Treinador';

        setClaimedStarters(prev => {
          const next = { ...prev };
          delete next[targetPokemon.id];
          next[newDef.id] = currentOwner;
          return next;
        });

        playStarterSound(newDef.id);

        const nextResults = [...results];
        nextResults[index] = newPokemon;
        setResults(nextResults);

        setHistory(prev => {
          if (prev.length === 0) return prev;
          const [first, ...rest] = prev;
          const updatedPokemons = [...first.pokemons];
          if (updatedPokemons[index]?.id === targetPokemon.id) {
            updatedPokemons[index] = newPokemon;
            return [{ ...first, pokemons: updatedPokemons }, ...rest];
          }
          return prev;
        });
      } else {
        const activeFilters = lastDrawConfig?.filters || filters;
        const allowLegendary = activeFilters.allowLegendary ?? true;
        const allowMythical = activeFilters.allowMythical ?? true;
        const isUniqueEvolutions = activeFilters.uniqueEvolutions !== false;

        const otherPokemons = results.filter((_, i) => i !== index);
        const excludeIds: number[] = [targetPokemon.id, ...otherPokemons.map(p => p.id)];
        const excludeTypes: string[] = [];
        const excludeEvolutionChainUrls: string[] = [];

        if (activeFilters.uniqueTypes) {
          otherPokemons.forEach(p => {
            p.types.forEach(t => {
              if (!excludeTypes.includes(t.type.name)) {
                excludeTypes.push(t.type.name);
              }
            });
          });
        }

        if (isUniqueEvolutions) {
          for (const p of otherPokemons) {
            try {
              const familyIds = await getEvolutionFamilyIds(p.id);
              familyIds.forEach(id => {
                if (!excludeIds.includes(id)) {
                  excludeIds.push(id);
                }
              });
              const species = await pokeApi.getPokemonSpecies(p.id);
              if (species.evolution_chain?.url && !excludeEvolutionChainUrls.includes(species.evolution_chain.url)) {
                excludeEvolutionChainUrls.push(species.evolution_chain.url);
              }
            } catch (err) {
              console.warn("Erro ao buscar família evolutiva para exclusão:", err);
            }
          }
        }

        // Respeitar estritamente as regras de geração daquele sorteio específico
        const targetGen = getPokemonGeneration(targetPokemon.id);
        let rerollGens: number[] | undefined;

        if (activeFilters.splitGenerationsEqually && activeFilters.generations && activeFilters.generations.length > 1) {
          // Se o sorteio foi dividido igualmente entre gerações, o substituto DEVE vir estritamente da mesma geração do Pokémon sorteado!
          rerollGens = [targetGen];
        } else if (activeFilters.generations && activeFilters.generations.length > 0) {
          // Se o sorteio foi de gerações específicas (ex: apenas Gen 1, ou Gen 3 e Gen 7)
          rerollGens = activeFilters.generations;
        } else if (activeFilters.generation && activeFilters.generation > 0) {
          rerollGens = [activeFilters.generation];
        }

        const rerollFilters: LotteryFilters = {
          ...activeFilters,
          generation: rerollGens && rerollGens.length === 1 ? rerollGens[0] : 0,
          generations: rerollGens,
        };

        const newPokemon = await drawPokemon(
          rerollFilters,
          allowLegendary,
          allowMythical,
          excludeIds,
          excludeTypes,
          excludeEvolutionChainUrls
        );

        const nextResults = [...results];
        nextResults[index] = newPokemon;
        setResults(nextResults);

        setHistory(prev => {
          if (prev.length === 0) return prev;
          const [first, ...rest] = prev;
          const updatedPokemons = [...first.pokemons];
          if (updatedPokemons[index]?.id === targetPokemon.id) {
            updatedPokemons[index] = newPokemon;
            return [{ ...first, pokemons: updatedPokemons }, ...rest];
          }
          return prev;
        });
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Erro ao resortear Pokémon. Tente novamente.");
    } finally {
      setRerollingIndex(null);
    }
  };

  // Discord Text Share Handler
  const handleCopyDiscord = async () => {
    const text = formatLotteryForDiscord(results, currentSessionParticipants, currentSessionFilters);
    const success = await copyToClipboard(text);
    if (success) {
      setCopiedDiscord(true);
      setTimeout(() => setCopiedDiscord(false), 2500);
    }
  };

  // Discord Image Card Share Handler
  const handleCopyImageDiscord = async () => {
    if (isGeneratingImage) return;
    setIsGeneratingImage(true);
    try {
      const blob = await generateLotteryCardImage(results, currentSessionParticipants);
      const copied = await copyImageBlobToClipboard(blob);
      if (copied) {
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 3000);
      } else {
        downloadImageBlob(blob, `sorteio-pokegamba-${Date.now()}.png`);
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 3000);
      }
    } catch (err) {
      console.error('Erro ao gerar card de imagem:', err);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const viewHistoryResults = (session: LotteryHistorySession) => {
    setResults(session.pokemons);
    setCurrentSessionParticipants(session.participants || []);
    setCurrentSessionFilters(session.filters || []);
  };

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col gap-3 lg:h-[calc(100dvh-4rem)] lg:overflow-hidden animate-in fade-in duration-300 relative">
      <ConfettiOverlay active={showTypeConfetti} />
      
      {/* Error Modal */}
      <AnimatePresence>
        {errorMsg && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 18 }}
              className="bg-cobble-800 border-4 border-red-600 rounded-2xl p-6 md:p-8 max-w-md w-full shadow-2xl shadow-red-950/60 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-500 via-yellow-500 to-red-500"></div>
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 bg-red-600/20 rounded-full flex items-center justify-center mb-3">
                  <span className="text-3xl">⚠️</span>
                </div>
                <h3 className="text-xl md:text-2xl font-black text-red-400 mb-2 drop-shadow-md">
                  Ops! Algo deu errado
                </h3>
                <p className="text-cobble-200 text-sm md:text-base mb-6 font-medium">
                  {errorMsg}
                </p>
                <Button 
                  onClick={() => setErrorMsg(null)} 
                  variant="danger"
                  className="w-full text-base py-3 shadow-lg transition-all rounded-xl font-bold"
                >
                  Tentar Outra Combinação
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Unified Top Bar: Mode Tabs + Session Actions */}
      <div className="shrink-0 bg-cobble-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2 relative z-10">
        <div className="flex flex-wrap gap-1.5 flex-1">
          {[
            { id: 'custom' as const, label: 'Sorteio Normal', icon: Settings2, activeClass: 'bg-blue-500/20 border-blue-400/60 text-blue-200' },
            { id: 'type' as const, label: 'Por Tipo', icon: Sparkles, activeClass: 'bg-yellow-500/20 border-yellow-400/60 text-yellow-200' },
            { id: 'starters' as const, label: 'Draft de Iniciais', icon: Crown, activeClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200' }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = lotteryTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setLotteryTab(tab.id)}
                className={cn(
                  'flex-1 min-w-[125px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all border cursor-pointer',
                  isActive
                    ? cn(tab.activeClass, 'shadow-sm')
                    : 'border-transparent text-cobble-300 hover:text-white hover:bg-cobble-800/70'
                )}
              >
                <Icon className={cn('w-4 h-4 shrink-0', tab.id === 'starters' && isActive ? 'text-yellow-400' : '')} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0 justify-end">
          <button
            type="button"
            onClick={() => setIsTrainerWheelOpen(true)}
            className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-yellow-300 border border-yellow-500/40 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer"
            title="Abrir a roleta circular para sortear a ordem dos treinadores"
          >
            <span>🎡</span>
            <span>Roleta de Ordem</span>
            {draftOrder.length > 0 && (
              <span className="bg-yellow-400 text-slate-950 px-1.5 py-0.5 rounded-full font-black text-[10px] leading-none">
                {draftOrder.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsHistoryDrawerOpen(true)}
            className="px-3 py-2 rounded-xl bg-cobble-950/80 hover:bg-cobble-800 text-cobble-200 hover:text-white border border-cobble-700 hover:border-yellow-500/60 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer group"
            title="Abrir histórico da sessão"
          >
            <HistoryIcon className="w-4 h-4 text-yellow-400 group-hover:-rotate-12 transition-transform" />
            <span>Histórico</span>
            {history.length > 0 && (
              <span className="bg-yellow-400 text-yellow-950 px-1.5 py-0.5 rounded-full font-black text-[10px] leading-none">
                {history.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Workspace: Stage (Left) + Controls (Right) */}
      <div className="lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5 relative z-10 items-stretch">

        {/* STAGE COLUMN: Gachapon Machine, Type Wheel OR Starters Draft Board */}
        <div className="lg:col-span-7 lg:h-full min-h-[440px] lg:min-h-0 flex flex-col items-center justify-between bg-gradient-to-b from-cobble-900/90 to-cobble-950/90 backdrop-blur-md rounded-3xl border border-white/10 p-4 sm:p-5 shadow-[0_20px_50px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] relative overflow-hidden">
          {lotteryTab === 'type' && drawnType && (
            <div
              className="absolute inset-0 pointer-events-none opacity-20 transition-all duration-500"
              style={{
                background: `radial-gradient(circle at 50% 45%, ${getTypeVisualMeta(drawnType).color}, transparent 68%)`,
              }}
            />
          )}
          {/* Stage Top Status Pills */}
          <div className="w-full shrink-0 flex flex-wrap items-center justify-between gap-2 mb-2 relative z-10">
            <div className="flex flex-wrap items-center gap-2">
              <div className="px-3 py-1 bg-cobble-950/80 border border-cobble-700 rounded-full flex items-center gap-2 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-yellow-400 font-black uppercase">
                  {lotteryTab === 'custom' ? 'Sorteio Normal' : lotteryTab === 'type' ? 'Por Tipo' : 'Draft 27 Iniciais'}
                </span>
              </div>

              {lotteryTab === 'starters' ? (
                <span className="text-xs bg-emerald-500/15 text-emerald-300 px-3 py-1 rounded-full border border-emerald-500/35 font-bold">
                  {27 - Object.keys(claimedStarters).length}/27 Restantes
                </span>
              ) : lotteryTab === 'type' ? (
                <>
                  <span className="text-xs bg-emerald-500/15 text-emerald-300 px-3 py-1 rounded-full border border-emerald-500/35 font-bold">
                    {availableWheelTypes.length}/{ALL_POKEMON_TYPES.length} na Roleta
                  </span>
                  <span className="text-xs bg-cobble-950/80 text-cobble-200 px-3 py-1 rounded-full border border-cobble-700 font-bold">
                    {typeQuantity} Pokémon
                  </span>
                  {typeUniqueSecondaryTypes && (
                    <span className="text-xs bg-emerald-500/15 text-emerald-300 px-3 py-1 rounded-full border border-emerald-500/35 font-bold">
                      Tipos Secundários Únicos
                    </span>
                  )}
                  {!typeAllowLegendary && (
                    <span className="text-xs bg-red-500/15 text-red-300 px-3 py-1 rounded-full border border-red-500/35 font-bold">
                      Sem Lendários
                    </span>
                  )}
                  {!typeAllowStarters && (
                    <span className="text-xs bg-red-500/15 text-red-300 px-3 py-1 rounded-full border border-red-500/35 font-bold">
                      Sem Iniciais
                    </span>
                  )}
                  {drawnType && <PokemonTypeBadge type={drawnType} />}
                </>
              ) : (filters.uniqueTypes !== false) && (
                <span className="text-xs bg-yellow-500/10 text-yellow-300 px-3 py-1 rounded-full border border-yellow-500/30 font-bold">
                  Sem Repetir
                </span>
              )}
            </div>

            {participants.length > 0 && (
              <div className="px-3 py-1 bg-cobble-950/80 border border-cobble-700 rounded-full flex items-center gap-1.5 text-xs font-bold">
                <span className="text-cobble-400">Para:</span>
                <span className="text-yellow-300 font-black">
                  {lotteryTab === 'type'
                    ? (typeSpinTargetTrainer ? `👑 ${typeSpinTargetTrainer}` : `👥 Todos (${participants.length})`)
                    : (activeSelectedTrainer !== 'all' ? `👑 ${activeSelectedTrainer}` : `👥 Todos (${participants.length})`)}
                </span>
              </div>
            )}
          </div>

          {/* Centerpiece */}
          <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-center relative z-10">
            {lotteryTab === 'starters' ? (
              <StartersDraftBoard
                claimedStarters={claimedStarters}
                claimedShinyStarters={claimedShinyStarters}
                highlightedId={activeSpinWinnerDef?.id || null}
                onSelectStarter={(starter) => playStarterSound(starter.id)}
                className="w-full"
              />
            ) : lotteryTab === 'type' ? (
              isDrawing && drawnType ? (
                <div className="flex flex-col items-center justify-center text-center py-8 px-4 w-full max-w-md">
                  <div className="relative w-36 h-36 flex items-center justify-center mb-4">
                    <div
                      className="absolute inset-0 rounded-full blur-2xl opacity-50 animate-pulse"
                      style={{ backgroundColor: getTypeVisualMeta(drawnType).color }}
                    />
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                      className="absolute inset-2 rounded-full border-4 border-dashed border-yellow-400/75"
                    />
                    <div
                      className="relative z-10 w-24 h-24 rounded-full border-4 border-yellow-300 shadow-2xl flex items-center justify-center"
                      style={{ backgroundColor: getTypeVisualMeta(drawnType).color }}
                    >
                      <img
                        src={getTypeIconUrl(drawnType)}
                        alt={formatPokemonType(drawnType)}
                        className="w-12 h-12 object-contain drop-shadow"
                      />
                    </div>
                  </div>

                  <PokemonTypeBadge type={drawnType} className="text-sm px-4 py-1" />
                  <h3 className="mt-3 text-xl font-black text-white tracking-wide">
                    Sorteando {typeQuantity} Pokémon ({formatPokemonType(drawnType)})...
                  </h3>
                  <p className="mt-1.5 text-xs text-cobble-300 font-medium">
                    {typeUniqueSecondaryTypes
                      ? `Garantindo nenhum tipo repetido além de ${formatPokemonType(drawnType)}`
                      : `Buscando Pokémon do tipo ${formatPokemonType(drawnType)}`}
                  </p>
                  {drawingQueue.length > 0 && (
                    <p className="mt-3 text-xs font-bold text-yellow-400 animate-pulse">
                      Preparando {drawingQueue.length} Pokémon...
                    </p>
                  )}
                </div>
              ) : availableWheelTypes.length > 0 ? (
                <div className="flex flex-col items-center justify-center w-full">
                  <TypeWheel
                    ref={typeWheelRef}
                    types={availableWheelTypes}
                    selectedType={drawnType}
                    isSpinning={isDrawingType}
                    onSpinStart={handleTypeWheelSpinStart}
                    onSpinComplete={handleTypeWheelSpinComplete}
                    soundEnabled={typeWheelSound}
                    onToggleSound={() => setTypeWheelSound(!typeWheelSound)}
                    disabled={isDrawing}
                    size={340}
                  />
                  {!isDrawingType && drawnType && (
                    <motion.div
                      key={drawnType}
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className="mt-2 px-3.5 py-1.5 rounded-xl bg-cobble-950/90 border border-yellow-500/50 text-xs font-bold text-yellow-200 flex items-center gap-2 shadow-lg max-w-full"
                    >
                      <span>{rolledTypes[drawnType] ? '✅' : '🎯'}</span>
                      <PokemonTypeBadge type={drawnType} />
                      <span className="truncate">
                        {activeTypeOwner
                          ? `Ativo para 👑 ${activeTypeOwner}`
                          : 'Tipo ativo para sortear Pokémon'}
                      </span>
                    </motion.div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center py-8 px-4 max-w-sm">
                  <div className="w-16 h-16 rounded-2xl bg-yellow-500/15 border border-yellow-500/40 flex items-center justify-center mb-3">
                    <Crown className="w-8 h-8 text-yellow-400" />
                  </div>
                  <h3 className="text-lg font-black text-white">
                    Todos os 18 tipos já foram sorteados!
                  </h3>
                  <p className="text-xs text-cobble-400 mt-1 mb-4">
                    Reinicie a roleta para colocar todos os 18 tipos de volta no sorteio.
                  </p>
                  <Button
                    onClick={handleResetTypesDraft}
                    size="sm"
                    className="!bg-blue-600 hover:!bg-blue-500 text-white font-black text-xs px-4 py-2 rounded-xl"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    Reiniciar Roleta (18 tipos)
                  </Button>
                </div>
              )
            ) : (
              <Gachapon isDrawing={isDrawing} queue={drawingQueue} />
            )}
          </div>

          {/* Primary Spin CTA */}
          <div className="w-full max-w-lg pt-2 shrink-0 relative z-10">
            {lotteryTab === 'type' ? (
              drawnType && !isDrawingType ? (
                <div className="flex flex-col sm:flex-row gap-2 w-full">
                  <Button
                    onClick={() => handleDrawFromRouletteType()}
                    disabled={isDrawing}
                    size="sm"
                    className="flex-1 py-2.5 px-4 text-sm font-black shadow-xl transition-all rounded-xl active:scale-95 cursor-pointer whitespace-nowrap !bg-gradient-to-r !from-yellow-400 !to-yellow-500 hover:!from-yellow-300 hover:!to-yellow-400 !text-slate-950 !border-yellow-600 shadow-yellow-500/20"
                  >
                    {isDrawing ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                        className="mr-2 shrink-0"
                      >
                        <Dices className="w-4 h-4" />
                      </motion.div>
                    ) : (
                      <Zap className="mr-1.5 w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {isDrawing
                        ? 'Sorteando...'
                        : activeTypeOwner
                          ? `Sortear ${typeQuantity} • ${formatPokemonType(drawnType)} (${activeTypeOwner})`
                          : `Sortear ${typeQuantity} • ${formatPokemonType(drawnType)}`}
                    </span>
                  </Button>

                  {availableWheelTypes.length > 0 ? (
                    <Button
                      onClick={() => handleSpinTypeWheel()}
                      disabled={isDrawing || isDrawingType}
                      variant="secondary"
                      size="sm"
                      className="py-2.5 px-4 text-xs sm:text-sm font-black rounded-xl border-cobble-600 hover:border-yellow-400 cursor-pointer shrink-0 whitespace-nowrap"
                      title="Girar a roleta para sortear outro tipo"
                    >
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span>
                        {typeSpinTargetTrainer
                          ? `Outro Tipo (${typeSpinTargetTrainer})`
                          : 'Outro Tipo'}
                      </span>
                    </Button>
                  ) : (
                    <Button
                      onClick={handleResetTypesDraft}
                      disabled={isDrawing || isDrawingType}
                      variant="secondary"
                      size="sm"
                      className="py-2.5 px-4 text-xs sm:text-sm font-black rounded-xl border-cobble-600 hover:border-yellow-400 cursor-pointer shrink-0 whitespace-nowrap"
                      title="Reiniciar todos os 18 tipos na roleta"
                    >
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span>Reiniciar Roleta</span>
                    </Button>
                  )}
                </div>
              ) : availableWheelTypes.length > 0 ? (
                <Button
                  onClick={() => handleSpinTypeWheel()}
                  disabled={isDrawing || isDrawingType}
                  size="sm"
                  className="w-full py-3 px-5 text-sm sm:text-base font-black shadow-xl transition-all rounded-xl active:scale-95 cursor-pointer whitespace-nowrap !bg-blue-600 hover:!bg-blue-500 !border-blue-800 text-white"
                >
                  {isDrawingType ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                      className="mr-2 shrink-0"
                    >
                      <Dices className="w-5 h-5" />
                    </motion.div>
                  ) : (
                    <Sparkles className="mr-2 w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">
                    {isDrawingType
                      ? 'Girando Roleta...'
                      : typeSpinTargetTrainer
                        ? `Girar Roleta de Tipo! (${typeSpinTargetTrainer})`
                        : 'Girar Roleta de Tipo!'}
                  </span>
                </Button>
              ) : (
                <Button
                  onClick={handleResetTypesDraft}
                  size="sm"
                  className="w-full py-3 px-5 text-sm sm:text-base font-black shadow-xl transition-all rounded-xl active:scale-95 cursor-pointer whitespace-nowrap !bg-blue-600 hover:!bg-blue-500 !border-blue-800 text-white"
                >
                  <RefreshCw className="mr-2 w-4 h-4 shrink-0" />
                  <span>Reiniciar Roleta de Tipos</span>
                </Button>
              )
            ) : (
              <Button
                onClick={handleMasterSpin}
                disabled={isDrawing || isDrawingType || isSpinningStarter || (lotteryTab === 'starters' && 27 - Object.keys(claimedStarters).length === 0)}
                size="sm"
                className={cn(
                  'w-full py-3 px-5 text-sm sm:text-base font-black shadow-xl transition-all rounded-xl active:scale-95 cursor-pointer whitespace-nowrap',
                  lotteryTab === 'starters'
                    ? '!bg-emerald-600 hover:!bg-emerald-500 !border-emerald-800 text-white'
                    : '!bg-gradient-to-r !from-yellow-400 !to-yellow-500 hover:!from-yellow-300 hover:!to-yellow-400 !text-slate-950 !border-yellow-600 shadow-yellow-500/20'
                )}
              >
                {isDrawing || isDrawingType || isSpinningStarter ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                    className="mr-2 shrink-0"
                  >
                    <Dices className="w-5 h-5" />
                  </motion.div>
                ) : (
                  <Dices className="mr-2 w-5 h-5 shrink-0" />
                )}
                <span>
                  {isDrawing || isSpinningStarter ? (
                    isSpinningStarter ? 'Girando Roleta...' : 'Sorteando...'
                  ) : (
                    lotteryTab === 'starters' ? (
                      activeSelectedTrainer !== 'all' ? `Girar Inicial! (${activeSelectedTrainer})` : 'Girar Inicial!'
                    ) : `Girar! (${quantity})`
                  )}
                </span>
              </Button>
            )}
          </div>
        </div>

        {/* CONTROL PANEL COLUMN (Right) */}
        <div className="lg:col-span-5 lg:h-full min-h-0 flex flex-col gap-3">

          {/* 1. TRAINERS CARD */}
          <div className="shrink-0 bg-cobble-900/90 backdrop-blur-md rounded-2xl border border-white/10 p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.05)] space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-yellow-400" />
                Treinadores ({participants.length})
              </h2>
              {participants.length > 0 && (
                <button
                  onClick={handleClearParticipants}
                  className="text-xs text-red-400 hover:text-red-300 font-bold transition-colors cursor-pointer"
                  title="Limpar todos os treinadores"
                >
                  Limpar
                </button>
              )}
            </div>

            {draftOrder.length > 0 && (
              <div className="bg-cobble-950/80 border border-yellow-500/35 px-2.5 py-1.5 rounded-xl flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-1.5 text-yellow-300 font-bold truncate">
                  <Crown className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                  <span className="text-cobble-400 font-normal">Ordem:</span>
                  <span className="truncate">
                    {draftOrder.slice(0, 3).map((t, idx) => `${idx + 1}º ${t}`).join(' ➔ ')}
                    {draftOrder.length > 3 ? ` +${draftOrder.length - 3}` : ''}
                  </span>
                </div>
                <button
                  onClick={() => setIsTrainerWheelOpen(true)}
                  className="text-xs text-yellow-400 hover:text-white underline font-bold shrink-0 cursor-pointer"
                >
                  Ver
                </button>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Adicionar treinador..."
                value={newParticipant}
                onChange={(e) => setNewParticipant(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddParticipant();
                  }
                }}
                className="flex-1 min-w-0 bg-cobble-950/80 border border-cobble-700 rounded-xl px-3 py-1.5 text-xs sm:text-sm text-white placeholder-cobble-400 outline-none focus:border-yellow-400 font-medium"
              />
              <button
                onClick={handleAddParticipant}
                className="bg-yellow-400 hover:bg-yellow-300 text-slate-950 px-3 py-1.5 rounded-xl font-black text-xs border border-yellow-300 transition-colors flex items-center justify-center active:scale-95 cursor-pointer"
                title="Adicionar treinador"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {participants.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto pr-1 custom-scrollbar">
                {participants.length > 1 && (
                  <button
                    onClick={() => setSelectedTrainer('all')}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer',
                      activeSelectedTrainer === 'all'
                        ? 'bg-yellow-400 text-slate-950 border-yellow-300 font-black'
                        : 'bg-cobble-950/70 border-cobble-700 text-cobble-300 hover:text-white hover:border-cobble-500'
                    )}
                    title="Distribuir os Pokémon sorteados entre todos os treinadores"
                  >
                    <span>👥</span> Todos
                  </button>
                )}
                {participants.map((name, i) => {
                  const isSelected = activeSelectedTrainer === name;
                  return (
                    <div
                      key={`${name}-${i}`}
                      onClick={() => setSelectedTrainer(name)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer select-none',
                        isSelected
                          ? 'bg-yellow-500/20 border-yellow-400 text-yellow-300 font-black'
                          : 'bg-cobble-950/70 border-cobble-700 text-cobble-200 hover:border-yellow-400/60 hover:text-yellow-200'
                      )}
                      title={`Clique para sortear para ${name}`}
                    >
                      <span className="text-[10px] text-yellow-500">{isSelected ? '👑' : `#${i + 1}`}</span>
                      <span className="truncate max-w-[100px]">{name}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveParticipant(i);
                        }}
                        className="text-cobble-400 hover:text-red-400 transition-colors cursor-pointer"
                        title="Remover"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-cobble-400 italic truncate">
                Opcional: adicione treinadores para associar os sorteios.
              </p>
            )}
          </div>

          {/* 2. MODE CONTROLS & FILTERS CARD */}
          <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto custom-scrollbar bg-cobble-900/90 backdrop-blur-md rounded-2xl border border-white/10 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.05)]">
            {/* TAB CONTENT 1: CUSTOM LOTTERY */}
            {lotteryTab === 'custom' && (
              <div className="space-y-4">
                {/* Quantidade em Pílulas */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-cobble-300 flex items-center gap-1.5">
                      <Dices className="w-3.5 h-3.5 text-yellow-400" />
                      Quantidade por Giro
                    </h3>
                    {(filters.type1 !== 'all' || filters.type2 !== 'all' || selectedGenerations.length > 0 || (filters.rarity && filters.rarity !== 'all') || (filters.evolution && filters.evolution !== 'all') || quantity > 1) && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="text-xs font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                      >
                        Resetar tudo
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setQuantity(num)}
                        className={cn(
                          'py-2 rounded-xl text-sm font-black border transition-all cursor-pointer',
                          quantity === num
                            ? 'bg-yellow-400 text-slate-950 border-yellow-300 shadow-md shadow-yellow-400/20'
                            : 'bg-cobble-950/80 text-cobble-300 border-cobble-700 hover:border-cobble-500 hover:text-white'
                        )}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tipos: Tipo 1 & Tipo 2 */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-bold text-cobble-300 mb-1.5 flex items-center gap-1">
                      <Filter className="w-3 h-3 text-cobble-400" /> Tipo 1
                    </label>
                    <select
                      value={filters.type1}
                      onChange={(e) => updateFilter('type1', e.target.value)}
                      className="w-full bg-cobble-950 border border-cobble-700 focus:border-yellow-400 p-2.5 text-white outline-none capitalize font-bold text-xs cursor-pointer rounded-xl"
                    >
                      {TYPES.map((t) => (
                        <option key={t} value={t} disabled={t !== 'all' && filters.type2 === t}>
                          {t === 'all' ? 'Qualquer' : formatPokemonType(t)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-cobble-300 mb-1.5 flex items-center gap-1">
                      <Filter className="w-3 h-3 text-cobble-400" /> Tipo 2
                    </label>
                    <select
                      value={filters.type2}
                      onChange={(e) => updateFilter('type2', e.target.value)}
                      className="w-full bg-cobble-950 border border-cobble-700 focus:border-yellow-400 p-2.5 text-white outline-none capitalize font-bold text-xs cursor-pointer rounded-xl"
                    >
                      <option value="all">Qualquer</option>
                      <option value="none" className="text-red-400 font-bold">Nenhum</option>
                      {TYPES.filter((t) => t !== 'all').map((t) => (
                        <option key={t} value={t} disabled={filters.type1 === t}>
                          {formatPokemonType(t)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Filtros Avançados Recolhíveis */}
                <div className="border-t border-cobble-800 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((s) => !s)}
                    className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-cobble-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Settings2 className="w-3.5 h-3.5 text-emerald-400" />
                      Gerações, Raridade & Estágio
                    </span>
                    <ChevronDown
                      className={cn(
                        'w-4 h-4 transition-transform duration-200',
                        showAdvancedFilters ? 'rotate-180' : ''
                      )}
                    />
                  </button>

                  {showAdvancedFilters && (
                    <div className="mt-3 space-y-3">
                      {/* Gerações */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-cobble-300">Gerações Permitidas</span>
                          <span className="text-xs text-cobble-400 font-semibold">
                            {selectedGenerations.length === 0
                              ? 'Todas (Gen 1-9)'
                              : `${selectedGenerations.length} selecionada${selectedGenerations.length > 1 ? 's' : ''}`}
                          </span>
                        </div>

                        <div className="grid grid-cols-5 gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={handleSelectAllGenerations}
                            className={cn(
                              'py-1.5 px-1 rounded-lg border font-bold transition-all text-center cursor-pointer',
                              selectedGenerations.length === 0
                                ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500'
                                : 'bg-cobble-950 text-cobble-400 border-cobble-700 hover:text-white hover:border-cobble-500'
                            )}
                          >
                            Todas
                          </button>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((genNum) => {
                            const isSelected = selectedGenerations.includes(genNum);
                            return (
                              <button
                                key={genNum}
                                type="button"
                                onClick={() => handleToggleGeneration(genNum)}
                                className={cn(
                                  'py-1.5 px-1 rounded-lg border font-bold transition-all text-center cursor-pointer',
                                  isSelected
                                    ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400'
                                    : 'bg-cobble-950 text-cobble-300 border-cobble-700 hover:text-white hover:border-cobble-500'
                                )}
                              >
                                Gen {genNum}
                              </button>
                            );
                          })}
                        </div>

                        {selectedGenerations.length >= 2 && (
                          <div
                            onClick={handleToggleSplitGenerations}
                            className={cn(
                              'p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all select-none',
                              filters.splitGenerationsEqually
                                ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                                : 'bg-cobble-950/80 border-cobble-700 text-cobble-300 hover:border-cobble-600'
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <Scale className={cn('w-4 h-4 shrink-0', filters.splitGenerationsEqually ? 'text-emerald-400' : 'text-cobble-400')} />
                              <div>
                                <p className="text-xs font-bold leading-tight">Dividir igualmente entre gerações</p>
                                <p className="text-[11px] text-cobble-400 leading-tight mt-0.5">
                                  {filters.splitGenerationsEqually
                                    ? `Distribui os ${quantity} Pokémon entre as ${selectedGenerations.length} gerações`
                                    : 'Mistura aleatória entre as gerações'}
                                </p>
                              </div>
                            </div>
                            <div className={cn(
                              'w-9 h-5 rounded-full transition-colors relative flex items-center px-0.5 shrink-0',
                              filters.splitGenerationsEqually ? 'bg-emerald-500' : 'bg-cobble-700'
                            )}>
                              <motion.div
                                className="w-4 h-4 rounded-full bg-white shadow-sm"
                                animate={{ x: filters.splitGenerationsEqually ? 16 : 0 }}
                                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Raridade & Evolução */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-xs font-bold text-cobble-300 mb-1.5 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-purple-400" /> Raridade
                          </label>
                          <select
                            value={filters.rarity || 'all'}
                            onChange={(e) => updateFilter('rarity', e.target.value)}
                            className="w-full bg-cobble-950 border border-cobble-700 focus:border-yellow-400 p-2.5 text-white outline-none font-bold text-xs cursor-pointer rounded-xl"
                          >
                            <option value="all">Misto</option>
                            <option value="normal">Comuns</option>
                            <option value="legendary" className="text-purple-400 font-bold">Lendários</option>
                            <option value="mythical" className="text-pink-400 font-bold">Míticos</option>
                          </select>
                        </div>

                        <div className={cn(isEvolutionDisabled && 'opacity-60')}>
                          <label className="text-xs font-bold text-cobble-300 mb-1.5 flex items-center gap-1">
                            <Sparkles className={cn('w-3 h-3', isEvolutionDisabled ? 'text-cobble-600' : 'text-green-400')} /> Evolução
                          </label>
                          <select
                            value={filters.evolution || 'all'}
                            onChange={(e) => updateFilter('evolution', e.target.value)}
                            disabled={isEvolutionDisabled}
                            className={cn(
                              'w-full bg-cobble-950 border p-2.5 text-white outline-none font-bold text-xs rounded-xl',
                              isEvolutionDisabled ? 'border-cobble-800 cursor-not-allowed text-slate-400' : 'border-cobble-700 focus:border-yellow-400 cursor-pointer'
                            )}
                          >
                            <option value="all">{isEvolutionDisabled ? 'Lendários ñ evoluem' : 'Qualquer Estágio'}</option>
                            {!isEvolutionDisabled && <option value="base" className="text-green-400 font-bold">Base (Estágio 1)</option>}
                            {!isEvolutionDisabled && <option value="evolved" className="text-blue-400 font-bold">Evoluídos</option>}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: TYPE ROULETTE */}
            {lotteryTab === 'type' && (
              <div className="space-y-3">
                {/* Header & Actions */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-cobble-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                    Roleta de Tipos ({availableWheelTypes.length}/18)
                  </h3>
                  <div className="flex items-center gap-2">
                    {Object.keys(claimedTypes).length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleCopyTypesDiscord}
                          className="text-xs font-bold text-[#8ea1e1] hover:text-white transition-colors cursor-pointer"
                          title="Copiar tipos sorteados para o Discord"
                        >
                          {copiedTypesDiscord ? 'Copiado!' : 'Discord'}
                        </button>
                        <button
                          type="button"
                          onClick={handleResetTypesDraft}
                          disabled={isDrawingType}
                          className="text-xs font-bold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer flex items-center gap-1 disabled:opacity-40"
                          title="Devolver todos os 18 tipos para a roleta"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Reiniciar roleta
                        </button>
                      </>
                    )}
                    {hasCustomTypeConfig && (
                      <button
                        type="button"
                        onClick={handleResetTypeConfig}
                        className="text-xs font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                      >
                        Resetar filtros
                      </button>
                    )}
                  </div>
                </div>

                {/* Tipos Sorteados (Clique em qualquer um para sortear Pokémon) */}
                {orderedDraftParticipants.length > 0 ? (
                  <div className="bg-cobble-950/60 p-2.5 rounded-xl border border-cobble-700/80 space-y-2">
                    <div className="text-[11px] font-bold text-slate-300 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 truncate">
                        <span>Tipos por Treinador</span>
                        {draftOrder.length > 0 && (
                          <span className="text-[10px] bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 px-1.5 py-0.5 rounded font-bold shrink-0">
                            Ordem da Roleta
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] text-cobble-400 shrink-0">
                        {participants.filter((p) => Object.values(claimedTypes).includes(p)).length}/{participants.length}
                      </span>
                    </div>

                    <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                      {orderedDraftParticipants.map((name) => {
                        const trainerTypes = Object.entries(claimedTypes)
                          .filter(([, owner]) => owner === name)
                          .map(([typeKey]) => typeKey);
                        const isNextSpinTarget = typeSpinTargetTrainer === name;
                        const hasActiveType = trainerTypes.some((t) => t === drawnType);
                        const draftIndex = draftOrder.indexOf(name);
                        const orderLabel = draftIndex !== -1 ? `${draftIndex + 1}º` : '—';

                        return (
                          <div
                            key={name}
                            onClick={() => {
                              if (trainerTypes.length > 0) {
                                handleSelectDrawnType(trainerTypes[0], name);
                              } else {
                                setSelectedTrainer(name);
                              }
                            }}
                            className={cn(
                              'px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs cursor-pointer transition-all',
                              hasActiveType
                                ? 'border-yellow-400 bg-yellow-500/15 shadow-sm'
                                : isNextSpinTarget
                                ? 'border-blue-400/70 bg-blue-500/10'
                                : 'border-cobble-700/80 bg-cobble-900/60 hover:border-cobble-500'
                            )}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-[11px] font-black w-5 shrink-0 text-yellow-400 font-mono text-center">
                                {orderLabel}
                              </span>
                              <span className="font-bold flex items-center gap-1 text-slate-200 truncate">
                                <span>👑</span>
                                <span className="truncate">{name}</span>
                              </span>
                              {isNextSpinTarget && trainerTypes.length === 0 && (
                                <span className="text-[9px] bg-blue-500/25 text-blue-200 border border-blue-400/50 font-black px-1.5 py-0.5 rounded shrink-0">
                                  Próx.
                                </span>
                              )}
                            </div>

                            {trainerTypes.length > 0 ? (
                              <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                                {trainerTypes.map((typeKey) => {
                                  const isSelected = drawnType === typeKey;
                                  const alreadyRolled = Boolean(rolledTypes[typeKey]);
                                  return (
                                    <div
                                      key={typeKey}
                                      className={cn(
                                        'inline-flex items-center gap-1 rounded-lg p-0.5 border transition-all',
                                        isSelected
                                          ? 'bg-yellow-400/20 border-yellow-400 shadow'
                                          : 'bg-cobble-950/90 border-cobble-700 hover:border-cobble-500'
                                      )}
                                    >
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleSelectDrawnType(typeKey, name);
                                        }}
                                        className="flex items-center gap-1 cursor-pointer pl-0.5"
                                        title={`Selecionar ${formatPokemonType(typeKey)} (${name})`}
                                      >
                                        <PokemonTypeBadge type={typeKey} className="!text-[10px] !px-1.5 !py-0" />
                                        {alreadyRolled && (
                                          <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                                        )}
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDrawFromRouletteType(typeKey, name);
                                        }}
                                        disabled={isDrawing || isDrawingType}
                                        className="px-1.5 py-0.5 rounded bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-[10px] flex items-center gap-0.5 transition-colors cursor-pointer disabled:opacity-40"
                                        title={`Sortear ${typeQuantity} Pokémon de ${formatPokemonType(typeKey)} para ${name}`}
                                      >
                                        <Dices className="w-3 h-3" />
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUnlinkClaimedType(typeKey);
                                        }}
                                        disabled={isDrawingType}
                                        className="p-0.5 text-cobble-400 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-40"
                                        title={`Devolver ${formatPokemonType(typeKey)} para a roleta`}
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTrainer(name);
                                  handleSpinTypeWheel(name);
                                }}
                                disabled={isDrawing || isDrawingType || availableWheelTypes.length === 0}
                                className="px-2 py-1 rounded-lg bg-blue-600/80 hover:bg-blue-500 text-white font-black text-[10px] flex items-center gap-1 transition-colors cursor-pointer shrink-0 disabled:opacity-40"
                                title={`Girar a roleta de tipo para ${name}`}
                              >
                                <Sparkles className="w-3 h-3" />
                                Girar
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : Object.keys(claimedTypes).length > 0 ? (
                  <div className="bg-cobble-950/60 p-2.5 rounded-xl border border-cobble-700/80 space-y-2">
                    <div className="text-[11px] font-bold text-cobble-200 flex items-center justify-between">
                      <span>Tipos Sorteados ({Object.keys(claimedTypes).length})</span>
                      <span className="text-[10px] text-cobble-400">Clique no tipo ou em 🎲</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1 custom-scrollbar">
                      {Object.keys(claimedTypes).map((typeKey) => {
                        const isSelected = drawnType === typeKey;
                        const alreadyRolled = Boolean(rolledTypes[typeKey]);
                        return (
                          <div
                            key={typeKey}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-xl p-1 border transition-all',
                              isSelected
                                ? 'bg-yellow-400/20 border-yellow-400 shadow'
                                : 'bg-cobble-900 border-cobble-700 hover:border-cobble-500'
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectDrawnType(typeKey, '')}
                              className="flex items-center gap-1 cursor-pointer"
                              title={`Selecionar ${formatPokemonType(typeKey)}`}
                            >
                              <PokemonTypeBadge type={typeKey} className="!text-[10px] !px-1.5 !py-0" />
                              {alreadyRolled && (
                                <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDrawFromRouletteType(typeKey, '')}
                              disabled={isDrawing || isDrawingType}
                              className="px-1.5 py-0.5 rounded bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-[10px] flex items-center gap-0.5 transition-colors cursor-pointer disabled:opacity-40"
                              title={`Sortear ${typeQuantity} Pokémon de ${formatPokemonType(typeKey)}`}
                            >
                              <Dices className="w-3 h-3" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleUnlinkClaimedType(typeKey)}
                              disabled={isDrawingType}
                              className="p-0.5 text-cobble-400 hover:text-red-400 transition-colors cursor-pointer disabled:opacity-40"
                              title={`Devolver ${formatPokemonType(typeKey)} para a roleta`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="bg-cobble-950/70 border border-dashed border-cobble-700 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-cobble-200 truncate">
                        Nenhum tipo sorteado ainda
                      </p>
                      <p className="text-[11px] text-cobble-400 truncate">
                        Gire a roleta; cada tipo sorteado aparece aqui para você sortear Pokémon.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSpinTypeWheel()}
                      disabled={isDrawingType || isDrawing || availableWheelTypes.length === 0}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] shrink-0 cursor-pointer transition-colors disabled:opacity-40"
                    >
                      Girar
                    </button>
                  </div>
                )}

                {/* Quantidade em Pílulas (padrão 6) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cobble-300 flex items-center gap-1.5">
                      <Dices className="w-3.5 h-3.5 text-yellow-400" />
                      Quantidade de Pokémon
                    </span>
                    <span className="text-[11px] text-cobble-400 font-semibold">
                      {typeQuantity} Pokémon
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setTypeQuantity(num)}
                        className={cn(
                          'py-1.5 rounded-xl text-sm font-black border transition-all cursor-pointer tabular-nums',
                          typeQuantity === num
                            ? 'bg-yellow-400 text-slate-950 border-yellow-300 shadow-md shadow-yellow-400/20'
                            : 'bg-cobble-950/80 text-cobble-300 border-cobble-700 hover:border-cobble-500 hover:text-white'
                        )}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Regra Principal: Sem tipos repetidos além do sorteado */}
                <div
                  onClick={() => setTypeUniqueSecondaryTypes((v) => !v)}
                  className={cn(
                    'p-2.5 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer transition-all select-none',
                    typeUniqueSecondaryTypes
                      ? 'bg-emerald-950/55 border-emerald-500/60 text-emerald-100 shadow-sm'
                      : 'bg-cobble-950/80 border-cobble-700 text-cobble-300 hover:border-cobble-600'
                  )}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <ShieldCheck
                      className={cn(
                        'w-4 h-4 mt-0.5 shrink-0',
                        typeUniqueSecondaryTypes ? 'text-emerald-400' : 'text-cobble-400'
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-black leading-tight">
                        Não repetir tipos além do sorteado
                      </p>
                      <p className="text-[11px] text-cobble-300/85 leading-snug mt-0.5">
                        {drawnType
                          ? `Todos terão ${formatPokemonType(drawnType)} (1º ou 2º), sem repetir outros tipos.`
                          : `Todos terão o tipo sorteado (1º ou 2º), sem repetir outros tipos.`}
                      </p>
                    </div>
                  </div>
                  <div
                    className={cn(
                      'w-9 h-5 rounded-full transition-colors relative flex items-center px-0.5 shrink-0',
                      typeUniqueSecondaryTypes ? 'bg-emerald-500' : 'bg-cobble-700'
                    )}
                  >
                    <motion.div
                      className="w-4 h-4 rounded-full bg-white shadow-sm"
                      animate={{ x: typeUniqueSecondaryTypes ? 16 : 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  </div>
                </div>

                {/* Lendários & Iniciais (Sim / Não) */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-cobble-950/80 border border-cobble-700/80 rounded-xl p-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-white flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        Lendários
                      </span>
                      <span className="text-[10px] font-bold text-cobble-400">+ Míticos</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => setTypeAllowLegendary(true)}
                        className={cn(
                          'py-1 rounded-lg text-xs font-black border transition-all cursor-pointer',
                          typeAllowLegendary
                            ? 'bg-purple-500/25 text-purple-200 border-purple-400'
                            : 'bg-cobble-900 text-cobble-400 border-cobble-700 hover:text-white'
                        )}
                      >
                        Sim
                      </button>
                      <button
                        type="button"
                        onClick={() => setTypeAllowLegendary(false)}
                        className={cn(
                          'py-1 rounded-lg text-xs font-black border transition-all cursor-pointer',
                          !typeAllowLegendary
                            ? 'bg-red-500/20 text-red-300 border-red-400/70'
                            : 'bg-cobble-900 text-cobble-400 border-cobble-700 hover:text-white'
                        )}
                      >
                        Não
                      </button>
                    </div>
                  </div>

                  <div className="bg-cobble-950/80 border border-cobble-700/80 rounded-xl p-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-white flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        Iniciais
                      </span>
                      <span className="text-[10px] font-bold text-cobble-400">+ Evoluções</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => setTypeAllowStarters(true)}
                        className={cn(
                          'py-1 rounded-lg text-xs font-black border transition-all cursor-pointer',
                          typeAllowStarters
                            ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400'
                            : 'bg-cobble-900 text-cobble-400 border-cobble-700 hover:text-white'
                        )}
                      >
                        Sim
                      </button>
                      <button
                        type="button"
                        onClick={() => setTypeAllowStarters(false)}
                        className={cn(
                          'py-1 rounded-lg text-xs font-black border transition-all cursor-pointer',
                          !typeAllowStarters
                            ? 'bg-red-500/20 text-red-300 border-red-400/70'
                            : 'bg-cobble-900 text-cobble-400 border-cobble-700 hover:text-white'
                        )}
                      >
                        Não
                      </button>
                    </div>
                  </div>
                </div>

                {/* Gerações & Estágio + Evoluções repetidas */}
                <div className="space-y-2 pt-2 border-t border-cobble-800/80">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-cobble-300">
                        Gerações
                      </span>
                      <span className="text-[10px] font-semibold text-cobble-400">
                        {typeAllowedGenerations.length === 0
                          ? 'Todas (1–9)'
                          : `Gen ${typeAllowedGenerations.join(', ')}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-10 gap-1">
                      <button
                        type="button"
                        onClick={() => setTypeAllowedGenerations([])}
                        className={cn(
                          'py-1 rounded-lg border text-[10px] font-black transition-all cursor-pointer',
                          typeAllowedGenerations.length === 0
                            ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500'
                            : 'bg-cobble-950 text-cobble-400 border-cobble-700 hover:text-white'
                        )}
                        title="Todas as gerações"
                      >
                        All
                      </button>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((genNum) => {
                        const isSelected = typeAllowedGenerations.includes(genNum);
                        return (
                          <button
                            key={genNum}
                            type="button"
                            onClick={() => handleToggleTypeGeneration(genNum)}
                            className={cn(
                              'py-1 rounded-lg border text-[10px] font-black transition-all cursor-pointer tabular-nums',
                              isSelected
                                ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400'
                                : 'bg-cobble-950 text-cobble-300 border-cobble-700 hover:text-white'
                            )}
                            title={`Geração ${genNum}`}
                          >
                            {genNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTypeUniqueEvolutions((v) => !v)}
                      className={cn(
                        'px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-1.5 text-left transition-all cursor-pointer',
                        typeUniqueEvolutions
                          ? 'bg-cobble-950/90 border-yellow-500/40 text-cobble-100'
                          : 'bg-cobble-950/60 border-cobble-800 text-cobble-400 hover:border-cobble-700'
                      )}
                      title="Evita Pokémon da mesma linha evolutiva no mesmo sorteio"
                    >
                      <span className="text-[11px] font-bold leading-tight truncate">
                        Evitar evoluções iguais
                      </span>
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded text-[10px] font-black shrink-0',
                          typeUniqueEvolutions
                            ? 'bg-yellow-400 text-slate-950'
                            : 'bg-cobble-800 text-cobble-400'
                        )}
                      >
                        {typeUniqueEvolutions ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <select
                      value={typeEvolution}
                      onChange={(e) => setTypeEvolution(e.target.value as any)}
                      className="w-full bg-cobble-950 border border-cobble-700 focus:border-yellow-400 px-2.5 py-1.5 text-white outline-none font-bold text-[11px] cursor-pointer rounded-xl"
                      title="Estágio evolutivo permitido"
                    >
                      <option value="all">Estágio: Qualquer</option>
                      <option value="base" className="text-green-400 font-bold">Estágio: Base (1)</option>
                      <option value="evolved" className="text-blue-400 font-bold">Estágio: Evoluídos</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 3: STARTERS DRAFT */}
            {lotteryTab === 'starters' && (
              <div className="space-y-3">
                <div className="bg-cobble-950/70 p-3.5 rounded-xl border border-cobble-700/80">
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <span className="text-xs font-black text-white flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-yellow-400 shrink-0" /> Draft 27 Iniciais
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleToggleVoiceMute}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1 cursor-pointer transition-colors',
                          voiceMuted
                            ? 'bg-red-950/70 text-red-300 border-red-500/50 hover:bg-red-900/80'
                            : 'bg-cobble-800 text-cobble-300 border-cobble-600 hover:text-white'
                        )}
                        title={voiceMuted ? 'Vozes dos Pokémon mutadas. Clique para ativar som.' : 'Vozes dos Pokémon ativadas. Clique para mutar.'}
                      >
                        {voiceMuted ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-red-400" />
                            <span>Mudo</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Vozes</span>
                          </>
                        )}
                      </button>

                      <span className="text-xs bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-1 rounded-lg border border-emerald-500/40">
                        {27 - Object.keys(claimedStarters).length}/27 Disp.
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-cobble-400 leading-relaxed">
                    Sorteio exclusivo dos 27 iniciais (Gen 1–9). Cada inicial sorteado sai do pool para ninguém repetir.
                  </p>
                </div>

                {orderedDraftParticipants.length > 0 && (
                  <div className="bg-cobble-950/60 p-3 rounded-xl border border-cobble-700 space-y-2">
                    <div className="text-xs font-bold text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <span>Status dos Treinadores</span>
                        {draftOrder.length > 0 && (
                          <span className="text-[10px] bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 px-1.5 py-0.5 rounded font-bold">
                            Ordem da Roleta
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-cobble-400">
                        {participants.filter((p) => Object.values(claimedStarters).includes(p)).length}/{participants.length}
                      </span>
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                      {orderedDraftParticipants.map((name) => {
                        const starterEntry = Object.entries(claimedStarters).find(([, t]) => t === name);
                        const starterId = starterEntry ? Number(starterEntry[0]) : null;
                        const starterDef = starterId ? STARTER_POKEMON_DEFS.find((s) => s.id === starterId) : null;
                        const isTarget = activeSelectedTrainer === name;

                        const draftIndex = draftOrder.indexOf(name);
                        const isDrafted = draftIndex !== -1;
                        const orderLabel = isDrafted ? `${draftIndex + 1}º` : '—';

                        const nextPending = orderedDraftParticipants.find((p) => !Object.values(claimedStarters).includes(p));
                        const isNext = nextPending === name && !starterDef;

                        return (
                          <div
                            key={name}
                            onClick={() => setSelectedTrainer(name)}
                            className={cn(
                              'p-2 rounded-lg border flex items-center justify-between text-xs cursor-pointer transition-all',
                              isTarget
                                ? 'border-yellow-400 bg-yellow-500/15'
                                : isNext
                                ? 'border-amber-500/60 bg-amber-500/10 hover:border-amber-400'
                                : 'border-cobble-700 bg-cobble-900/60 hover:border-cobble-500'
                            )}
                          >
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="text-xs font-black w-6 shrink-0 text-yellow-400 font-mono text-center">
                                {orderLabel}
                              </span>
                              <span className="font-bold flex items-center gap-1 text-slate-200 truncate">
                                <span>👑</span>
                                <span className="truncate">{name}</span>
                              </span>
                              {isNext && (
                                <span className="text-[10px] bg-yellow-400 text-cobble-950 font-black px-1.5 py-0.5 rounded animate-pulse shrink-0">
                                  Vez
                                </span>
                              )}
                            </div>

                            {starterDef ? (
                              <span className="font-bold text-xs text-emerald-400 flex items-center gap-1 shrink-0 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
                                <span>{starterDef.type === 'grass' ? '🌿' : starterDef.type === 'fire' ? '🔥' : '💧'}</span>
                                {starterDef.name}
                              </span>
                            ) : (
                              <span className="text-xs text-cobble-400 italic shrink-0">
                                Aguardando
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <Button
                    onClick={() => handleDrawStarter()}
                    disabled={isDrawing || isSpinningStarter || (27 - Object.keys(claimedStarters).length === 0)}
                    className="w-full !bg-emerald-600 hover:!bg-emerald-500 text-white font-black text-xs py-2.5 shadow-md border border-emerald-700 rounded-xl"
                  >
                    <Dices className="w-4 h-4 mr-1.5" />
                    {isSpinningStarter
                      ? 'Girando Roleta...'
                      : activeSelectedTrainer !== 'all'
                      ? `Sortear Inicial para ${activeSelectedTrainer}`
                      : (orderedDraftParticipants.find((p) => !Object.values(claimedStarters).includes(p))
                          ? `Sortear Inicial para ${orderedDraftParticipants.find((p) => !Object.values(claimedStarters).includes(p))}`
                          : 'Sortear Próximo Inicial')}
                  </Button>

                  {participants.length > 1 && participants.some((p) => !Object.values(claimedStarters).includes(p)) && (
                    <Button
                      onClick={handleDrawAllRemainingStarters}
                      disabled={isDrawing}
                      className="w-full !bg-blue-600 hover:!bg-blue-500 text-white font-black text-xs py-2 border border-blue-700 rounded-xl"
                    >
                      <Zap className="w-3.5 h-3.5 mr-1.5" /> Sortear para Todos os Faltantes
                    </Button>
                  )}

                  <div className="flex gap-2">
                    <Button
                      onClick={handleCopyStartersDiscord}
                      size="sm"
                      className="flex-1 !bg-[#5865F2] hover:!bg-[#4752C4] text-white font-bold text-xs py-2 border border-[#3c45a5] rounded-xl"
                    >
                      <Share2 className="w-3.5 h-3.5 mr-1.5" /> {copiedStartersDiscord ? 'Copiado!' : 'Discord'}
                    </Button>

                    <Button
                      onClick={handleResetStarters}
                      size="sm"
                      variant="secondary"
                      className="text-red-400 hover:text-red-300 font-bold text-xs py-2 border border-red-900/50 hover:bg-red-950/40 cursor-pointer rounded-xl"
                      title="Reinicia o pool dos 27 iniciais"
                    >
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Reiniciar
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* SLIDE-OVER HISTORY DRAWER */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isHistoryDrawerOpen && (
          <div className="fixed inset-0 z-[120] flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHistoryDrawerOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
            />
            
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-md bg-cobble-900 border-l border-cobble-700 p-5 flex flex-col justify-between shadow-2xl z-10 h-full"
            >
              <div className="flex flex-col h-full min-h-0">
                <div className="flex items-center justify-between pb-4 border-b border-cobble-800 mb-4 shrink-0">
                  <div className="flex items-center gap-2">
                    <HistoryIcon className="w-5 h-5 text-yellow-400" />
                    <h3 className="text-lg font-black text-white">Histórico da Sessão</h3>
                    <span className="text-xs bg-yellow-400 text-yellow-950 font-black px-2 py-0.5 rounded-full">
                      {history.length}
                    </span>
                  </div>
                  <button
                    onClick={() => setIsHistoryDrawerOpen(false)}
                    className="p-1.5 text-cobble-400 hover:text-white rounded-lg hover:bg-cobble-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar min-h-0">
                  {history.slice(0, 30).map(h => (
                    <div 
                      key={h.id} 
                      onClick={() => {
                        viewHistoryResults(h);
                        setIsHistoryDrawerOpen(false);
                      }}
                      className="bg-cobble-800/80 border border-cobble-700 hover:border-yellow-400/60 rounded-xl p-3 hover:bg-cobble-800 transition-all cursor-pointer group shadow-sm"
                      title="Clique para carregar e ver este resultado no modal!"
                    >
                      <div className="text-slate-200 group-hover:text-yellow-400 text-xs mb-1 font-bold tracking-wider transition-colors flex items-center justify-between">
                        <span>{new Date(h.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="text-[10px] text-cobble-400">{h.pokemons.length} Pokémon{h.pokemons.length > 1 ? 's' : ''}</span>
                      </div>
                      {h.participants && h.participants.length > 0 && (
                        <div className="text-yellow-400 text-xs mb-2 font-bold truncate flex items-center gap-1">
                          <span>👑</span> {h.participants.slice(0, 3).join(', ')}{h.participants.length > 3 ? ` +${h.participants.length - 3}` : ''}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {h.pokemons.map((p, idx) => (
                          <div key={`${p.id}-${idx}`} className="relative">
                            <img 
                              src={(p.id === 20 || p.name === 'raticate' || p.name === 'raticate-alola') ? raticateImg : p.sprites.front_default} 
                              className="w-10 h-10 bg-cobble-900 border border-cobble-700 rounded-lg object-contain p-0.5 group-hover:border-yellow-500/70 transition-colors" 
                              alt={p.name} 
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {history.length === 0 && (
                    <div className="text-cobble-400 text-center py-16 text-sm italic font-medium">
                      Nenhum sorteio registrado nesta sessão.
                    </div>
                  )}
                </div>
              </div>

              {history.length > 0 && (
                <div className="pt-3 border-t border-cobble-800 flex justify-between items-center shrink-0">
                  <span className="text-xs text-cobble-400">Total: {history.length} sorteios</span>
                  <button
                    onClick={handleClearHistory}
                    className="text-xs text-red-400 hover:text-red-300 font-bold transition-colors cursor-pointer"
                  >
                    Limpar Histórico
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================================== */}
      {/* DRAMATIC STARTERS ROULETTE OVERLAY (CS:GO / CASINO STYLE) */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isSpinningStarter && activeSpinWinnerDef && (
          <div className="fixed inset-0 z-[110] bg-cobble-950/95 backdrop-blur-xl p-2 sm:p-4 flex flex-col items-center justify-center overflow-y-auto custom-scrollbar">
            {/* Ambient dark vignette & spotlight */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(45,54,79,0.3)_0%,_#0b0e17_80%)] pointer-events-none" />

            {/* Top Close Button (Absolute to save vertical height and avoid scrollbar) */}
            <button
              onClick={handleCloseRoulette}
              className="absolute top-2 right-2 sm:top-4 sm:right-5 p-2 text-cobble-400 hover:text-white hover:bg-cobble-800 rounded-lg transition-colors cursor-pointer z-30"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-5xl my-auto flex flex-col items-center"
            >
              {/* Header Box (Hidden in showcase so only the card is spotlighted) */}
              {activeSpinShinyStage !== 'showcase' && (
                <div className="text-center mb-2.5 space-y-1.5">
                  <h2 className="pt-2 text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-wider drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
                    {activeSpinShinyStage === 'shiny_draw' ? (
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-500">
                        
                      </span>
                    ) : (
                      <span className="text-transparent bg-clip-text bg-gradient-to-b from-white to-cobble-300">
                        ROLETA DOS INICIAIS
                      </span>
                    )}
                  </h2>

                  <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1 rounded-xl bg-cobble-900/90 border-2 border-yellow-500/60 shadow-lg backdrop-blur-sm">
                    <span className="text-slate-200 text-xs sm:text-sm font-bold tracking-wide">Sorteando inicial para:</span>
                    <span className="px-2.5 py-0.5 bg-yellow-400 text-slate-950 font-black rounded-md shadow flex items-center gap-1.5 text-xs sm:text-sm tracking-wide">
                      <Crown className="w-3.5 h-3.5 text-slate-950 fill-slate-950" />
                      {activeSpinTrainer}
                    </span>
                  </div>
                </div>
              )}

              {/* Stage 1: The Big Roulette */}
              {activeSpinShinyStage === 'roulette' && (
                <div className="w-full shadow-2xl relative">
                  <StartersRoulette
                    isSpinning={isSpinningStarter}
                    winner={activeSpinWinnerDef}
                    availableStarters={STARTER_POKEMON_DEFS.filter(s => !claimedStarters[s.id])}
                    onSpinComplete={handleStartersRouletteComplete}
                    className="w-full"
                  />
                </div>
              )}

              {/* Stage 2: 8-Card Shiny Draw Mini-game */}
              {activeSpinShinyStage === 'shiny_draw' && activeSpinWinnerDef && (
                <div className="w-full shadow-2xl relative bg-cobble-950/80 border-2 border-yellow-500/50 rounded-2xl p-4 md:p-6 backdrop-blur-md">
                  <StarterShinyDraw
                    starter={activeSpinWinnerDef}
                    trainer={activeSpinTrainer}
                    onComplete={handleShinyDrawComplete}
                  />
                </div>
              )}

              {/* Stage 3: Tension / Status Subtitle OR Winner Showcase */}
              <div className="mt-5 text-center flex flex-col items-center w-full">
                {activeSpinShinyStage === 'showcase' && activeSpinFinished && activeSpinWinnerDef ? (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 15 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ type: 'spring', damping: 20 }}
                    className={cn(
                      "w-full max-w-md bg-gradient-to-b from-cobble-900 via-cobble-900 to-cobble-950 border-2 rounded-3xl p-5 sm:p-6 flex flex-col items-center relative overflow-hidden select-none",
                      activeSpinIsShiny 
                        ? "border-yellow-400 shadow-[0_0_60px_rgba(250,204,21,0.45)] ring-2 ring-yellow-400/40" 
                        : "border-cobble-700/80 shadow-[0_0_50px_rgba(0,0,0,0.6)]"
                    )}
                  >
                    {/* Radial glow background */}
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-yellow-500/15 via-transparent to-transparent pointer-events-none" />

                    {/* Top Bar inside Card: Dex ID, Shiny Badge, Trainer Pill */}
                    <div className="w-full flex items-center justify-between gap-2 mb-3 pb-3 border-b border-cobble-800/80 z-10">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-cobble-400 bg-cobble-950/80 px-2.5 py-1 rounded-md border border-cobble-800 shadow-inner">
                          #{String(activeSpinWinnerDef.id).padStart(3, '0')}
                        </span>
                        {activeSpinIsShiny && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-gradient-to-r from-yellow-400 to-amber-500 text-cobble-950 shadow-sm animate-pulse">
                            <Sparkles className="w-3.5 h-3.5 fill-cobble-950" />
                            SHINY
                          </span>
                        )}
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cobble-950/80 border border-yellow-500/40 text-yellow-300 text-xs font-black shadow-sm">
                        <Crown className="w-3.5 h-3.5 text-yellow-400" />
                        <span className="truncate max-w-[140px]">{activeSpinTrainer}</span>
                      </div>
                    </div>

                    {/* 3D Floating Pedestal & Sprite */}
                    <div className="relative my-2 sm:my-3 flex flex-col items-center justify-center z-10">
                      <div className={cn(
                        "absolute w-36 h-36 rounded-full blur-2xl pointer-events-none",
                        activeSpinIsShiny ? "bg-yellow-400/30 scale-125" : "bg-cobble-600/20"
                      )} />

                      <motion.div
                        animate={{ y: [-4, 6, -4] }}
                        transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                        className="relative z-10 flex items-center justify-center"
                      >
                        <img
                          src={getStarterSpriteUrl(activeSpinWinnerDef.id, activeSpinIsShiny)}
                          alt={activeSpinWinnerDef.name}
                          className={cn(
                            "w-36 h-36 sm:w-44 sm:h-44 object-contain transition-all",
                            activeSpinIsShiny 
                              ? "filter drop-shadow-[0_0_22px_rgba(250,204,21,0.85)]" 
                              : "filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)]"
                          )}
                        />
                      </motion.div>

                      {/* Pedestal disk under the Pokémon */}
                      <div className="w-44 sm:w-52 h-7 -mt-3 rounded-[100%] bg-gradient-to-r from-transparent via-cobble-600/30 to-transparent border border-cobble-700/50 shadow-lg flex items-center justify-center">
                        <div className="w-32 sm:w-40 h-4 rounded-[100%] bg-cobble-950/90 border border-cobble-700/30" />
                      </div>
                    </div>

                    {/* Pokémon Name & Details */}
                    <div className="text-center z-10 mb-2">
                      <h3 className="text-2xl sm:text-3xl font-black text-white tracking-wide uppercase drop-shadow flex items-center justify-center gap-2">
                        <span>{activeSpinWinnerDef.name}</span>
                        {activeSpinIsShiny && <span className="text-yellow-400 text-xl">✨</span>}
                      </h3>

                      <div className="flex items-center gap-2 mt-2 flex-wrap justify-center">
                        <span className={cn(
                          "px-3 py-1 rounded-md text-xs font-black uppercase tracking-wider border shadow-sm",
                          activeSpinWinnerDef.type === 'fire' ? "bg-orange-950/90 text-orange-300 border-orange-500/60" :
                          activeSpinWinnerDef.type === 'water' ? "bg-cyan-950/90 text-cyan-300 border-cyan-500/60" :
                          "bg-emerald-950/90 text-emerald-300 border-emerald-500/60"
                        )}>
                          {activeSpinWinnerDef.type === 'fire' ? '🔥 Tipo Fogo' : activeSpinWinnerDef.type === 'water' ? '💧 Tipo Água' : '🌿 Tipo Planta'}
                        </span>

                        <span className="text-xs text-cobble-300 font-bold bg-cobble-950/80 px-2.5 py-1 rounded-md border border-cobble-800">
                          {activeSpinWinnerDef.generationName}
                        </span>
                      </div>
                    </div>

                    {/* Audio Play & Mute Controls */}
                    <div className="flex items-center justify-center gap-2 mb-3 z-10">
                      <button
                        type="button"
                        onClick={() => playStarterSound(activeSpinWinnerDef.id)}
                        disabled={voiceMuted}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full border shadow-sm transition-all group",
                          voiceMuted 
                            ? "bg-cobble-800 text-cobble-500 border-cobble-700 cursor-not-allowed opacity-60" 
                            : "bg-cobble-800/90 hover:bg-cobble-800 active:scale-95 text-yellow-300 border-yellow-500/40 cursor-pointer"
                        )}
                        title={voiceMuted ? "Vozes mutadas no momento" : "Ouvir a voz deste inicial"}
                      >
                        <Volume2 className="w-3.5 h-3.5 text-yellow-400 group-hover:scale-110 transition-transform" />
                        <span>Ouvir Voz</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleVoiceMute}
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-full border transition-colors cursor-pointer",
                          voiceMuted
                            ? "bg-red-950/70 text-red-300 border-red-500/50 hover:bg-red-900/70"
                            : "bg-cobble-800/90 text-cobble-400 border-cobble-700 hover:text-white"
                        )}
                        title={voiceMuted ? "Desmutar vozes dos Pokémon" : "Mutar vozes dos Pokémon"}
                      >
                        {voiceMuted ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-red-400" />
                            <span>Mutado</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-cobble-400" />
                            <span>Mutar</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Action Buttons: 2x2 Equal Size Grid */}
                    <div className="grid grid-cols-2 gap-2.5 w-full mt-3 z-10">
                      <Button
                        onClick={handleOpenWinnerDetails}
                        className="w-full h-11 !bg-emerald-600 hover:!bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-xl border border-emerald-500/50 shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <BookOpen className="w-4 h-4 text-emerald-200 shrink-0" />
                        <span className="truncate">Ver Detalhes</span>
                      </Button>

                      <Button
                        onClick={handleCopyStarterDiscordCard}
                        disabled={isGeneratingStarterCard}
                        className={cn(
                          "w-full h-11 font-bold text-xs sm:text-sm rounded-xl border cursor-pointer flex items-center justify-center gap-1.5 transition-all shadow-md",
                          copiedStarterDiscordImage
                            ? "!bg-emerald-600 !border-emerald-500 text-white"
                            : "!bg-cobble-800 hover:!bg-cobble-700 !border-cobble-600 text-yellow-300"
                        )}
                        title="Copiar imagem do card diretamente para a área de transferência"
                      >
                        {isGeneratingStarterCard ? (
                          <>
                            <RefreshCw className="w-4 h-4 text-yellow-400 animate-spin shrink-0" />
                            <span className="truncate">Gerando...</span>
                          </>
                        ) : copiedStarterDiscordImage ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                            <span className="truncate">Card Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-4 h-4 text-yellow-400 shrink-0" />
                            <span className="truncate">Card Discord</span>
                          </>
                        )}
                      </Button>

                      {(() => {
                        const nextPending = orderedDraftParticipants.find(p => !Object.values(claimedStarters).includes(p));
                        return (
                          <Button
                            onClick={handleNextStarterSpin}
                            className="w-full h-11 !bg-blue-600 hover:!bg-blue-500 text-white font-black text-xs sm:text-sm rounded-xl border border-blue-500/50 shadow-md cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <RefreshCw className="w-4 h-4 text-blue-200 shrink-0" />
                            <span className="truncate">{nextPending ? `Girar p/ ${nextPending}` : 'Girar Outro'}</span>
                          </Button>
                        );
                      })()}

                      <Button
                        onClick={handleCloseRoulette}
                        variant="secondary"
                        className="w-full h-11 font-bold text-xs sm:text-sm rounded-xl border !border-cobble-600 !bg-cobble-800 hover:!bg-cobble-700 text-cobble-300 cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <X className="w-4 h-4 text-cobble-400 shrink-0" />
                        <span className="truncate">Fechar</span>
                      </Button>
                    </div>
                  </motion.div>
                ) : activeSpinShinyStage === 'roulette' ? (
                  <>
                    <div className="mt-4">
                      <button
                        onClick={() => {
                          handleStartersRouletteComplete();
                        }}
                        className="text-xs text-cobble-400 hover:text-white transition-colors underline cursor-pointer"
                      >
                        Pular animação
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* RESULTS MODAL OVERLAY */}
      <AnimatePresence>
        {!isDrawing && !isSpinningStarter && results.length > 0 && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-2 sm:p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-cobble-900 border-4 md:border-[6px] border-cobble-700 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col relative rounded-2xl overflow-hidden"
            >
              {/* FIXED MODAL HEADER */}
              <div className="flex items-center justify-between px-5 py-3.5 bg-cobble-800 border-b-4 border-cobble-700 shrink-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-xl">🎉</span>
                  <h3 className="text-lg md:text-xl font-black text-white tracking-wide">
                    Resultado do Sorteio
                  </h3>
                  {(() => {
                    const uniqueTrainers = Array.from(new Set(currentSessionParticipants.filter(Boolean)));
                    if (uniqueTrainers.length === 0) return null;
                    const label = uniqueTrainers.length === 1 ? uniqueTrainers[0] : uniqueTrainers.join(', ');
                    return (
                      <span className="text-xs bg-yellow-500/20 text-yellow-300 font-black px-2.5 py-1 border border-yellow-500/40 rounded-full flex items-center gap-1.5 shadow-sm">
                        <Crown className="w-3.5 h-3.5 text-yellow-400" />
                        <span>Treinador: {label}</span>
                      </span>
                    );
                  })()}
                  <span className="text-xs bg-cobble-900 text-cobble-300 font-bold px-2 py-0.5 border border-cobble-700 rounded-full">
                    {results.length} Pokémon{results.length > 1 ? 's' : ''}
                  </span>
                </div>
                <button
                  onClick={() => setResults([])}
                  className="text-cobble-400 hover:text-white hover:bg-cobble-700/60 p-1.5 rounded-lg transition-colors cursor-pointer"
                  title="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* SCROLLABLE CARDS BODY */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
                {lastDrawConfig && results.length < lastDrawConfig.qty && (
                  <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      Apenas {results.length} de {lastDrawConfig.qty} Pokémon encontrados atendendo às regras de tipo único e filtros selecionados.
                    </span>
                  </div>
                )}
                <div className={cn(
                  "grid gap-3 md:gap-4 justify-center mx-auto",
                  results.length === 1 ? "grid-cols-1 max-w-xs" : 
                  results.length === 2 ? "grid-cols-1 sm:grid-cols-2 max-w-xl" :
                  results.length === 3 ? "grid-cols-1 sm:grid-cols-3 max-w-4xl" :
                  results.length === 4 ? "grid-cols-2 sm:grid-cols-2 md:grid-cols-4 max-w-5xl" :
                  "grid-cols-2 sm:grid-cols-3 md:grid-cols-6 max-w-6xl"
                )}>
                  {results.map((p, idx) => {
                    const owner = currentSessionParticipants[idx] || (participants.length === 1 ? participants[0] : undefined);
                    return (
                      <div key={`${p.id}-${idx}`} className="transform transition-transform hover:scale-[1.02]">
                        <CardReveal 
                          pokemon={p} 
                          idx={idx} 
                          compact={results.length >= 3}
                          participant={owner}
                          availableParticipants={participants}
                          onSelectParticipant={(newOwner) => {
                            const updated = [...currentSessionParticipants];
                            updated[idx] = newOwner;
                            setCurrentSessionParticipants(updated);
                            // Also update claimed starters if in starter draft
                            if (lotteryTab === 'starters') {
                              setClaimedStarters(prev => ({ ...prev, [p.id]: newOwner }));
                            }
                          }}
                          onReroll={() => handleSingleReroll(idx)}
                          isRerolling={rerollingIndex === idx}
                          disabledReroll={rerollingIndex !== null && rerollingIndex !== idx}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* FIXED MODAL FOOTER */}
              <div className="shrink-0 bg-cobble-950/90 border-t-4 border-cobble-700 p-3 md:p-4 flex flex-col items-center gap-2">
                <div className="flex flex-wrap justify-center items-center gap-2 md:gap-3 w-full">
                  
                  {/* 1. Discord Text Share */}
                  <Button 
                    onClick={handleCopyDiscord} 
                    size="sm" 
                    className={cn(
                      "font-bold border-2 text-xs md:text-sm py-2 px-3 md:px-4 text-white shadow-md transition-all active:scale-95",
                      copiedDiscord ? "!bg-green-600 hover:!bg-green-500 !border-green-800" : "!bg-[#5865F2] hover:!bg-[#4752C4] !border-[#3c45a5]"
                    )}
                    title="Copia o texto formatado em Markdown para colar no chat do Discord"
                  >
                    {copiedDiscord ? (
                      <>
                        <Check className="w-4 h-4 mr-1.5 text-green-200" /> 1. Texto Copiado!
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 mr-1.5" /> 1. Copiar Texto Discord
                      </>
                    )}
                  </Button>

                  {/* 2. Discord Image Card Share */}
                  <Button 
                    onClick={handleCopyImageDiscord} 
                    disabled={isGeneratingImage}
                    size="sm" 
                    className={cn(
                      "font-bold border-2 text-xs md:text-sm py-2 px-3 md:px-4 text-white shadow-md transition-all active:scale-95",
                      copiedImage ? "!bg-green-600 hover:!bg-green-500 !border-green-800" : "!bg-emerald-600 hover:!bg-emerald-500 !border-emerald-800"
                    )}
                    title="Copia a imagem do card para colar no Discord (Ctrl+V) ou baixar"
                  >
                    {isGeneratingImage ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-1.5 animate-spin text-white" /> Gerando Imagem...
                      </>
                    ) : copiedImage ? (
                      <>
                        <Check className="w-4 h-4 mr-1.5 text-green-200" /> 2. Imagem Copiada!
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-4 h-4 mr-1.5" /> 2. Copiar Card Imagem
                      </>
                    )}
                  </Button>

                  {/* 3. Re-spin */}
                  <Button 
                    onClick={() => { 
                      setResults([]); 
                      if (lastDrawConfig) {
                        handleDraw(lastDrawConfig.qty, lastDrawConfig.filters, lastDrawConfig.owner);
                      } else {
                        handleDraw();
                      }
                    }} 
                    size="sm" 
                    className="font-bold border-2 !bg-blue-600 hover:!bg-blue-500 !border-blue-800 text-xs md:text-sm py-2 px-3 md:px-4"
                  >
                    <RefreshCw className="w-4 h-4 mr-1.5" /> Girar de Novo
                  </Button>

                  {/* 4. Close Modal */}
                  <Button 
                    onClick={() => { setResults([]); }} 
                    size="sm" 
                    variant="secondary"
                    className="font-bold border-2 text-xs md:text-sm py-2 px-3 md:px-4 hover:bg-cobble-600"
                  >
                    <X className="w-4 h-4 mr-1.5" /> Fechar
                  </Button>
                </div>

                {/* Subtitle / Tip on sending together in Discord */}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* STYLIZED RESET STARTERS CONFIRMATION MODAL */}
      <AnimatePresence>
        {showResetStartersConfirm && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: 'spring', damping: 20 }}
              className="bg-cobble-900 border-4 border-red-500 rounded-2xl p-6 sm:p-7 max-w-md w-full shadow-[0_0_50px_rgba(239,68,68,0.4)] relative overflow-hidden text-center"
            >
              {/* Top gradient accent line */}
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-600 via-amber-400 to-red-600" />

              {/* Warning Icon with red glow aura */}
              <div className="relative mb-3 flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-red-500/20 border-2 border-red-500/40 flex items-center justify-center shadow-inner">
                  <AlertTriangle className="w-8 h-8 text-red-400 animate-pulse" />
                </div>
              </div>

              {/* Title */}
              <h3 className="text-xl sm:text-2xl font-black text-white tracking-wide mb-1.5">
                Reiniciar Pool dos Iniciais?
              </h3>

              {/* Subtitle / Explanation */}
              <p className="text-cobble-300 text-xs sm:text-sm mb-4 leading-relaxed font-medium">
                Tem certeza que deseja zerar o sorteio dos 27 iniciais? Todos os Pokémon sorteados voltarão a ficar disponíveis no pote para novos sorteios.
              </p>

              {/* Stat box */}
              {Object.keys(claimedStarters).length > 0 && (
                <div className="bg-red-950/50 border border-red-500/40 rounded-xl p-2.5 mb-5 text-xs text-red-300 font-bold flex items-center justify-center gap-2">
                  <span>⚠️</span>
                  <span>
                    <strong className="text-white font-black">{Object.keys(claimedStarters).length}</strong> inicial(is) sorteado(s) voltarão ao pote!
                  </span>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 w-full">
                <Button
                  onClick={() => setShowResetStartersConfirm(false)}
                  variant="secondary"
                  className="flex-1 py-3 font-bold text-xs sm:text-sm border border-cobble-600 hover:bg-cobble-700 text-cobble-200 cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={confirmResetStarters}
                  className="flex-1 py-3 font-black text-xs sm:text-sm !bg-gradient-to-r !from-red-600 !to-red-700 hover:!from-red-500 hover:!to-red-600 text-white border-2 border-red-500 shadow-lg cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" />
                  Sim, Reiniciar!
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TRAINER ORDER WHEEL MODAL (Spin The Wheel) */}
      <TrainerWheelModal
        isOpen={isTrainerWheelOpen}
        onClose={() => setIsTrainerWheelOpen(false)}
        participants={participants}
        onUpdateParticipants={(newParticipants) => setRawParticipants(newParticipants)}
        draftOrder={draftOrder}
        onUpdateDraftOrder={setDraftOrder}
        claimedStarters={claimedStarters}
        onSelectTrainerForStarterDraw={(trainer) => {
          setSelectedTrainer(trainer);
          setTimeout(() => {
            handleDrawStarter(trainer);
          }, 300);
        }}
      />
    </div>
  );
}
