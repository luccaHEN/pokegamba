import { useState } from 'react';
import {
  Swords,
  Play,
  Bot,
  Sparkles,
  Clipboard,
  RefreshCw,
  Globe,
  KeyRound,
  ShieldAlert,
  User,
  Zap,
  Info
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { cn } from '../../utils/cn';
import type { PublicArenaSlot } from '../../types/battle';

interface BattleLobbyProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  roomId: string;
  isHost: boolean;
  statusText: string;
  isConnecting: boolean;
  onCreateRoom: (id: string) => void;
  onJoinRoom: (id: string) => void;
  onPlayBot: () => void;
  publicArenas?: PublicArenaSlot[];
  isScanningArenas?: boolean;
  onRefreshArenas?: () => void;
}

export function BattleLobby({
  playerName,
  setPlayerName,
  roomId,
  isHost,
  statusText,
  isConnecting,
  onCreateRoom,
  onJoinRoom,
  onPlayBot,
  publicArenas = [],
  isScanningArenas = false,
  onRefreshArenas,
}: BattleLobbyProps) {
  const [joinCodeInput, setJoinCodeInput] = useState(() => (!isHost && roomId ? roomId : ''));

  const generateRandomRoomId = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handlePasteCode = async () => {
    try {
      const text = await navigator.clipboard.readText();
      let val = text.trim().toUpperCase();
      if (val.includes('SALA=')) {
        val = val.split('SALA=')[1].split('&')[0];
      }
      setJoinCodeInput(val);
      if (val.trim() && playerName.trim()) {
        onJoinRoom(val.trim());
      }
    } catch (e) {
      console.warn('Could not read clipboard:', e);
    }
  };

  const handleTrainerNameChange = (newName: string) => {
    setPlayerName(newName);
    try {
      localStorage.setItem('pkms-battle-trainer-name', newName);
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full h-full flex flex-col justify-between overflow-hidden select-none text-slate-100 max-w-7xl mx-auto px-1 sm:px-3">
      {/* 1. TOP HEADER HUD BAR (Compact, sleek console style) */}
      <div className="shrink-0 h-12 px-3 sm:px-4 bg-cobble-900/90 border border-cobble-700/80 rounded-2xl flex items-center justify-between gap-2 shadow-lg backdrop-blur-md mb-2">
        {/* Title & Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 bg-gradient-to-br from-red-500/25 to-yellow-500/20 text-yellow-400 rounded-xl border border-yellow-500/30">
            <Swords className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black italic tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-yellow-400 to-orange-400 leading-tight truncate">
              ARENA DE BATALHA 1v1
            </h1>
          </div>
          <span className="hidden md:inline text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-cobble-800 text-cobble-300 border border-cobble-700">
            Lobby P2P
          </span>
        </div>

        {/* Center: Trainer Nickname Input Badge */}
        <div className="flex items-center gap-2 bg-cobble-950/80 border border-cobble-700/90 rounded-xl px-2.5 py-1 shadow-inner">
          <User className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
          <span className="text-[10px] text-cobble-400 uppercase font-bold hidden sm:inline">Treinador:</span>
          <input
            type="text"
            value={playerName}
            onChange={(e) => handleTrainerNameChange(e.target.value)}
            placeholder="Seu Nick..."
            maxLength={16}
            className="bg-transparent text-xs font-black text-white focus:outline-none w-24 sm:w-32 tracking-wide capitalize"
          />
        </div>

        {/* Right: Quick Solo Training Mode */}
        <div className="flex items-center gap-2 shrink-0">
          {statusText && (
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold animate-pulse max-w-xs truncate">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{statusText}</span>
            </div>
          )}

          <Button
            variant="secondary"
            onClick={onPlayBot}
            disabled={!playerName.trim()}
            className="text-xs font-bold py-1.5 px-3 bg-cobble-800 hover:bg-cobble-700 border-cobble-600 text-cobble-200 hover:text-white flex items-center gap-1.5 rounded-xl shadow transition-all group"
            title="Treinar sozinho contra a I.A."
          >
            <Bot className="w-3.5 h-3.5 text-emerald-400 group-hover:rotate-12 transition-transform" />
            <span className="hidden sm:inline">Treinar vs I.A.</span>
            <span className="sm:hidden">I.A.</span>
          </Button>
        </div>
      </div>

      {/* Status notice banner if active on mobile / small screens */}
      {statusText && (
        <div className="xl:hidden shrink-0 mb-2 p-2 bg-amber-950/50 border border-amber-500/40 rounded-xl text-center text-xs font-bold text-amber-300 flex items-center justify-center gap-1.5 shadow">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{statusText}</span>
        </div>
      )}

      {/* 2. MAIN HUB VIEWPORT (Two balanced columns, 100% fit, zero page scroll) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        
        {/* LEFT COLUMN: LIVE PUBLIC ARENAS HUB (lg:col-span-7) */}
        <div className="lg:col-span-7 flex flex-col justify-between h-full min-h-0 bg-cobble-900/85 border border-cobble-700/80 rounded-2xl p-3 sm:p-4 shadow-xl backdrop-blur-md relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Arenas Header */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-cobble-700/70 shrink-0">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-xl">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                  Arenas Públicas
                  <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Ao Vivo
                  </span>
                </h2>
                <p className="text-[11px] text-cobble-400 hidden sm:block">
                  Mesas abertas com detecção automática de treinadores
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              onClick={onRefreshArenas}
              disabled={isScanningArenas}
              className="text-xs font-bold py-1 px-2.5 bg-cobble-800/90 hover:bg-cobble-700 border-cobble-600 text-cobble-200 flex items-center gap-1.5 rounded-xl shadow-sm shrink-0"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', isScanningArenas && 'animate-spin text-yellow-400')} />
              <span className="hidden sm:inline">{isScanningArenas ? 'Buscando...' : 'Atualizar'}</span>
            </Button>
          </div>

          {/* Arenas 4-Slot Grid (Dynamic height, fits naturally without scroll) */}
          <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 py-2.5">
            {publicArenas.map((arena) => {
              const isWaiting = arena.status === 'WAITING';
              const isBattling = arena.status === 'BATTLING';
              const isEmpty = arena.status === 'EMPTY';
              const isChecking = arena.status === 'CHECKING';

              return (
                <div
                  key={arena.id}
                  className={cn(
                    'p-2.5 sm:p-3 rounded-xl border flex flex-col justify-between transition-all duration-200 shadow-md relative overflow-hidden',
                    isWaiting
                      ? 'bg-gradient-to-br from-emerald-950/70 via-cobble-900/95 to-cobble-900 border-emerald-500/50 hover:border-emerald-400 shadow-emerald-950/30'
                      : isBattling
                      ? 'bg-red-950/25 border-red-500/30 opacity-80'
                      : isChecking
                      ? 'bg-cobble-900/60 border-cobble-700/60'
                      : 'bg-cobble-900/90 border-cobble-700/80 hover:border-cobble-500'
                  )}
                >
                  {/* Arena Top: Status Dot + Arena Name */}
                  <div className="flex items-center justify-between gap-1.5 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          'w-2.5 h-2.5 rounded-full shrink-0',
                          isWaiting && 'bg-emerald-400 animate-pulse ring-2 ring-emerald-400/40',
                          isBattling && 'bg-red-500 ring-2 ring-red-400/30',
                          isEmpty && 'bg-cobble-500',
                          isChecking && 'bg-yellow-400 animate-ping'
                        )}
                      />
                      <span className="text-xs sm:text-sm font-black text-white truncate">
                        {arena.name}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono text-cobble-400 uppercase tracking-wider shrink-0">
                      {isWaiting ? 'Disponível' : isBattling ? 'Em Luta' : 'Livre'}
                    </span>
                  </div>

                  {/* Arena Middle: Host Name / State Details */}
                  <div className="text-xs py-1">
                    {isChecking ? (
                      <span className="text-cobble-400 font-mono text-[11px] animate-pulse">Sincronizando...</span>
                    ) : isWaiting ? (
                      <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
                        <span className="text-[10px] text-cobble-400 font-normal">Criada por:</span>
                        <span className="text-white capitalize truncate font-black text-xs">{arena.hostName || 'Treinador'}</span>
                      </div>
                    ) : isBattling ? (
                      <span className="text-red-400 font-bold text-[11px] flex items-center gap-1">
                        Duelo em andamento
                      </span>
                    ) : (
                      <span className="text-cobble-400 text-[11px]">Mesa livre • Sem treinador</span>
                    )}
                  </div>

                  {/* Arena Bottom Action Button */}
                  <div className="pt-1.5 mt-auto">
                    {isWaiting ? (
                      <Button
                        onClick={() => onJoinRoom(arena.id)}
                        disabled={isConnecting || !playerName.trim()}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs py-2 rounded-xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5 transition-all active:scale-95"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>Desafiar Treinador</span>
                      </Button>
                    ) : isEmpty ? (
                      <Button
                        variant="secondary"
                        onClick={() => onCreateRoom(arena.id)}
                        disabled={isConnecting || !playerName.trim()}
                        className="w-full bg-cobble-800 hover:bg-cobble-700 hover:border-yellow-400/50 border-cobble-600 text-cobble-200 hover:text-white font-bold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                        <span>Abrir Esta Mesa</span>
                      </Button>
                    ) : isBattling ? (
                      <div className="w-full py-1.5 rounded-xl bg-red-950/60 border border-red-500/30 text-center text-[10px] font-black uppercase tracking-wider text-red-300">
                        Mesa Ocupada
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer Info: Real-time sync indicator */}
          <div className="pt-2 border-t border-cobble-700/60 flex items-center justify-between text-[10px] text-cobble-400 shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Sincronização ao vivo a cada 4 segundos</span>
            </div>
            <span className="font-mono">P2P Mesh Network</span>
          </div>
        </div>

        {/* RIGHT COLUMN: PRIVATE ROOMS & DIRECT CODE ENTRY (lg:col-span-5) */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full min-h-0 space-y-2.5 sm:space-y-3">
          
          {/* CARD 1: JOIN PRIVATE ROOM VIA CODE */}
          <div className="flex-1 min-h-0 flex flex-col justify-between bg-gradient-to-br from-blue-950/30 via-cobble-900/90 to-cobble-900/90 border border-blue-500/35 rounded-2xl p-3 sm:p-4 shadow-xl backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="p-1.5 bg-blue-500/20 text-blue-400 rounded-xl">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-white">Entrar com Código</h3>
                  <p className="text-[10px] text-cobble-400">Cole o código de 5 dígitos recebido do seu amigo</p>
                </div>
              </div>

              {/* Code Input & Paste Button */}
              <div className="flex gap-2 mt-2.5">
                <Input
                  value={joinCodeInput}
                  onChange={(e) => {
                    let val = e.target.value.trim().toUpperCase();
                    if (val.includes('SALA=')) {
                      val = val.split('SALA=')[1].split('&')[0];
                    }
                    setJoinCodeInput(val);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && joinCodeInput.trim() && playerName.trim() && !isConnecting) {
                      onJoinRoom(joinCodeInput.trim());
                    }
                  }}
                  placeholder="EX: K8F9Z"
                  maxLength={10}
                  className="bg-cobble-950/90 border-cobble-700 text-center text-base sm:text-lg font-mono uppercase tracking-widest font-black text-yellow-400 flex-1 h-10 shadow-inner"
                />

                <Button
                  type="button"
                  variant="secondary"
                  onClick={handlePasteCode}
                  className="px-3 bg-cobble-800 hover:bg-cobble-700 border-cobble-600 text-yellow-400 font-bold text-xs flex items-center gap-1 rounded-xl shadow shrink-0 h-10"
                  title="Colar da área de transferência"
                >
                  <Clipboard className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Colar</span>
                </Button>
              </div>
            </div>

            {/* Action Submit */}
            <Button
              onClick={() => onJoinRoom(joinCodeInput)}
              disabled={isConnecting || !joinCodeInput.trim() || !playerName.trim()}
              className="w-full mt-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs py-2.5 rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Entrar na Batalha</span>
            </Button>
          </div>

          {/* CARD 2: CREATE NEW PRIVATE ROOM */}
          <div className="flex-1 min-h-0 flex flex-col justify-between bg-gradient-to-br from-orange-950/30 via-cobble-900/90 to-cobble-900/90 border border-orange-500/35 rounded-2xl p-3 sm:p-4 shadow-xl backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl pointer-events-none" />

            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="p-1.5 bg-orange-500/20 text-orange-400 rounded-xl">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-white">Criar Sala Privada</h3>
                  <p className="text-[10px] text-cobble-400">Gere um código exclusivo para desafiar alguém</p>
                </div>
              </div>

              <p className="text-[11px] text-cobble-300 mt-1 leading-relaxed">
                Cria uma sala secreta fora da lista pública. Ideal para duelos privados onde apenas quem tiver o seu código poderá entrar.
              </p>
            </div>

            {/* Action Create */}
            <Button
              onClick={() => {
                const code = generateRandomRoomId();
                onCreateRoom(code);
              }}
              disabled={isConnecting || !playerName.trim()}
              className="w-full mt-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs py-2.5 rounded-xl shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Gerar Código e Criar Sala</span>
            </Button>
          </div>

          {/* Bottom Helpful Tip Pill */}
          <div className="px-3 py-2 bg-cobble-900/70 border border-cobble-700/60 rounded-xl flex items-center gap-2 text-[10px] text-cobble-300 shrink-0">
            <Info className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
            <span>
              Prefere jogar na hora? As <strong className="text-white">Arenas Públicas</strong> ao lado conectam com 1 clique!
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}
