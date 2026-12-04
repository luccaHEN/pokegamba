import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type {
  BattlePokemon,
  TurnAction,
  TurnLog,
  AttackAnimationEvent,
  ChatMessage,
  StatusCondition,
  StatStages,
} from '../../types/battle';
import { PokemonTypeBadge } from '../pokemon/PokemonTypeBadge';
import { Button } from '../ui/Button';
import {
  RefreshCw,
  Trophy,
  Skull,
  ArrowRightLeft,
  Swords,
  MessageSquare,
  ScrollText,
  Send,
  Flag,
  LogOut,
  Zap,
  X,
  Clock
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { getTypeEffectiveness } from '../../utils/battleEngine';
import { AttackVFX } from './AttackVFX';

const STATUS_BADGES: Record<StatusCondition, { label: string; title: string; className: string }> = {
  burn: { label: 'BRN', title: 'Queimado (-50% Ataque Físico, dano por turno)', className: 'bg-orange-500/20 text-orange-300 border-orange-500/50' },
  paralysis: { label: 'PAR', title: 'Paralisado (-50% Velocidade, 25% de falhar)', className: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50' },
  poison: { label: 'PSN', title: 'Envenenado (dano por turno)', className: 'bg-purple-500/20 text-purple-300 border-purple-500/50' },
  toxic: { label: 'TOX', title: 'Envenenado Grave (dano crescente)', className: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/50' },
  sleep: { label: 'SLP', title: 'Dormindo (não pode atacar)', className: 'bg-slate-500/25 text-slate-200 border-slate-400/50' },
  freeze: { label: 'FRZ', title: 'Congelado (não pode atacar)', className: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50' },
};

const STAT_SHORT: Record<keyof StatStages, string> = {
  attack: 'ATK',
  defense: 'DEF',
  spAttack: 'SPA',
  spDefense: 'SPD',
  speed: 'SPE',
};

function BattleSpriteImg({
  pokemon,
  side,
  className,
}: {
  pokemon?: BattlePokemon;
  side: 'front' | 'back';
  className?: string;
}) {
  const candidates = pokemon
    ? (
        side === 'front'
          ? [pokemon.sprites.showdownFront, pokemon.sprites.front, pokemon.sprites.artwork]
          : [
              pokemon.sprites.showdownBack,
              pokemon.sprites.back,
              pokemon.sprites.showdownFront,
              pokemon.sprites.front,
              pokemon.sprites.artwork,
            ]
      ).filter((u): u is string => Boolean(u))
    : [];

  const [fallbackIdx, setFallbackIdx] = useState(0);

  useEffect(() => {
    setFallbackIdx(0);
  }, [pokemon?.id, side]);

  const src = candidates[fallbackIdx];
  if (!pokemon || !src) return null;

  return (
    <img
      src={src}
      alt={pokemon.name}
      onError={() => {
        if (fallbackIdx + 1 < candidates.length) {
          setFallbackIdx((i) => i + 1);
        }
      }}
      className={className}
    />
  );
}

function PokemonStatusPills({ pokemon }: { pokemon?: BattlePokemon }) {
  if (!pokemon) return null;
  const statusInfo = pokemon.status ? STATUS_BADGES[pokemon.status] : null;
  const stageEntries = (Object.entries(pokemon.statStages || {}) as [keyof StatStages, number][]).filter(
    ([, val]) => val !== 0
  );

  if (!statusInfo && stageEntries.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {statusInfo && (
        <span
          title={statusInfo.title}
          className={cn(
            'text-[9px] font-black uppercase px-1.5 py-0.5 rounded border leading-none',
            statusInfo.className
          )}
        >
          {statusInfo.label}
        </span>
      )}
      {stageEntries.map(([stat, val]) => (
        <span
          key={stat}
          className={cn(
            'text-[9px] font-mono font-black px-1.5 py-0.5 rounded border leading-none',
            val > 0
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-red-500/20 text-red-300 border-red-500/40'
          )}
        >
          {val > 0 ? `+${val}` : val} {STAT_SHORT[stat]}
        </span>
      ))}
    </div>
  );
}

interface BattleArenaProps {
  isHost: boolean;
  playerName: string;
  opponentName: string;
  playerTeam: BattlePokemon[];
  opponentTeam: BattlePokemon[];
  playerActiveIndex: number;
  opponentActiveIndex: number;
  logs: TurnLog[];
  isWaitingOpponent: boolean;
  isAnimating: boolean;
  isGameOver: boolean;
  winner: 'player' | 'opponent' | 'draw' | null;
  onSelectAction: (action: TurnAction) => void;
  onRematch: () => void;
  chatMessages: ChatMessage[];
  onSendMessage: (text: string) => void;
  currentAttackEvent?: AttackAnimationEvent | null;
  attackStage?: 'idle' | 'lunge' | 'projectile' | 'impact';
  onSurrender?: () => void;
  onLeaveRoom?: () => void;
  mustChooseSwitch?: boolean;
  opponentMustChooseSwitch?: boolean;
  onForcedSwitch?: (newIndex: number) => void;
  turnTimeLeft?: number | null;
}

const TYPE_THEMES: Record<string, { border: string; bg: string; text: string; glow: string }> = {
  fire: { border: 'border-orange-500/60', bg: 'from-orange-950/70 via-orange-900/25 to-cobble-900/95', text: 'text-orange-400', glow: 'hover:shadow-orange-500/25' },
  water: { border: 'border-blue-500/60', bg: 'from-blue-950/70 via-blue-900/25 to-cobble-900/95', text: 'text-blue-400', glow: 'hover:shadow-blue-500/25' },
  grass: { border: 'border-emerald-500/60', bg: 'from-emerald-950/70 via-emerald-900/25 to-cobble-900/95', text: 'text-emerald-400', glow: 'hover:shadow-emerald-500/25' },
  electric: { border: 'border-yellow-400/60', bg: 'from-yellow-950/70 via-yellow-900/25 to-cobble-900/95', text: 'text-yellow-400', glow: 'hover:shadow-yellow-400/25' },
  ice: { border: 'border-cyan-400/60', bg: 'from-cyan-950/70 via-cyan-900/25 to-cobble-900/95', text: 'text-cyan-300', glow: 'hover:shadow-cyan-400/25' },
  fighting: { border: 'border-red-600/60', bg: 'from-red-950/70 via-red-900/25 to-cobble-900/95', text: 'text-red-400', glow: 'hover:shadow-red-600/25' },
  poison: { border: 'border-purple-500/60', bg: 'from-purple-950/70 via-purple-900/25 to-cobble-900/95', text: 'text-purple-400', glow: 'hover:shadow-purple-500/25' },
  ground: { border: 'border-amber-600/60', bg: 'from-amber-950/70 via-amber-900/25 to-cobble-900/95', text: 'text-amber-400', glow: 'hover:shadow-amber-600/25' },
  flying: { border: 'border-indigo-400/60', bg: 'from-indigo-950/70 via-indigo-900/25 to-cobble-900/95', text: 'text-indigo-300', glow: 'hover:shadow-indigo-400/25' },
  psychic: { border: 'border-pink-500/60', bg: 'from-pink-950/70 via-pink-900/25 to-cobble-900/95', text: 'text-pink-400', glow: 'hover:shadow-pink-500/25' },
  bug: { border: 'border-lime-500/60', bg: 'from-lime-950/70 via-lime-900/25 to-cobble-900/95', text: 'text-lime-400', glow: 'hover:shadow-lime-500/25' },
  rock: { border: 'border-stone-500/60', bg: 'from-stone-900/70 via-stone-850/25 to-cobble-900/95', text: 'text-stone-300', glow: 'hover:shadow-stone-500/25' },
  ghost: { border: 'border-purple-600/60', bg: 'from-purple-950/80 via-indigo-950/25 to-cobble-900/95', text: 'text-purple-300', glow: 'hover:shadow-purple-600/25' },
  dragon: { border: 'border-indigo-600/60', bg: 'from-indigo-950/80 via-blue-950/25 to-cobble-900/95', text: 'text-indigo-400', glow: 'hover:shadow-indigo-600/25' },
  dark: { border: 'border-slate-600/60', bg: 'from-slate-950/80 via-slate-900/25 to-cobble-900/95', text: 'text-slate-300', glow: 'hover:shadow-slate-600/25' },
  steel: { border: 'border-zinc-400/60', bg: 'from-zinc-900/70 via-zinc-800/25 to-cobble-900/95', text: 'text-zinc-300', glow: 'hover:shadow-zinc-400/25' },
  fairy: { border: 'border-pink-400/60', bg: 'from-pink-950/70 via-rose-900/25 to-cobble-900/95', text: 'text-pink-300', glow: 'hover:shadow-pink-400/25' },
  normal: { border: 'border-stone-400/60', bg: 'from-stone-900/60 via-stone-850/25 to-cobble-900/95', text: 'text-stone-300', glow: 'hover:shadow-stone-400/25' },
};

const QUICK_EMOTES = ['Boa jogada! 👍', 'Vou virar isso! 🔥', 'Que ataque! ⚡', 'GG! 🏆'];

export function BattleArena({
  isHost,
  playerName,
  opponentName,
  playerTeam,
  opponentTeam,
  playerActiveIndex,
  opponentActiveIndex,
  logs,
  isWaitingOpponent,
  isAnimating,
  isGameOver,
  winner,
  onSelectAction,
  onRematch,
  chatMessages,
  onSendMessage,
  currentAttackEvent = null,
  attackStage = 'idle',
  onSurrender,
  onLeaveRoom,
  mustChooseSwitch = false,
  opponentMustChooseSwitch = false,
  onForcedSwitch,
  turnTimeLeft = null,
}: BattleArenaProps) {
  const [showSwitchModal, setShowSwitchModal] = useState(false);
  const [showSurrenderModal, setShowSurrenderModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'log' | 'chat'>('log');
  const [inputText, setInputText] = useState('');
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [showMobilePanel, setShowMobilePanel] = useState(false);

  // Floating speech bubbles on the arena
  const [floatingChat, setFloatingChat] = useState<{ text: string; sender: 'player' | 'opponent' } | null>(null);

  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  const activePlayerPoke = playerTeam[playerActiveIndex] || playerTeam[0];
  const activeOpponentPoke = opponentTeam[opponentActiveIndex] || opponentTeam[0];

  const isPlayerFainted = !activePlayerPoke || activePlayerPoke.currentHp <= 0 || activePlayerPoke.fainted;
  const isOpponentFainted = !activeOpponentPoke || activeOpponentPoke.currentHp <= 0 || activeOpponentPoke.fainted;

  const isPlayerAttacker = currentAttackEvent
    ? isHost
      ? currentAttackEvent.attackerRole === 'host'
      : currentAttackEvent.attackerRole === 'guest'
    : false;

  const isOpponentAttacker = currentAttackEvent ? !isPlayerAttacker : false;

  // Auto-scroll logs INSIDE container only
  useEffect(() => {
    if (activeTab === 'log' && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs.length, activeTab]);

  // Handle new chat messages
  useEffect(() => {
    if (chatMessages.length > 0) {
      const lastMsg = chatMessages[chatMessages.length - 1];
      setFloatingChat({
        text: lastMsg.text,
        sender: lastMsg.isMe ? 'player' : 'opponent',
      });

      const timer = setTimeout(() => {
        setFloatingChat(null);
      }, 4000);

      if (activeTab !== 'chat' && !lastMsg.isMe) {
        setUnreadChatCount((prev) => prev + 1);
      }

      if (activeTab === 'chat' && chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }

      return () => clearTimeout(timer);
    }
  }, [chatMessages.length]);

  const handleTabChange = (tab: 'log' | 'chat') => {
    setActiveTab(tab);
    setTimeout(() => {
      if (tab === 'chat' && chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        setUnreadChatCount(0);
      } else if (tab === 'log' && logContainerRef.current) {
        logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
      }
    }, 50);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickEmote = (text: string) => {
    onSendMessage(text);
  };

  const getHpPercent = (poke?: BattlePokemon) => {
    if (!poke || poke.maxHp <= 0 || poke.currentHp <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((poke.currentHp / poke.maxHp) * 100)));
  };

  const getHpBarColor = (percent: number) => {
    if (percent > 50) return 'from-emerald-500 to-green-400';
    if (percent > 20) return 'from-yellow-500 to-amber-400';
    return 'from-red-600 to-rose-500';
  };

  const handleMoveClick = (moveIndex: number) => {
    if (isWaitingOpponent || isAnimating || isGameOver) return;
    onSelectAction({ type: 'MOVE', moveIndex });
  };

  const handleStruggleClick = () => {
    if (isWaitingOpponent || isAnimating || isGameOver) return;
    onSelectAction({ type: 'STRUGGLE' });
  };

  const hasAnyPp = activePlayerPoke?.moves.some((m) => (m.pp ?? 0) > 0) ?? false;

  const handleSwitchClick = (newIndex: number) => {
    if (isWaitingOpponent || isAnimating || isGameOver) return;
    if (newIndex === playerActiveIndex) return;
    if (playerTeam[newIndex].fainted || playerTeam[newIndex].currentHp <= 0) return;

    setShowSwitchModal(false);
    onSelectAction({ type: 'SWITCH', pokemonIndex: newIndex });
  };

  const healthyPartyCount = playerTeam.filter((p) => p.currentHp > 0 && !p.fainted).length;

  return (
    <div className="w-full h-full flex flex-col justify-between overflow-hidden select-none text-slate-100">
      {/* 1. TOP HUD / STATUS BAR (Compact 38px, no scroll) */}
      <div className="shrink-0 h-10 px-3 bg-cobble-900/90 border-b border-cobble-700/80 flex items-center justify-between gap-2 shadow-md backdrop-blur-md">
        {/* Left: Live Match Details */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="text-xs font-black uppercase tracking-wider text-white truncate">
            Arena 1v1
          </span>
          <span className="text-cobble-400 text-xs hidden sm:inline">•</span>
          <div className="flex items-center gap-1.5 text-xs text-cobble-300 truncate">
            <span className="text-white font-bold">{playerName}</span>
            <span className="text-amber-400 font-black italic">VS</span>
            <span className="text-white font-bold">{opponentName}</span>
          </div>
        </div>

        {/* Center: Live Action State Indicator */}
        <div className="hidden md:flex items-center">
          {isGameOver ? (
            <div className="px-3 py-0.5 rounded-full bg-yellow-500/20 border border-yellow-400/40 text-yellow-300 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-yellow-400" />
              <span>Batalha Encerrada</span>
            </div>
          ) : isWaitingOpponent ? (
            <div className="px-3 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1.5 animate-pulse">
              <RefreshCw className="w-3 h-3 animate-spin text-amber-400" />
              <span>Aguardando oponente...</span>
            </div>
          ) : isAnimating ? (
            <div className="px-3 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[11px] font-bold flex items-center gap-1.5">
              <Zap className="w-3 h-3 text-cyan-400 animate-bounce" />
              <span>Executando ataque!</span>
            </div>
          ) : (
            <div className="px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5">
              <Swords className="w-3 h-3 text-emerald-400" />
              <span>Sua vez de agir! Escolha um golpe</span>
            </div>
          )}
        </div>

        {/* Right: Actions (Timer, Surrender, Sair, Mobile Log/Chat Toggle) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {turnTimeLeft !== null && !isGameOver && (
            <div
              className={cn(
                'px-2 py-0.5 rounded-lg border font-mono text-[11px] font-black flex items-center gap-1',
                turnTimeLeft <= 10
                  ? 'bg-red-500/20 border-red-500/60 text-red-300 animate-pulse'
                  : 'bg-cobble-800/90 border-cobble-600 text-cobble-200'
              )}
              title="Tempo restante do turno"
            >
              <Clock className="w-3 h-3" />
              <span>{turnTimeLeft}s</span>
            </div>
          )}
          {/* Mobile Log & Chat Button */}
          <button
            onClick={() => setShowMobilePanel(!showMobilePanel)}
            className="lg:hidden p-1.5 rounded-lg bg-cobble-800 text-cobble-200 hover:text-white border border-cobble-700 relative text-xs flex items-center gap-1"
            title="Abrir Chat e Log"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold">Chat</span>
            {unreadChatCount > 0 && (
              <span className="w-3.5 h-3.5 rounded-full bg-red-500 text-white text-[8px] flex items-center justify-center font-black">
                {unreadChatCount}
              </span>
            )}
          </button>

          {!isGameOver && onSurrender && (
            <button
              onClick={() => setShowSurrenderModal(true)}
              disabled={isWaitingOpponent || isAnimating}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-red-400 hover:text-white bg-red-950/40 hover:bg-red-900/60 border border-red-500/30 flex items-center gap-1 transition-all disabled:opacity-40"
              title="Desistir da partida"
            >
              <Flag className="w-3 h-3" />
              <span className="hidden sm:inline">Desistir</span>
            </button>
          )}

          {onLeaveRoom && (
            <button
              onClick={onLeaveRoom}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-cobble-300 hover:text-white bg-cobble-800 hover:bg-cobble-700 border border-cobble-600 flex items-center gap-1 transition-all"
              title="Voltar ao saguão"
            >
              <LogOut className="w-3 h-3" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. MAIN BATTLE ARENA BODY (Zero page scrolling, full dynamic flex-1) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2 p-1.5 sm:p-2.5 relative">
        {/* LEFT / CENTER: Stadium Viewport + Command Dock (Moves) */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col justify-between h-full min-h-0 space-y-1.5 sm:space-y-2">
          
          {/* THE STADIUM CANVAS (Classic Pokémon Battle Scene with campodebatalha.png) */}
          <div className="flex-1 min-h-0 relative rounded-2xl overflow-hidden border-2 border-cobble-700/80 shadow-2xl select-none">
            {/* 1. Background Artwork from public/campodebatalha.png */}
            <img
              src="/campodebatalha.png"
              alt="Campo de Batalha"
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
            />

            {/* 2. Soft Atmospheric Vignette (preserves high contrast for HUD and sprites) */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/15 pointer-events-none" />

            {/* Attack VFX layer */}
            <AttackVFX
              event={currentAttackEvent}
              stage={attackStage}
              isPlayerAttacker={isPlayerAttacker}
            />

            {/* Floating Speech Bubbles (Live Chat) */}
            <AnimatePresence>
              {floatingChat && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.85 }}
                  className={cn(
                    'absolute z-40 max-w-[200px] sm:max-w-xs p-2 rounded-2xl shadow-2xl text-xs font-bold backdrop-blur-md border pointer-events-none',
                    floatingChat.sender === 'player'
                      ? 'bottom-24 left-6 sm:left-14 bg-blue-600/95 text-white border-blue-400 rounded-bl-none shadow-blue-500/20'
                      : 'top-20 right-6 sm:right-16 bg-cobble-900/95 text-white border-cobble-500 rounded-tr-none shadow-black/50'
                  )}
                >
                  <div className="text-[9px] uppercase font-black tracking-wider text-cobble-300">
                    {floatingChat.sender === 'player' ? 'Você' : opponentName}:
                  </div>
                  <div className="break-words leading-tight">{floatingChat.text}</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* --- OPPONENT FLOATING HUD CARD (Top-Left) --- */}
            <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-30 bg-cobble-900/90 border border-cobble-600/90 rounded-2xl p-2.5 sm:p-3.5 shadow-2xl backdrop-blur-md min-w-[190px] sm:min-w-[250px] md:min-w-[270px]">
              <div className="flex items-center justify-between mb-1 sm:mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm sm:text-base font-black text-white capitalize truncate">
                    {activeOpponentPoke?.name}
                  </span>
                  {isOpponentFainted && (
                    <span className="text-[10px] font-black text-red-400 uppercase bg-red-950 px-2 py-0.5 rounded border border-red-500/40 flex items-center gap-1">
                      <Skull className="w-3 h-3 text-red-400" />
                      Nocaute
                    </span>
                  )}
                </div>
                <span className="text-xs sm:text-sm font-black text-yellow-400 font-mono shrink-0 ml-1.5">
                  Nv. {activeOpponentPoke?.level}
                </span>
              </div>

              <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                <div className="flex gap-1">
                  {activeOpponentPoke?.types.map((t) => (
                    <PokemonTypeBadge key={t} type={t} className="text-[9px] sm:text-[10px] px-2 py-0.5" />
                  ))}
                </div>

                {/* Opponent remaining party Pokéballs */}
                <div className="flex gap-1 items-center">
                  {opponentTeam.map((p, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/60 shadow-sm transition-all',
                        p.currentHp <= 0 ? 'bg-cobble-600 opacity-30' : 'bg-red-500 ring-1 ring-red-400/60'
                      )}
                      title={`${p.name} (${p.currentHp > 0 ? `${p.currentHp}/${p.maxHp} HP` : 'Nocauteado'})`}
                    />
                  ))}
                </div>
              </div>

              {/* HP Bar */}
              <div className="space-y-1">
                <div className="w-full h-2.5 sm:h-3 bg-cobble-950 rounded-full overflow-hidden p-0.5 border border-cobble-700 shadow-inner">
                  <motion.div
                    className={cn('h-full rounded-full bg-gradient-to-r transition-all', getHpBarColor(getHpPercent(activeOpponentPoke)))}
                    initial={{ width: '100%' }}
                    animate={{ width: `${getHpPercent(activeOpponentPoke)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <div className="flex justify-between text-[10px] sm:text-xs text-cobble-200 font-mono font-bold">
                  <span className="text-yellow-400/90 font-black">HP</span>
                  <span>
                    {Math.max(0, activeOpponentPoke?.currentHp || 0)} / {activeOpponentPoke?.maxHp}
                  </span>
                </div>
              </div>
              <PokemonStatusPills pokemon={activeOpponentPoke} />
            </div>

            {/* --- OPPONENT STAGE (Top-Right): Centered at 74% X, 27% Y --- */}
            <div className="absolute top-[16%] sm:top-[15%] left-[72%] sm:left-[74%] -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
              {/* Defeat Badge */}
              <AnimatePresence>
                {isOpponentFainted && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.3 }}
                    className="absolute -top-7 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-950/95 border-2 border-red-500 text-red-200 text-[11px] font-black tracking-wider uppercase shadow-2xl pointer-events-none whitespace-nowrap"
                  >
                    <Skull className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                    <span>Derrotado!</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Animated Sprite */}
              <motion.div
                key={`opp-${opponentActiveIndex}-${activeOpponentPoke?.id ?? 'none'}`}
                initial={{ opacity: 0, scale: 0.85, y: -12 }}
                animate={
                  isOpponentFainted
                    ? { y: 35, opacity: 0, rotate: 8, scale: 0.85 }
                    : isOpponentAttacker && attackStage === 'lunge'
                    ? { x: -24, y: 10, scale: 1.08, opacity: 1, rotate: 0 }
                    : { x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }
                }
                transition={{
                  duration: isOpponentFainted
                    ? 1.2
                    : isOpponentAttacker && attackStage === 'lunge'
                    ? 0.25
                    : 0.3,
                  ease: isOpponentFainted ? 'easeOut' : 'easeInOut',
                }}
                className="relative z-20 w-32 h-32 sm:w-40 sm:h-40 md:w-44 md:h-44 flex items-end justify-center"
              >
                <div
                  className={cn(
                    'w-full h-full flex items-end justify-center',
                    !isOpponentFainted &&
                      isPlayerAttacker &&
                      attackStage === 'impact' &&
                      !currentAttackEvent?.missed &&
                      currentAttackEvent?.damageClass !== 'status'
                      ? 'pokemon-hit-shake'
                      : !isOpponentFainted && attackStage === 'idle' && 'pokemon-idle-bob'
                  )}
                >
                  <BattleSpriteImg
                    pokemon={activeOpponentPoke}
                    side="front"
                    className="max-h-full max-w-full object-contain relative select-none pointer-events-none origin-bottom"
                  />
                </div>
              </motion.div>
            </div>

            {/* --- PLAYER STAGE (Bottom-Left): Centered at 24% X, 70% Y --- */}
            <div className="absolute bottom-[8%] sm:bottom-[10%] left-[22%] sm:left-[24%] -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
              {/* Defeat Badge */}
              <AnimatePresence>
                {isPlayerFainted && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.3 }}
                    className="absolute -top-7 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-950/95 border-2 border-red-500 text-red-200 text-[11px] font-black tracking-wider uppercase shadow-2xl pointer-events-none whitespace-nowrap"
                  >
                    <Skull className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                    <span>Derrotado!</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Animated Sprite (Backsprite, larger perspective) */}
              <motion.div
                key={`plr-${playerActiveIndex}-${activePlayerPoke?.id ?? 'none'}`}
                initial={{ opacity: 0, scale: 0.85, y: 12 }}
                animate={
                  isPlayerFainted
                    ? { y: 40, opacity: 0, rotate: -8, scale: 0.85 }
                    : isPlayerAttacker && attackStage === 'lunge'
                    ? { x: 24, y: -10, scale: 1.08, opacity: 1, rotate: 0 }
                    : { x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }
                }
                transition={{
                  duration: isPlayerFainted
                    ? 1.2
                    : isPlayerAttacker && attackStage === 'lunge'
                    ? 0.25
                    : 0.3,
                  ease: isPlayerFainted ? 'easeOut' : 'easeInOut',
                }}
                className="relative z-20 w-40 h-40 sm:w-52 sm:h-52 md:w-60 md:h-60 flex items-end justify-center"
              >
                <div
                  className={cn(
                    'w-full h-full flex items-end justify-center',
                    !isPlayerFainted &&
                      isOpponentAttacker &&
                      attackStage === 'impact' &&
                      !currentAttackEvent?.missed &&
                      currentAttackEvent?.damageClass !== 'status'
                      ? 'pokemon-hit-shake'
                      : !isPlayerFainted && attackStage === 'idle' && 'pokemon-idle-bob'
                  )}
                >
                  <BattleSpriteImg
                    pokemon={activePlayerPoke}
                    side="back"
                    className="max-h-full max-w-full object-contain relative scale-110 sm:scale-125 md:scale-135 origin-bottom select-none pointer-events-none"
                  />
                </div>
              </motion.div>
            </div>

            {/* --- PLAYER FLOATING HUD CARD (Bottom-Right) --- */}
            <div className="absolute bottom-2.5 right-2.5 sm:bottom-3.5 sm:right-3.5 z-30 bg-cobble-900/90 border border-cobble-600/90 rounded-2xl p-2.5 sm:p-3.5 shadow-2xl backdrop-blur-md min-w-[190px] sm:min-w-[250px] md:min-w-[270px]">
              <div className="flex items-center justify-between mb-1 sm:mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm sm:text-base font-black text-white capitalize truncate">
                    {activePlayerPoke?.name}
                  </span>
                  <span className="text-[10px] sm:text-xs text-cobble-400 font-bold uppercase truncate">
                    ({playerName})
                  </span>
                  {isPlayerFainted && (
                    <span className="text-[10px] font-black text-red-400 uppercase bg-red-950 px-2 py-0.5 rounded border border-red-500/40 flex items-center gap-1">
                      <Skull className="w-3 h-3 text-red-400" />
                      Nocaute
                    </span>
                  )}
                </div>
                <span className="text-xs sm:text-sm font-black text-yellow-400 font-mono shrink-0 ml-1.5">
                  Nv. {activePlayerPoke?.level}
                </span>
              </div>

              <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                <div className="flex gap-1">
                  {activePlayerPoke?.types.map((t) => (
                    <PokemonTypeBadge key={t} type={t} className="text-[9px] sm:text-[10px] px-2 py-0.5" />
                  ))}
                </div>

                {/* Player remaining party Pokéballs */}
                <div className="flex gap-1 items-center">
                  {playerTeam.map((p, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/60 shadow-sm transition-all',
                        p.currentHp <= 0 ? 'bg-cobble-600 opacity-30' : 'bg-emerald-500 ring-1 ring-emerald-400/60'
                      )}
                      title={`${p.name} (${p.currentHp > 0 ? `${p.currentHp}/${p.maxHp} HP` : 'Nocauteado'})`}
                    />
                  ))}
                </div>
              </div>

              {/* HP Bar */}
              <div className="space-y-1">
                <div className="w-full h-2.5 sm:h-3 bg-cobble-950 rounded-full overflow-hidden p-0.5 border border-cobble-700 shadow-inner">
                  <motion.div
                    className={cn('h-full rounded-full bg-gradient-to-r transition-all', getHpBarColor(getHpPercent(activePlayerPoke)))}
                    initial={{ width: '100%' }}
                    animate={{ width: `${getHpPercent(activePlayerPoke)}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <div className="flex justify-between text-[10px] sm:text-xs text-cobble-200 font-mono font-bold">
                  <span className="text-yellow-400/90 font-black">HP</span>
                  <span>
                    {Math.max(0, activePlayerPoke?.currentHp || 0)} / {activePlayerPoke?.maxHp} ({getHpPercent(activePlayerPoke)}%)
                  </span>
                </div>
              </div>
              <PokemonStatusPills pokemon={activePlayerPoke} />
            </div>
          </div>

          {/* INTEGRATED COMMAND DOCK (Moves & Switch Buttons - Compact Height, Zero Page Scroll) */}
          <div className="shrink-0 h-[88px] sm:h-[96px] bg-cobble-900/90 border border-cobble-700/80 rounded-2xl p-2 shadow-xl backdrop-blur-md flex items-center justify-between">
            {isGameOver ? (
              <div className="w-full flex items-center justify-between px-3 gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-yellow-500/20 text-yellow-400">
                    {winner === 'player' ? (
                      <Trophy className="w-6 h-6 text-yellow-400" />
                    ) : winner === 'draw' ? (
                      <Swords className="w-6 h-6 text-amber-400" />
                    ) : (
                      <Skull className="w-6 h-6 text-red-400" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm sm:text-base font-black text-white">
                      {winner === 'player'
                        ? 'Vitória! Você venceu a batalha!'
                        : winner === 'draw'
                        ? 'Empate técnico!'
                        : 'Fim de Batalha! Oponente venceu.'}
                    </h4>
                    <p className="text-[11px] text-cobble-400">Partida finalizada com honra de treinador.</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={onRematch}
                    className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 font-black px-4 py-2 rounded-xl text-white shadow-lg text-xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    Revanche
                  </Button>
                  {onLeaveRoom && (
                    <Button
                      onClick={onLeaveRoom}
                      variant="secondary"
                      className="border-cobble-600 bg-cobble-800 hover:bg-cobble-700 text-white font-black px-3.5 py-2 rounded-xl text-xs"
                    >
                      <LogOut className="w-3.5 h-3.5 mr-1" />
                      Sair
                    </Button>
                  )}
                </div>
              </div>
            ) : opponentMustChooseSwitch && !mustChooseSwitch ? (
              <div className="w-full flex items-center justify-center gap-2.5 text-xs text-yellow-300 font-bold animate-pulse">
                <RefreshCw className="w-4 h-4 animate-spin text-yellow-400" />
                <span>Aguardando {opponentName} selecionar o próximo Pokémon...</span>
              </div>
            ) : (
              <div className="w-full h-full grid grid-cols-12 gap-1.5 sm:gap-2 items-stretch">
                {/* 4 Pokémon Attack Move Buttons (Spans 10 cols) */}
                <div className="col-span-9 sm:col-span-10 grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 h-full">
                  {!hasAnyPp && activePlayerPoke && activePlayerPoke.currentHp > 0 ? (
                    <button
                      disabled={isWaitingOpponent || isAnimating}
                      onClick={handleStruggleClick}
                      className={cn(
                        'col-span-2 sm:col-span-4 p-2 rounded-xl border border-red-500/60 bg-gradient-to-br from-red-950/70 via-red-900/25 to-cobble-900/95 flex items-center justify-between text-left transition-all duration-150',
                        isWaitingOpponent || isAnimating
                          ? 'opacity-50 cursor-not-allowed'
                          : 'hover:scale-[1.01] active:scale-95 shadow-md hover:shadow-red-500/25'
                      )}
                    >
                      <div>
                        <div className="text-sm font-black text-red-300">Struggle (Sem PP)</div>
                        <div className="text-[10px] text-cobble-300">Ataque de emergência • Causa 25% de recuo</div>
                      </div>
                      <span className="text-xs font-mono font-bold text-red-400">Pod: 50</span>
                    </button>
                  ) : (
                    activePlayerPoke?.moves.map((move, index) => {
                      const isOutOfPp = (move.pp ?? 0) <= 0;
                      const isDisabled = isWaitingOpponent || isAnimating || activePlayerPoke.currentHp <= 0 || isOutOfPp;
                      const theme = TYPE_THEMES[move.type.toLowerCase()] || TYPE_THEMES.normal;
                      const eff =
                        activeOpponentPoke && move.damageClass !== 'status'
                          ? getTypeEffectiveness(move.type, activeOpponentPoke.types)
                          : 1;

                      return (
                        <button
                          key={move.id}
                          disabled={isDisabled}
                          onClick={() => handleMoveClick(index)}
                          className={cn(
                            'p-1.5 sm:p-2 rounded-xl border flex flex-col justify-between text-left transition-all duration-150 relative overflow-hidden group select-none',
                            theme.border,
                            isDisabled
                              ? 'bg-cobble-950/60 border-cobble-800 text-cobble-600 cursor-not-allowed opacity-50'
                              : cn('bg-gradient-to-br', theme.bg, theme.glow, 'hover:scale-[1.02] active:scale-95 shadow-md')
                          )}
                          title={`${move.name} (${move.type.toUpperCase()}) • Poder: ${move.power || '-'} • Prec: ${move.accuracy || '-'}%`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className={cn(
                              'text-xs sm:text-[13px] font-black capitalize truncate pr-1 group-hover:text-white transition-colors',
                              isDisabled ? 'text-cobble-500' : theme.text
                            )}>
                              {move.name}
                            </span>
                            <PokemonTypeBadge type={move.type} className="text-[8px] px-1 py-0 shrink-0" />
                          </div>

                          <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-cobble-300 font-mono w-full">
                            <span className="flex items-center gap-1">
                              <span>
                                {move.damageClass === 'status'
                                  ? move.description || 'Status'
                                  : `Pod: ${move.power || '-'}`}
                              </span>
                              {eff !== 1 && (
                                <span
                                  className={cn(
                                    'px-1 rounded font-black text-[8px] leading-tight',
                                    eff > 1
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : eff === 0
                                      ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  )}
                                >
                                  {eff}x
                                </span>
                              )}
                            </span>
                            <span className={cn('font-bold', isOutOfPp ? 'text-red-400 font-black' : 'text-cobble-300')}>
                              PP: {move.pp}/{move.maxPp}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Tactical Switch Button (Spans 3 cols on mobile, 2 cols on desktop) */}
                <div className="col-span-3 sm:col-span-2 h-full">
                  <Button
                    variant="secondary"
                    disabled={isWaitingOpponent || isAnimating || isGameOver}
                    onClick={() => setShowSwitchModal(true)}
                    className="w-full h-full border-cobble-600 bg-cobble-800/90 hover:bg-cobble-700 hover:border-yellow-500 text-white font-bold flex flex-col items-center justify-center p-1 gap-1 rounded-xl shadow-md transition-all active:scale-95"
                    title="Trocar Pokémon ativo"
                  >
                    <ArrowRightLeft className="w-4 h-4 text-yellow-400" />
                    <span className="text-[10px] sm:text-xs text-center leading-none font-black">
                      Trocar ({healthyPartyCount})
                    </span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Tabbed Combat Log & Real-Time Chat (Full Height on Desktop) */}
        <div className="hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col bg-cobble-900/90 border border-cobble-700/80 rounded-2xl shadow-xl overflow-hidden h-full min-h-0">
          {/* Header Tabs: Log vs Chat */}
          <div className="flex items-center justify-between border-b border-cobble-700/80 bg-cobble-900/95 px-3 py-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleTabChange('log')}
                className={cn(
                  'px-3 py-1.5 text-xs font-black rounded-lg transition-all flex items-center gap-1.5',
                  activeTab === 'log'
                    ? 'bg-cobble-800 text-yellow-400 border border-yellow-400/40 shadow'
                    : 'text-cobble-400 hover:text-white hover:bg-cobble-800/50'
                )}
              >
                <ScrollText className="w-3.5 h-3.5" />
                <span>Log</span>
              </button>

              <button
                onClick={() => handleTabChange('chat')}
                className={cn(
                  'px-3 py-1.5 text-xs font-black rounded-lg transition-all flex items-center gap-1.5 relative',
                  activeTab === 'chat'
                    ? 'bg-cobble-800 text-yellow-400 border border-yellow-400/40 shadow'
                    : 'text-cobble-400 hover:text-white hover:bg-cobble-800/50'
                )}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Chat</span>
                {unreadChatCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center font-black animate-pulse">
                    {unreadChatCount}
                  </span>
                )}
              </button>
            </div>

            <span className="text-[10px] text-cobble-400 font-mono">
              {activeTab === 'log' ? `${logs.length} eventos` : `${chatMessages.length} msgs`}
            </span>
          </div>

          {/* Tab 1: Detailed Battle Log */}
          {activeTab === 'log' && (
            <div
              ref={logContainerRef}
              className="flex-1 min-h-0 bg-cobble-950/90 p-2.5 overflow-y-auto font-mono text-[11px] shadow-inner space-y-1.5 custom-scrollbar"
            >
              {logs.map((item) => {
                if (item.variant === 'turn') {
                  return (
                    <div
                      key={item.id}
                      className="text-center font-black text-yellow-400 py-1 my-1 border-y border-cobble-800/80 text-[10px] tracking-widest bg-cobble-900/50 rounded"
                    >
                      {item.text}
                    </div>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className={cn(
                      'py-0.5 leading-relaxed flex items-start gap-1.5',
                      item.variant === 'damage' && 'text-red-400 font-bold',
                      item.variant === 'effective' && 'text-amber-400 font-bold',
                      item.variant === 'faint' && 'text-purple-400 font-black',
                      item.variant === 'switch' && 'text-cyan-400 font-semibold',
                      (!item.variant || item.variant === 'normal') && 'text-cobble-200'
                    )}
                  >
                    <span className="text-cobble-600 select-none">›</span>
                    <span className="flex-1 break-words">{item.text}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 2: Real-time Live Chat */}
          {activeTab === 'chat' && (
            <div className="flex-1 min-h-0 flex flex-col bg-cobble-950/90">
              {/* Quick Emote Reactions Bar */}
              <div className="px-2 py-1.5 bg-cobble-900/60 border-b border-cobble-800/80 flex items-center gap-1 overflow-x-auto shrink-0 custom-scrollbar">
                {QUICK_EMOTES.map((emote, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleQuickEmote(emote)}
                    className="px-2 py-0.5 rounded-md bg-cobble-800 hover:bg-cobble-700 text-cobble-300 hover:text-white text-[10px] font-bold whitespace-nowrap transition-colors border border-cobble-700/60"
                  >
                    {emote}
                  </button>
                ))}
              </div>

              {/* Chat Feed */}
              <div
                ref={chatContainerRef}
                className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2 custom-scrollbar"
              >
                {chatMessages.length === 0 ? (
                  <div className="text-center py-8 text-cobble-500 text-xs italic">
                    Nenhuma mensagem ainda. Envie um oi ou use os botões rápidos!
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn('flex flex-col', msg.isMe ? 'items-end' : 'items-start')}
                    >
                      <div className="flex items-center gap-1.5 text-[9px] text-cobble-400 mb-0.5 px-1 font-mono">
                        <span className="font-bold text-cobble-300">{msg.sender}</span>
                        <span>•</span>
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div
                        className={cn(
                          'px-2.5 py-1 rounded-2xl text-xs max-w-[85%] break-words shadow',
                          msg.isMe
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-cobble-800 text-cobble-100 border border-cobble-700 rounded-bl-none'
                        )}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Chat Input */}
              <form
                onSubmit={handleSendChat}
                className="flex items-center gap-1.5 p-2 bg-cobble-900/95 border-t border-cobble-700/80 shrink-0"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Digite no chat..."
                  className="flex-1 bg-cobble-950 border border-cobble-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-cobble-500 focus:outline-none focus:border-yellow-500 transition-colors"
                  maxLength={120}
                />
                <Button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="bg-yellow-500 hover:bg-yellow-400 text-cobble-950 font-black text-xs px-3 py-1.5 rounded-xl shadow"
                >
                  <Send className="w-3.5 h-3.5" />
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* 3. MOBILE SLIDE-OVER LOG & CHAT DRAWER */}
      {showMobilePanel && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-sm h-full bg-cobble-900 flex flex-col border-l border-cobble-700 shadow-2xl animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="flex items-center justify-between p-3 border-b border-cobble-700">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleTabChange('log')}
                  className={cn(
                    'px-3 py-1 text-xs font-bold rounded-lg',
                    activeTab === 'log' ? 'bg-cobble-800 text-yellow-400' : 'text-cobble-400'
                  )}
                >
                  Log
                </button>
                <button
                  onClick={() => handleTabChange('chat')}
                  className={cn(
                    'px-3 py-1 text-xs font-bold rounded-lg',
                    activeTab === 'chat' ? 'bg-cobble-800 text-yellow-400' : 'text-cobble-400'
                  )}
                >
                  Chat
                </button>
              </div>
              <button
                onClick={() => setShowMobilePanel(false)}
                className="p-1 rounded-lg text-cobble-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 min-h-0 flex flex-col">
              {activeTab === 'log' ? (
                <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-2">
                  {logs.map((item) => (
                    <div key={item.id} className="text-cobble-200">
                      {item.text}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn('flex flex-col', msg.isMe ? 'items-end' : 'items-start')}
                      >
                        <div className="px-3 py-1.5 rounded-2xl text-xs bg-cobble-800 text-white">
                          {msg.text}
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendChat} className="p-3 border-t border-cobble-700 flex gap-2">
                    <input
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder="Digite algo..."
                      className="flex-1 bg-cobble-950 border border-cobble-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <Button type="submit">Enviar</Button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. MODALS (Switch Pokémon, Forced Switch, Surrender) */}
      {/* Switch Pokémon Modal */}
      {showSwitchModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-cobble-900 border border-cobble-700 rounded-2xl max-w-md w-full p-4 sm:p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-black text-white flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-yellow-400" />
                Trocar Pokémon
              </h4>
              <button
                onClick={() => setShowSwitchModal(false)}
                className="text-cobble-400 hover:text-white text-xs font-bold p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {playerTeam.map((poke, index) => {
                const isActive = index === playerActiveIndex;
                const isFainted = poke.fainted || poke.currentHp <= 0;
                return (
                  <button
                    key={poke.id}
                    disabled={isActive || isFainted}
                    onClick={() => handleSwitchClick(index)}
                    className={cn(
                      'w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition-all',
                      isActive
                        ? 'border-yellow-500 bg-yellow-500/10 cursor-default'
                        : isFainted
                        ? 'border-cobble-800 bg-cobble-950/40 opacity-40 cursor-not-allowed'
                        : 'border-cobble-700 bg-cobble-800/80 hover:border-cobble-500 hover:bg-cobble-700'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={poke.sprites.front}
                        alt={poke.name}
                        className="w-10 h-10 object-contain"
                      />
                      <div>
                        <div className="text-xs font-black text-white capitalize">{poke.name}</div>
                        <div className="text-[10px] text-cobble-400 font-mono">
                          HP: {poke.currentHp}/{poke.maxHp}
                        </div>
                      </div>
                    </div>
                    {isActive ? (
                      <span className="text-[10px] font-bold text-yellow-400 uppercase tracking-wide">
                        Ativo
                      </span>
                    ) : isFainted ? (
                      <span className="text-[10px] font-bold text-red-400 uppercase tracking-wide">
                        Nocaute
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-emerald-400">Trocar ›</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Forced Switch Modal (When Pokémon Faints) */}
      {mustChooseSwitch && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-cobble-900 border-2 border-red-500/60 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="text-center space-y-1">
              <div className="inline-flex p-3 rounded-full bg-red-500/20 text-red-400 mb-1 animate-pulse">
                <Skull className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-white">
                Seu Pokémon Foi Derrotado!
              </h3>
              <p className="text-xs text-cobble-300">
                Escolha o próximo Pokémon para entrar em campo:
              </p>
            </div>

            <div className="space-y-2 pt-1">
              {playerTeam.map((poke, index) => {
                const isFainted = poke.fainted || poke.currentHp <= 0;
                return (
                  <button
                    key={poke.id}
                    disabled={isFainted}
                    onClick={() => onForcedSwitch?.(index)}
                    className={cn(
                      'w-full p-3 rounded-2xl border flex items-center justify-between text-left transition-all',
                      isFainted
                        ? 'border-cobble-800 bg-cobble-950/60 opacity-40 cursor-not-allowed'
                        : 'border-cobble-700 bg-cobble-850 hover:border-yellow-400 hover:bg-cobble-800 hover:scale-[1.02] shadow-md group'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-cobble-900 rounded-xl p-1 border border-cobble-700/50">
                        <img
                          src={poke.sprites.front}
                          alt={poke.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div>
                        <div className="text-sm font-black text-white capitalize group-hover:text-yellow-400 transition-colors">
                          {poke.name}
                        </div>
                        <div className="flex gap-1 mt-0.5">
                          {poke.types.map((t) => (
                            <PokemonTypeBadge key={t} type={t} className="text-[8px] px-1 py-0" />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      {isFainted ? (
                        <span className="text-[10px] font-black text-red-400 uppercase tracking-wide bg-red-950/80 px-2 py-0.5 rounded-md border border-red-500/30">
                          Nocauteado
                        </span>
                      ) : (
                        <div className="space-y-1">
                          <span className="text-xs font-mono font-bold text-emerald-400">
                            {poke.currentHp}/{poke.maxHp} HP
                          </span>
                          <div className="text-[10px] font-bold text-yellow-400 uppercase tracking-wider block">
                            Entrar ›
                          </div>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Surrender Confirmation Modal */}
      {showSurrenderModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-cobble-900 border border-cobble-700 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl text-center">
            <div className="inline-flex p-3 rounded-full bg-red-500/20 text-red-400">
              <Flag className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-black text-white mb-1">Desistir do Duelo?</h4>
              <p className="text-xs text-cobble-400">
                Ao desistir, a vitória será concedida imediatamente ao seu adversário. Deseja continuar?
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => setShowSurrenderModal(false)}
                className="flex-1 bg-cobble-800 hover:bg-cobble-700 border-cobble-700 text-xs font-bold py-2 rounded-xl"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  setShowSurrenderModal(false);
                  onSurrender?.();
                }}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white text-xs font-black py-2 rounded-xl shadow-lg shadow-red-600/30"
              >
                Sim, Desistir
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
