import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BattleLobby } from '../components/battle/BattleLobby';
import { TeamSelect } from '../components/battle/TeamSelect';
import { BattleArena } from '../components/battle/BattleArena';
import { Button } from '../components/ui/Button';
import { Users } from 'lucide-react';
import { cn } from '../utils/cn';
import { PeerBattleService, PUBLIC_ARENA_SLOTS } from '../services/peerService';
import {
  calculateDamage,
  getRandomTeam,
  getTypeEffectiveness,
  getEffectiveStat,
  applyStatusCondition,
  applyStatChanges,
  processEndOfTurnStatus,
  createEmptyStatStages,
} from '../utils/battleEngine';
import type { 
  BattlePokemon, 
  BattlePhase, 
  TurnAction, 
  TurnLog, 
  PeerMessage,
  AttackAnimationEvent,
  ChatMessage,
  PublicArenaSlot
} from '../types/battle';

export default function Arena() {
  const [searchParams] = useSearchParams();
  const urlRoom = searchParams.get('sala') || '';

  // Player and opponent identity
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem('pkms-battle-trainer-name') || 'Treinador';
  });
  const [opponentName, setOpponentName] = useState('');
  const [roomId, setRoomId] = useState(urlRoom);
  const [isHost, setIsHost] = useState(false);
  const [isBotMode, setIsBotMode] = useState(false);

  // Public Arenas State
  const [publicArenas, setPublicArenas] = useState<PublicArenaSlot[]>(() =>
    PUBLIC_ARENA_SLOTS.map((s) => ({ id: s.id, name: s.name, status: 'CHECKING' }))
  );
  const [isScanningArenas, setIsScanningArenas] = useState(false);

  // Connection state
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusText, setStatusText] = useState('');

  // Game Flow
  const [phase, setPhase] = useState<BattlePhase>('LOBBY');
  const phaseRef = useRef<BattlePhase>(phase);
  phaseRef.current = phase;
  const [playerTeam, setPlayerTeam] = useState<BattlePokemon[]>([]);
  const [opponentTeam, setOpponentTeam] = useState<BattlePokemon[]>([]);
  const [playerActiveIndex, setPlayerActiveIndex] = useState(0);
  const [opponentActiveIndex, setOpponentActiveIndex] = useState(0);

  const [playerReady, setPlayerReady] = useState(false);
  const [opponentReady, setOpponentReady] = useState(false);

  // Turn management
  const [isWaitingOpponent, setIsWaitingOpponent] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const isAnimatingRef = useRef(false);
  isAnimatingRef.current = isAnimating;
  const [logs, setLogs] = useState<TurnLog[]>([
    { id: '1', text: 'Bem-vindo à Arena Pokémon! Prepare seus melhores Pokémon.' }
  ]);
  const [winner, setWinner] = useState<'player' | 'opponent' | 'draw' | null>(null);

  // Forced switch on faint
  const [mustChooseSwitch, setMustChooseSwitch] = useState(false);
  const mustChooseSwitchRef = useRef(false);
  mustChooseSwitchRef.current = mustChooseSwitch;

  const [opponentMustChooseSwitch, setOpponentMustChooseSwitch] = useState(false);
  const opponentMustChooseSwitchRef = useRef(false);
  opponentMustChooseSwitchRef.current = opponentMustChooseSwitch;

  const pendingOpponentForcedSwitchRef = useRef<number | null>(null);
  const pendingMyFaintSwitchRef = useRef(false);
  const battleEpochRef = useRef(0);
  const [turnTimeLeft, setTurnTimeLeft] = useState<number | null>(null);

  // Turn Count
  const [turnCount, setTurnCount] = useState(1);
  const turnCountRef = useRef(1);
  turnCountRef.current = turnCount;

  // Real-Time Chat
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Attack VFX animations
  const [currentAttackEvent, setCurrentAttackEvent] = useState<AttackAnimationEvent | null>(null);
  const [attackStage, setAttackStage] = useState<'idle' | 'lunge' | 'projectile' | 'impact'>('idle');

  // Turn actions cache
  const playerActionRef = useRef<TurnAction | null>(null);
  const opponentActionRef = useRef<TurnAction | null>(null);
  const peerServiceRef = useRef<PeerBattleService | null>(null);

  // Synchronized refs to eliminate any stale closures across WebRTC events
  const isHostRef = useRef(isHost);
  isHostRef.current = isHost;

  const playerTeamRef = useRef(playerTeam);
  playerTeamRef.current = playerTeam;

  const opponentTeamRef = useRef(opponentTeam);
  opponentTeamRef.current = opponentTeam;

  const playerActiveIndexRef = useRef(playerActiveIndex);
  playerActiveIndexRef.current = playerActiveIndex;

  const opponentActiveIndexRef = useRef(opponentActiveIndex);
  opponentActiveIndexRef.current = opponentActiveIndex;

  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;

  const opponentNameRef = useRef(opponentName);
  opponentNameRef.current = opponentName;

  const handlePeerMessageRef = useRef<(msg: PeerMessage) => void>(() => {});

  // Sync player name to localStorage
  useEffect(() => {
    if (playerName) {
      localStorage.setItem('pkms-battle-trainer-name', playerName);
    }
  }, [playerName]);

  // Scan Public Arenas
  const refreshPublicArenas = async () => {
    if (isScanningArenas) return;
    setIsScanningArenas(true);
    try {
      const results = await PeerBattleService.scanPublicArenas(PUBLIC_ARENA_SLOTS, 2800);
      setPublicArenas(results);
    } catch (e) {
      console.warn('Error scanning public arenas:', e);
    } finally {
      setIsScanningArenas(false);
    }
  };

  // Auto-scan arenas when viewing lobby every 4 seconds
  useEffect(() => {
    if (phase === 'LOBBY') {
      refreshPublicArenas();
      const interval = setInterval(() => {
        refreshPublicArenas();
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [phase]);

  // Clean up WebRTC on unmount
  useEffect(() => {
    return () => {
      peerServiceRef.current?.destroy();
    };
  }, []);

  // Initialize WebRTC service
  const initPeerService = (isHostMode: boolean, code: string) => {
    if (peerServiceRef.current) {
      peerServiceRef.current.destroy();
      peerServiceRef.current = null;
    }

    setIsConnecting(true);
    setStatusText(isHostMode ? 'Criando sala P2P...' : 'Conectando ao Host...');

    const service = new PeerBattleService({
      onOpen: () => {
        setStatusText(isHostMode ? 'Aguardando oponente entrar no link...' : 'Entrando na sala...');
      },
      onConnected: () => {
        setIsConnecting(false);
        setStatusText('Oponente conectado!');

        // Exchange player names
        service.send({
          type: 'JOIN',
          playerName: playerNameRef.current || 'Treinador'
        });

        // If player already picked and confirmed their team, send it
        if (playerTeamRef.current && playerTeamRef.current.length === 4) {
          service.send({
            type: 'SELECT_TEAM',
            team: playerTeamRef.current
          });
        }
      },
      onData: (msg: PeerMessage) => {
        handlePeerMessageRef.current(msg);
      },
      onDisconnected: () => {
        setIsConnecting(false);
        setStatusText('Oponente desconectou-se.');
        addLog('Oponente desconectou-se da partida.', 'faint');
        setOpponentName('');
        setOpponentReady(false);
        setOpponentTeam([]);

        if (phaseRef.current === 'BATTLE') {
          setIsWaitingOpponent(false);
          setIsAnimating(false);
          isAnimatingRef.current = false;
          setOpponentMustChooseSwitch(false);
          opponentMustChooseSwitchRef.current = false;
          setWinner('player');
          setPhase('GAME_OVER');
        } else if (!isHostRef.current && phaseRef.current === 'TEAM_SELECT') {
          peerServiceRef.current?.destroy();
          peerServiceRef.current = null;
          setStatusText('O anfitrião desconectou ou encerrou a sala.');
          setPhase('LOBBY');
          setRoomId('');
        }
      },
      onError: (err: unknown) => {
        console.error('Peer error:', err);
        setIsConnecting(false);
        const peerError = err as { type?: string };
        let msg = 'Erro na conexão P2P.';
        if (peerError?.type === 'unavailable-id') {
          msg = 'Esta sala já está em uso por outro jogador. Entre como desafiante ou escolha outra mesa.';
        } else if (peerError?.type === 'peer-unavailable') {
          msg = 'Mesa não encontrada ou o criador não está online no momento.';
        } else if (peerError?.type === 'connection-timeout') {
          msg = 'Tempo esgotado ao conectar na sala. Verifique se o anfitrião está online e tente novamente.';
        } else {
          msg = 'Erro na conexão P2P. Verifique o código da sala.';
        }
        setStatusText(msg);
        addLog(msg, 'faint');

        // Se for o visitante e falhou em conectar, volta para o Lobby e limpa o peer antigo
        if (!isHostRef.current && !opponentNameRef.current) {
          peerServiceRef.current?.destroy();
          peerServiceRef.current = null;
          setPhase('LOBBY');
          setRoomId('');
        }
      }
    });

    peerServiceRef.current = service;

    if (isHostMode) {
      service.createRoom(code, playerNameRef.current || 'Treinador');
    } else {
      service.joinRoom(code);
    }
  };

  // Start Room as Host
  const handleCreateRoom = (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    setRoomId(trimmed);
    setIsHost(true);
    isHostRef.current = true;
    setIsBotMode(false);
    setPlayerTeam([]);
    setOpponentTeam([]);
    setOpponentName('');
    setOpponentReady(false);
    setPlayerReady(false);
    setPhase('TEAM_SELECT');
    initPeerService(true, trimmed);
  };

  // Join Room as Guest
  const handleJoinRoom = (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    setRoomId(trimmed);
    setIsHost(false);
    isHostRef.current = false;
    setIsBotMode(false);
    setPlayerTeam([]);
    setOpponentTeam([]);
    setOpponentName('');
    setOpponentReady(false);
    setPlayerReady(false);
    setPhase('TEAM_SELECT');
    initPeerService(false, trimmed);
  };

  // Auto-join if url has room param
  useEffect(() => {
    if (urlRoom && !peerServiceRef.current) {
      handleJoinRoom(urlRoom);
    }
  }, [urlRoom]);

  const handlePeerMessage = (msg: PeerMessage) => {
    switch (msg.type) {
      case 'JOIN':
      case 'PLAYER_INFO':
        // If Host already has a confirmed opponent, reject extra joining players
        if (isHostRef.current && opponentNameRef.current && opponentNameRef.current !== msg.playerName) {
          console.warn('Rejecting extra 3rd player:', msg.playerName);
          peerServiceRef.current?.send({ type: 'ROOM_FULL' });
          return;
        }

        setOpponentName(msg.playerName);
        opponentNameRef.current = msg.playerName;
        addLog(`⚔️ ${msg.playerName} entrou na sala!`, 'effective');
        if (msg.type === 'JOIN') {
          peerServiceRef.current?.send({
            type: 'PLAYER_INFO',
            playerName: playerNameRef.current || 'Treinador'
          });
          if (playerTeamRef.current && playerTeamRef.current.length === 4) {
            peerServiceRef.current?.send({
              type: 'SELECT_TEAM',
              team: playerTeamRef.current
            });
          }
        }
        break;

      case 'SELECT_TEAM':
        setOpponentTeam(msg.team);
        opponentTeamRef.current = msg.team;
        break;

      case 'READY_TO_BATTLE':
        setOpponentReady(true);
        break;

      case 'SUBMIT_ACTION':
        opponentActionRef.current = msg.action;
        // If Host, evaluate turn when both inputs are received
        if (isHostRef.current) {
          checkAndResolveTurn();
        }
        break;

      case 'SYNC_TURN':
        applyTurnSync(msg.results);
        break;

      case 'FORCED_SWITCH':
        setOpponentMustChooseSwitch(false);
        opponentMustChooseSwitchRef.current = false;
        if (isAnimatingRef.current) {
          // Defer applying the new active index until the current turn's animation finishes
          // so the fainted animation completes and finalize() cannot overwrite it.
          pendingOpponentForcedSwitchRef.current = msg.pokemonIndex;
        } else {
          setOpponentActiveIndex(msg.pokemonIndex);
          opponentActiveIndexRef.current = msg.pokemonIndex;
          const switchedPoke = opponentTeamRef.current[msg.pokemonIndex];
          addLog(`🔄 ${opponentNameRef.current || 'Oponente'} enviou ${switchedPoke?.name || 'Pokémon'}!`, 'switch');
          if (!mustChooseSwitchRef.current && !pendingMyFaintSwitchRef.current) {
            setIsWaitingOpponent(false);
          }
        }
        break;

      case 'CHAT_MESSAGE':
        setChatMessages((prev) => [
          ...prev,
          {
            id: Math.random().toString(),
            sender: msg.sender,
            isMe: false,
            text: msg.text,
            timestamp: msg.timestamp || Date.now()
          }
        ]);
        break;

      case 'SURRENDER':
        addLog(`${msg.playerName || 'Oponente'} desistiu da batalha! Você venceu!`, 'effective');
        setWinner('player');
        setPhase('GAME_OVER');
        setIsWaitingOpponent(false);
        setIsAnimating(false);
        break;

      case 'LEAVE_ROOM':
        addLog(`${msg.playerName || 'Oponente'} saiu da sala.`, 'faint');
        if (phase === 'BATTLE') {
          setWinner('player');
          setPhase('GAME_OVER');
          setIsWaitingOpponent(false);
          setIsAnimating(false);
        } else {
          setOpponentName('');
          setOpponentReady(false);
          setOpponentTeam([]);
        }
        break;

      case 'ROOM_FULL':
        setPhase('ROOM_FULL');
        setStatusText('Esta sala já está cheia (duelo 1v1 já em andamento com 2 jogadores).');
        addLog('Esta sala já está cheia com 2 jogadores!', 'faint');
        break;

      case 'REMATCH':
        resetMatch();
        break;
    }
  };

  handlePeerMessageRef.current = handlePeerMessage;

  const addLog = (text: string, variant: TurnLog['variant'] = 'normal') => {
    setLogs((prev) => [...prev, { id: Math.random().toString(), text, variant }]);
  };

  const handleSendMessage = (text: string) => {
    if (!text.trim()) return;
    const newMsg: ChatMessage = {
      id: Math.random().toString(),
      sender: playerNameRef.current,
      isMe: true,
      text: text.trim(),
      timestamp: Date.now()
    };

    setChatMessages((prev) => [...prev, newMsg]);

    if (!isBotMode) {
      peerServiceRef.current?.send({
        type: 'CHAT_MESSAGE',
        text: newMsg.text,
        sender: newMsg.sender,
        timestamp: newMsg.timestamp
      });
    } else {
      triggerBotChatResponse();
    }
  };

  const triggerBotChatResponse = () => {
    const BOT_REPLIES = [
      'Boa jogada! Mas ainda estou na luta.',
      'Belo ataque! Vamos ver se aguenta o próximo.',
      'Você é bom, mas meu time foi preparado para o competitivo!',
      'Essa batalha está incrível! 🔥',
      'Não cante vitória antes da hora!',
      'Vou virar esse jogo!'
    ];
    setTimeout(() => {
      const reply = BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)];
      setChatMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          sender: 'Treinador Azul (I.A.)',
          isMe: false,
          text: reply,
          timestamp: Date.now()
        }
      ]);
    }, 1200 + Math.random() * 800);
  };

  // Bot Mode (Practice singleplayer)
  const handlePlayBot = () => {
    setIsBotMode(true);
    setIsHost(true);
    setPlayerTeam([]);
    setOpponentName('Treinador Azul (I.A.)');
    setOpponentTeam(getRandomTeam(4));
    battleEpochRef.current += 1;
    pendingOpponentForcedSwitchRef.current = null;
    pendingMyFaintSwitchRef.current = false;
    isAnimatingRef.current = false;
    setOpponentReady(true);
    setPlayerReady(false);
    setPlayerActiveIndex(0);
    setOpponentActiveIndex(0);
    setWinner(null);
    setIsWaitingOpponent(false);
    setIsAnimating(false);
    playerActionRef.current = null;
    opponentActionRef.current = null;
    setLogs([{ id: Math.random().toString(), text: 'Partida contra I.A. iniciada! Escolha sua equipe.' }]);
    setPhase('TEAM_SELECT');
  };

  // Confirm Team Selection
  const handleConfirmTeam = (team: BattlePokemon[]) => {
    // Ensure all pokemon in team are fully healed with max PP
    const freshTeam = team.map((p) => {
      const clone: BattlePokemon = JSON.parse(JSON.stringify(p));
      clone.currentHp = clone.maxHp;
      clone.fainted = false;
      clone.moves = clone.moves.map((m) => ({
        ...m,
        pp: m.maxPp
      }));
      return clone;
    });

    setPlayerTeam(freshTeam);
    setPlayerActiveIndex(0);
    setPlayerReady(true);

    if (isBotMode) {
      setOpponentTeam(getRandomTeam(4));
      setOpponentActiveIndex(0);
      setOpponentReady(true);
    } else {
      peerServiceRef.current?.send({
        type: 'SELECT_TEAM',
        team: freshTeam
      });
      peerServiceRef.current?.send({
        type: 'READY_TO_BATTLE'
      });
    }
  };

  // Start battle once both ready
  useEffect(() => {
    if (playerReady && (opponentReady || isBotMode)) {
      setPhase('BATTLE');
      peerServiceRef.current?.setBattling(true);
      addLog(`A batalha começou! ${playerName} vs ${opponentName}!`);
    }
  }, [playerReady, opponentReady, isBotMode]);

  // Player selected an action (Move or Switch)
  const handleSelectAction = (action: TurnAction) => {
    playerActionRef.current = action;
    setIsWaitingOpponent(true);

    if (isBotMode) {
      // Smart Bot AI: pick best move considering effectiveness, STAB, power and accuracy
      const currentBotPoke = opponentTeamRef.current[opponentActiveIndexRef.current];
      const currentPlayerPoke = playerTeamRef.current[playerActiveIndexRef.current];
      const validMoves = (currentBotPoke?.moves || [])
        .map((m, idx) => ({ m, idx }))
        .filter((x) => (x.m.pp ?? x.m.maxPp) > 0);

      if (validMoves.length > 0 && currentPlayerPoke) {
        const scored = validMoves.map(({ m, idx }) => {
          if (m.damageClass === 'status') {
            let statusScore = 0;
            if (m.effect?.status && !currentPlayerPoke.status) {
              const immune = m.id === 'thunder-wave' && getTypeEffectiveness(m.type, currentPlayerPoke.types) === 0;
              if (!immune) statusScore = 72;
            } else if (m.effect?.statChanges && m.effect.statTarget === 'self') {
              const hpRatio = currentBotPoke.currentHp / currentBotPoke.maxHp;
              const alreadyBoosted = Object.values(currentBotPoke.statStages || {}).some((v) => v >= 2);
              if (hpRatio > 0.55 && !alreadyBoosted) statusScore = 78;
            }
            return { idx, score: statusScore * (0.85 + Math.random() * 0.3) };
          }
          const eff = getTypeEffectiveness(m.type, currentPlayerPoke.types);
          const stab = currentBotPoke.types.includes(m.type) ? 1.5 : 1;
          const acc = (m.accuracy ?? 100) / 100;
          const score = (m.power || 0) * eff * stab * acc * (0.85 + Math.random() * 0.3);
          return { idx, score };
        });
        scored.sort((a, b) => b.score - a.score);
        opponentActionRef.current = { type: 'MOVE', moveIndex: scored[0].idx };
      } else if (validMoves.length > 0) {
        opponentActionRef.current = { type: 'MOVE', moveIndex: validMoves[0].idx };
      } else {
        opponentActionRef.current = { type: 'STRUGGLE' };
      }
      resolveTurnLogic();
    } else {
      peerServiceRef.current?.send({
        type: 'SUBMIT_ACTION',
        action
      });

      if (isHostRef.current) {
        checkAndResolveTurn();
      }
    }
  };

  const checkAndResolveTurn = () => {
    if (playerActionRef.current && opponentActionRef.current) {
      resolveTurnLogic();
    }
  };

  // Host evaluates turn calculation
  const resolveTurnLogic = () => {
    setIsAnimating(true);
    setIsWaitingOpponent(true);

    const pAction = playerActionRef.current;
    const oAction = opponentActionRef.current;
    if (!pAction || !oAction) return;

    // Deep clone teams so we update HP, PP, and fainted status accurately
    const newHostTeam: BattlePokemon[] = JSON.parse(JSON.stringify(playerTeamRef.current));
    const newGuestTeam: BattlePokemon[] = JSON.parse(JSON.stringify(opponentTeamRef.current));

    let hostActive = playerActiveIndexRef.current;
    let guestActive = opponentActiveIndexRef.current;

    const initialLogs: TurnLog[] = [];
    const remainingLogs: TurnLog[] = [];
    const attackEvents: AttackAnimationEvent[] = [];

    const currentTurn = turnCountRef.current;
    initialLogs.push({
      id: Math.random().toString(),
      text: `TURNO ${currentTurn}`,
      variant: 'turn',
      turnNumber: currentTurn
    });
    setTurnCount((prev) => prev + 1);
    turnCountRef.current += 1;

    // 1. Handle switches first (reset stat stages and toxic counter on switch out)
    if (pAction.type === 'SWITCH') {
      newHostTeam[hostActive].statStages = createEmptyStatStages();
      if (newHostTeam[hostActive].status === 'toxic') {
        newHostTeam[hostActive].toxicCounter = 1;
      }
      hostActive = pAction.pokemonIndex;
      initialLogs.push({
        id: Math.random().toString(),
        text: `🔄 ${playerName} trocou para ${newHostTeam[hostActive].name}!`,
        variant: 'switch'
      });
    }

    if (oAction.type === 'SWITCH') {
      newGuestTeam[guestActive].statStages = createEmptyStatStages();
      if (newGuestTeam[guestActive].status === 'toxic') {
        newGuestTeam[guestActive].toxicCounter = 1;
      }
      guestActive = oAction.pokemonIndex;
      initialLogs.push({
        id: Math.random().toString(),
        text: `🔄 ${opponentName} trocou para ${newGuestTeam[guestActive].name}!`,
        variant: 'switch'
      });
    }

    const STAT_PT_NAMES: Record<string, string> = {
      attack: 'Ataque',
      defense: 'Defesa',
      spAttack: 'Ataque Esp.',
      spDefense: 'Defesa Esp.',
      speed: 'Velocidade'
    };

    const STATUS_PT_APPLIED: Record<string, string> = {
      burn: '🔥 queimado',
      paralysis: '⚡ paralisado',
      poison: '☠️ envenenado',
      toxic: '☠️ gravemente envenenado',
      sleep: '💤 colocado para dormir',
      freeze: '❄️ congelado'
    };

    // Helper to perform an attack and deduct PP
    const performAttack = (
      atkTeam: BattlePokemon[],
      atkIdx: number,
      defTeam: BattlePokemon[],
      defIdx: number,
      moveIdx: number,
      atkTrainer: string,
      attackerRole: 'host' | 'guest',
      defenderRole: 'host' | 'guest',
      isStruggle: boolean = false
    ) => {
      const attacker = atkTeam[atkIdx];
      const defender = defTeam[defIdx];
      if (attacker.currentHp <= 0 || defender.currentHp <= 0) return;

      // Pre-turn status checks (Sleep / Freeze / Paralysis)
      if (attacker.status === 'sleep') {
        const turnsLeft = (attacker.sleepTurns ?? 1) - 1;
        if (turnsLeft > 0) {
          attacker.sleepTurns = turnsLeft;
          remainingLogs.push({
            id: Math.random().toString(),
            text: `💤 ${attacker.name} (${atkTrainer}) está dormindo profundamente!`,
            variant: 'normal'
          });
          return;
        }
        attacker.status = null;
        attacker.sleepTurns = 0;
        remainingLogs.push({
          id: Math.random().toString(),
          text: `☀️ ${attacker.name} (${atkTrainer}) acordou!`,
          variant: 'normal'
        });
      } else if (attacker.status === 'freeze') {
        if (Math.random() < 0.2) {
          attacker.status = null;
          remainingLogs.push({
            id: Math.random().toString(),
            text: `🔥 ${attacker.name} (${atkTrainer}) descongelou!`,
            variant: 'normal'
          });
        } else {
          remainingLogs.push({
            id: Math.random().toString(),
            text: `❄️ ${attacker.name} (${atkTrainer}) está congelado e não pode atacar!`,
            variant: 'normal'
          });
          return;
        }
      } else if (attacker.status === 'paralysis') {
        if (Math.random() < 0.25) {
          remainingLogs.push({
            id: Math.random().toString(),
            text: `⚡ ${attacker.name} (${atkTrainer}) está paralisado e não conseguiu se mover!`,
            variant: 'normal'
          });
          return;
        }
      }

      const move = isStruggle
        ? {
            id: 'struggle',
            name: 'Struggle',
            namePt: 'Struggle',
            type: 'normal' as const,
            power: 50,
            accuracy: 100,
            damageClass: 'physical' as const,
            pp: 1,
            maxPp: 1
          }
        : attacker.moves[moveIdx];
      if (!move) return;

      if (!isStruggle) {
        // Decrement PP!
        move.pp = Math.max(0, (move.pp ?? move.maxPp) - 1);
      }

      const startLogs: TurnLog[] = [
        {
          id: Math.random().toString(),
          text: `${attacker.name} (${atkTrainer}) usou ${move.name}!`,
          variant: 'normal'
        }
      ];

      const impactLogs: TurnLog[] = [];

      // Status moves (non-damaging)
      if (move.damageClass === 'status') {
        const acc = move.accuracy ?? 100;
        const missedStatus = acc < 100 && Math.random() * 100 >= acc;
        const isGroundImmune =
          move.id === 'thunder-wave' && getTypeEffectiveness(move.type, defender.types) === 0;

        if (missedStatus) {
          impactLogs.push({
            id: Math.random().toString(),
            text: `💨 ${attacker.name} errou o golpe!`,
            variant: 'normal'
          });
        } else if (isGroundImmune) {
          impactLogs.push({
            id: Math.random().toString(),
            text: `🚫 Não teve efeito em ${defender.name}! (Imunidade)`,
            variant: 'damage'
          });
        } else {
          if (move.effect?.status) {
            const applied = applyStatusCondition(defender, move.effect.status);
            if (applied) {
              impactLogs.push({
                id: Math.random().toString(),
                text: `${defender.name} foi ${STATUS_PT_APPLIED[move.effect.status]}!`,
                variant: 'effective'
              });
            } else {
              impactLogs.push({
                id: Math.random().toString(),
                text: `🛡️ Não teve efeito em ${defender.name}!`,
                variant: 'normal'
              });
            }
          }

          if (move.effect?.statChanges) {
            const targetPoke = move.effect.statTarget === 'opponent' ? defender : attacker;
            const changes = applyStatChanges(targetPoke, move.effect.statChanges);
            for (const c of changes) {
              if (c.capped) {
                impactLogs.push({
                  id: Math.random().toString(),
                  text: `${targetPoke.name} não pode alterar mais ${STAT_PT_NAMES[c.stat]}!`,
                  variant: 'normal'
                });
              } else {
                const verb = c.delta > 0 ? 'subiu' : 'caiu';
                const amount = Math.abs(c.delta) >= 2 ? 'muito' : '';
                impactLogs.push({
                  id: Math.random().toString(),
                  text: `✨ ${STAT_PT_NAMES[c.stat]} de ${targetPoke.name} ${verb}${amount ? ` ${amount}` : ''}! (${c.delta > 0 ? `+${c.delta}` : c.delta})`,
                  variant: c.delta > 0 ? 'effective' : 'damage'
                });
              }
            }
          }
        }

        attackEvents.push({
          id: Math.random().toString(),
          attackerRole,
          defenderRole,
          attackerName: attacker.name,
          defenderName: defender.name,
          moveName: move.name,
          moveType: move.type,
          damageClass: move.damageClass,
          damage: 0,
          effectiveness: 1,
          isCrit: false,
          missed: missedStatus,
          defenderIndex: defIdx,
          defenderRemainingHp: defender.currentHp,
          startLogs,
          impactLogs
        });
        return;
      }

      const { damage, effectiveness, isCrit, missed } = calculateDamage(attacker, defender, move, {
        typeless: isStruggle
      });

      if (missed) {
        impactLogs.push({
          id: Math.random().toString(),
          text: `💨 ${attacker.name} errou o ataque!`,
          variant: 'normal'
        });
      } else {
        defender.currentHp = Math.max(0, defender.currentHp - damage);

        if (effectiveness > 1) {
          impactLogs.push({ id: Math.random().toString(), text: '🔥 Foi super efetivo! (2x dano)', variant: 'effective' });
        } else if (effectiveness > 0 && effectiveness < 1) {
          impactLogs.push({ id: Math.random().toString(), text: '🛡️ Não foi muito efetivo... (0.5x dano)', variant: 'damage' });
        } else if (effectiveness === 0) {
          impactLogs.push({ id: Math.random().toString(), text: '🚫 Não teve efeito nenhum! (Imunidade)', variant: 'damage' });
        }

        if (isCrit) {
          impactLogs.push({ id: Math.random().toString(), text: '⚡ Acerto Crítico!', variant: 'effective' });
        }

        impactLogs.push({
          id: Math.random().toString(),
          text: `💥 ${defender.name} sofreu ${damage} de dano! (${defender.currentHp}/${defender.maxHp} HP restante)`,
          variant: 'damage'
        });

        // Secondary effects (Drain, Recoil, Status chance, Stat changes)
        if (effectiveness > 0 && damage > 0 && move.effect) {
          if (move.effect.drainPercent) {
            const heal = Math.max(1, Math.floor((damage * move.effect.drainPercent) / 100));
            attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + heal);
            impactLogs.push({
              id: Math.random().toString(),
              text: `💚 ${attacker.name} recuperou ${heal} HP!`,
              variant: 'effective'
            });
          }

          if (move.effect.recoilPercent) {
            const recoil = Math.max(1, Math.floor((damage * move.effect.recoilPercent) / 100));
            attacker.currentHp = Math.max(0, attacker.currentHp - recoil);
            impactLogs.push({
              id: Math.random().toString(),
              text: `💢 ${attacker.name} sofreu ${recoil} de dano de recuo!`,
              variant: 'damage'
            });
          }

          if (
            defender.currentHp > 0 &&
            move.effect.status &&
            Math.random() * 100 < (move.effect.statusChance ?? 100)
          ) {
            const applied = applyStatusCondition(defender, move.effect.status);
            if (applied) {
              impactLogs.push({
                id: Math.random().toString(),
                text: `${defender.name} foi ${STATUS_PT_APPLIED[move.effect.status]}!`,
                variant: 'effective'
              });
            }
          }

          if (
            move.effect.statChanges &&
            Math.random() * 100 < (move.effect.statChance ?? 100)
          ) {
            const targetPoke = move.effect.statTarget === 'opponent' ? defender : attacker;
            if (targetPoke.currentHp > 0) {
              const changes = applyStatChanges(targetPoke, move.effect.statChanges);
              for (const c of changes) {
                if (!c.capped) {
                  const verb = c.delta > 0 ? 'subiu' : 'caiu';
                  impactLogs.push({
                    id: Math.random().toString(),
                    text: `✨ ${STAT_PT_NAMES[c.stat]} de ${targetPoke.name} ${verb}! (${c.delta > 0 ? `+${c.delta}` : c.delta})`,
                    variant: c.delta > 0 ? 'effective' : 'damage'
                  });
                }
              }
            }
          }
        }

        if (defender.currentHp <= 0) {
          defender.fainted = true;
          defender.currentHp = 0;
          impactLogs.push({
            id: Math.random().toString(),
            text: `💀 ${defender.name} foi nocauteado!`,
            variant: 'faint'
          });
        }

        if (attacker.currentHp <= 0 && !attacker.fainted) {
          attacker.fainted = true;
          attacker.currentHp = 0;
          impactLogs.push({
            id: Math.random().toString(),
            text: `💀 ${attacker.name} foi nocauteado pelo recuo!`,
            variant: 'faint'
          });
        }

        if (isStruggle) {
          const recoil = Math.max(1, Math.floor(attacker.maxHp / 4));
          attacker.currentHp = Math.max(0, attacker.currentHp - recoil);
          impactLogs.push({
            id: Math.random().toString(),
            text: `💢 ${attacker.name} sofreu ${recoil} de dano de recuo!`,
            variant: 'damage'
          });
          if (attacker.currentHp <= 0) {
            attacker.fainted = true;
            attacker.currentHp = 0;
            impactLogs.push({
              id: Math.random().toString(),
              text: `💀 ${attacker.name} foi nocauteado pelo recuo!`,
              variant: 'faint'
            });
          }
        }
      }

      attackEvents.push({
        id: Math.random().toString(),
        attackerRole,
        defenderRole,
        attackerName: attacker.name,
        defenderName: defender.name,
        moveName: move.name,
        moveType: move.type,
        damageClass: move.damageClass,
        damage,
        effectiveness,
        isCrit,
        missed,
        defenderIndex: defIdx,
        defenderRemainingHp: defender.currentHp,
        startLogs,
        impactLogs
      });
    };

    // Determine priority and speed
    const pMove = pAction.type === 'MOVE' ? newHostTeam[hostActive].moves[pAction.moveIndex] : null;
    const oMove = oAction.type === 'MOVE' ? newGuestTeam[guestActive].moves[oAction.moveIndex] : null;

    const pPriority = pAction.type === 'SWITCH' ? 6 : (pMove?.priority || 0);
    const oPriority = oAction.type === 'SWITCH' ? 6 : (oMove?.priority || 0);

    const hostSpeed = getEffectiveStat(newHostTeam[hostActive], 'speed');
    const guestSpeed = getEffectiveStat(newGuestTeam[guestActive], 'speed');

    let hostFirst = true;
    if (pPriority !== oPriority) {
      hostFirst = pPriority > oPriority;
    } else if (hostSpeed !== guestSpeed) {
      hostFirst = hostSpeed > guestSpeed;
    } else {
      // Speed Tie: 50% de chance para cada lado (regra oficial de Pokémon)
      hostFirst = Math.random() < 0.5;
    }

    // Step 1: First actor attacks
    if (hostFirst && (pAction.type === 'MOVE' || pAction.type === 'STRUGGLE')) {
      performAttack(
        newHostTeam,
        hostActive,
        newGuestTeam,
        guestActive,
        pAction.type === 'MOVE' ? pAction.moveIndex : -1,
        playerName,
        'host',
        'guest',
        pAction.type === 'STRUGGLE'
      );
    } else if (!hostFirst && (oAction.type === 'MOVE' || oAction.type === 'STRUGGLE')) {
      performAttack(
        newGuestTeam,
        guestActive,
        newHostTeam,
        hostActive,
        oAction.type === 'MOVE' ? oAction.moveIndex : -1,
        opponentName,
        'guest',
        'host',
        oAction.type === 'STRUGGLE'
      );
    }

    // Step 2: Second actor attacks ONLY if it is still alive and not fainted!
    if (hostFirst && (oAction.type === 'MOVE' || oAction.type === 'STRUGGLE')) {
      if (newGuestTeam[guestActive].currentHp > 0 && !newGuestTeam[guestActive].fainted) {
        performAttack(
          newGuestTeam,
          guestActive,
          newHostTeam,
          hostActive,
          oAction.type === 'MOVE' ? oAction.moveIndex : -1,
          opponentName,
          'guest',
          'host',
          oAction.type === 'STRUGGLE'
        );
      } else if (newGuestTeam[guestActive].currentHp <= 0) {
        remainingLogs.push({
          id: Math.random().toString(),
          text: `${newGuestTeam[guestActive].name} foi nocauteado antes de conseguir atacar!`,
          variant: 'faint'
        });
      }
    } else if (!hostFirst && (pAction.type === 'MOVE' || pAction.type === 'STRUGGLE')) {
      if (newHostTeam[hostActive].currentHp > 0 && !newHostTeam[hostActive].fainted) {
        performAttack(
          newHostTeam,
          hostActive,
          newGuestTeam,
          guestActive,
          pAction.type === 'MOVE' ? pAction.moveIndex : -1,
          playerName,
          'host',
          'guest',
          pAction.type === 'STRUGGLE'
        );
      } else if (newHostTeam[hostActive].currentHp <= 0) {
        remainingLogs.push({
          id: Math.random().toString(),
          text: `${newHostTeam[hostActive].name} foi nocauteado antes de conseguir atacar!`,
          variant: 'faint'
        });
      }
    }

    // End-of-turn status damage (Burn / Poison / Toxic)
    for (const activePoke of [newHostTeam[hostActive], newGuestTeam[guestActive]]) {
      const eot = processEndOfTurnStatus(activePoke);
      if (eot.damage > 0 && eot.label) {
        remainingLogs.push({
          id: Math.random().toString(),
          text: `🔥 ${activePoke.name} sofreu ${eot.damage} de dano por ${eot.label}! (${activePoke.currentHp}/${activePoke.maxHp} HP)`,
          variant: 'damage'
        });
        if (eot.fainted) {
          remainingLogs.push({
            id: Math.random().toString(),
            text: `💀 ${activePoke.name} foi nocauteado por ${eot.label}!`,
            variant: 'faint'
          });
        }
      }
    }

    // Check faints & Auto switch to next alive pokemon or trigger Game Over
    let gameOver = false;
    let win: 'host' | 'guest' | 'draw' | undefined;
    let botNextIndex: number | undefined;

    const guestFainted = newGuestTeam[guestActive].currentHp <= 0;
    const hostFainted = newHostTeam[hostActive].currentHp <= 0;

    let guestHasAlive = newGuestTeam.some((p) => !p.fainted && p.currentHp > 0);
    let hostHasAlive = newHostTeam.some((p) => !p.fainted && p.currentHp > 0);

    let needsHostSwitch = false;
    let needsGuestSwitch = false;

    if (!guestHasAlive && !hostHasAlive) {
      gameOver = true;
      win = 'draw';
      remainingLogs.push({
        id: Math.random().toString(),
        text: 'Todos os Pokémon de ambos os treinadores foram derrotados! Temos um empate!',
        variant: 'faint'
      });
    } else if (!guestHasAlive) {
      gameOver = true;
      win = 'host';
    } else if (!hostHasAlive) {
      gameOver = true;
      win = 'guest';
    } else {
      // Neither team completely wiped out
      if (hostFainted) {
        needsHostSwitch = true;
      }
      if (guestFainted) {
        if (isBotMode) {
          const aliveIndices = newGuestTeam
            .map((p, idx) => ({ p, idx }))
            .filter((x) => !x.p.fainted && x.p.currentHp > 0);
          if (aliveIndices.length > 0) {
            const activePlayer = newHostTeam[hostActive];
            const scored = aliveIndices.map(({ p, idx }) => {
              const bestOffense = Math.max(
                1,
                ...p.moves.map((m) =>
                  (m.pp ?? m.maxPp) > 0 && activePlayer
                    ? getTypeEffectiveness(m.type, activePlayer.types) * (m.power || 40)
                    : 0
                )
              );
              const incomingRisk = activePlayer
                ? Math.max(0.5, ...activePlayer.types.map((t) => getTypeEffectiveness(t, p.types)))
                : 1;
              return { idx, score: bestOffense / incomingRisk };
            });
            scored.sort((a, b) => b.score - a.score);
            botNextIndex = scored[0].idx;
          }
        } else {
          needsGuestSwitch = true;
        }
      }
    }

    // Assemble comprehensive actionLogs for backward compatibility
    const actionLogs: TurnLog[] = [...initialLogs];
    for (const ev of attackEvents) {
      if (ev.startLogs) actionLogs.push(...ev.startLogs);
      if (ev.impactLogs) actionLogs.push(...ev.impactLogs);
    }
    actionLogs.push(...remainingLogs);

    const syncPayload = {
      actionLogs,
      initialLogs,
      remainingLogs,
      updatedHostTeam: newHostTeam,
      updatedGuestTeam: newGuestTeam,
      hostActiveIndex: hostActive,
      guestActiveIndex: guestActive,
      isGameOver: gameOver,
      winnerId: win,
      attackEvents,
      needsHostSwitch,
      needsGuestSwitch,
      botNextIndex
    };

    if (!isBotMode) {
      peerServiceRef.current?.send({
        type: 'SYNC_TURN',
        results: syncPayload
      });
    }

    applyTurnSync(syncPayload);
  };

  const applyTurnSync = (res: {
    actionLogs: TurnLog[];
    initialLogs?: TurnLog[];
    remainingLogs?: TurnLog[];
    updatedHostTeam: BattlePokemon[];
    updatedGuestTeam: BattlePokemon[];
    hostActiveIndex: number;
    guestActiveIndex: number;
    isGameOver: boolean;
    winnerId?: 'host' | 'guest' | 'draw';
    attackEvents?: AttackAnimationEvent[];
    needsHostSwitch?: boolean;
    needsGuestSwitch?: boolean;
    botNextIndex?: number;
  }) => {
    // Reset action refs
    playerActionRef.current = null;
    opponentActionRef.current = null;

    const turnEpoch = battleEpochRef.current;

    // Keep waiting state active while animating turn
    setIsAnimating(true);
    isAnimatingRef.current = true;
    setIsWaitingOpponent(true);
    pendingOpponentForcedSwitchRef.current = null;
    pendingMyFaintSwitchRef.current = false;

    // If switches occurred, apply active indexes immediately so the swapped Pokémon is shown
    const nextPlayerIdx = isHostRef.current ? res.hostActiveIndex : res.guestActiveIndex;
    const nextOpponentIdx = isHostRef.current ? res.guestActiveIndex : res.hostActiveIndex;
    setPlayerActiveIndex(nextPlayerIdx);
    playerActiveIndexRef.current = nextPlayerIdx;
    setOpponentActiveIndex(nextOpponentIdx);
    opponentActiveIndexRef.current = nextOpponentIdx;

    const events = res.attackEvents || [];

    // Show initial logs (Turn number + switches) immediately, or fallback to actionLogs
    if (res.initialLogs && res.initialLogs.length > 0) {
      setLogs((prev) => [...prev, ...res.initialLogs!]);
    } else if (events.length === 0) {
      setLogs((prev) => [...prev, ...res.actionLogs]);
    }

    // Helper to apply instant HP damage on impact of each individual attack
    const applyDamageFromEvent = (ev: AttackAnimationEvent) => {
      const isDefenderHost = ev.defenderRole === 'host';
      const isLocalDefender = isHostRef.current ? isDefenderHost : !isDefenderHost;
      const targetIdx = typeof ev.defenderIndex === 'number'
        ? ev.defenderIndex
        : (isLocalDefender ? playerActiveIndexRef.current : opponentActiveIndexRef.current);

      if (isLocalDefender) {
        setPlayerTeam((prevTeam) => {
          const nextTeam = prevTeam.map((poke, idx) => {
            if (idx !== targetIdx) return poke;
            const newHp = typeof ev.defenderRemainingHp === 'number'
              ? ev.defenderRemainingHp
              : Math.max(0, poke.currentHp - ev.damage);
            return {
              ...poke,
              currentHp: newHp,
              fainted: newHp <= 0
            };
          });
          playerTeamRef.current = nextTeam;
          return nextTeam;
        });
      } else {
        setOpponentTeam((prevTeam) => {
          const nextTeam = prevTeam.map((poke, idx) => {
            if (idx !== targetIdx) return poke;
            const newHp = typeof ev.defenderRemainingHp === 'number'
              ? ev.defenderRemainingHp
              : Math.max(0, poke.currentHp - ev.damage);
            return {
              ...poke,
              currentHp: newHp,
              fainted: newHp <= 0
            };
          });
          opponentTeamRef.current = nextTeam;
          return nextTeam;
        });
      }
    };

    const finalize = () => {
      if (turnEpoch !== battleEpochRef.current) return;

      // Append any remaining logs (e.g. knocked out before attacking, game over, bot replacement)
      if (res.initialLogs && res.remainingLogs && res.remainingLogs.length > 0) {
        setLogs((prev) => [...prev, ...res.remainingLogs!]);
      }

      const nextPlayer = isHostRef.current ? res.updatedHostTeam : res.updatedGuestTeam;
      const nextOpponent = isHostRef.current ? res.updatedGuestTeam : res.updatedHostTeam;

      setPlayerTeam(nextPlayer);
      playerTeamRef.current = nextPlayer;

      setOpponentTeam(nextOpponent);
      opponentTeamRef.current = nextOpponent;

      const pendingOppIdx = pendingOpponentForcedSwitchRef.current;
      pendingOpponentForcedSwitchRef.current = null;

      if (pendingOppIdx !== null) {
        setOpponentActiveIndex(pendingOppIdx);
        opponentActiveIndexRef.current = pendingOppIdx;
        const switchedPoke = nextOpponent[pendingOppIdx];
        addLog(`🔄 ${opponentNameRef.current || 'Oponente'} enviou ${switchedPoke?.name || 'Pokémon'}!`, 'switch');
      }

      isAnimatingRef.current = false;
      setIsAnimating(false);

      if (res.isGameOver) {
        setIsWaitingOpponent(true);
        setTimeout(() => {
          if (turnEpoch !== battleEpochRef.current) return;
          setIsWaitingOpponent(false);
          if (res.winnerId === 'draw') {
            setWinner('draw');
          } else {
            const won = (isHostRef.current && res.winnerId === 'host') || (!isHostRef.current && res.winnerId === 'guest');
            setWinner(won ? 'player' : 'opponent');
          }
          setPhase('GAME_OVER');
        }, 1600);
        return;
      }

      // Check forced switch requirements
      const myFaintSwitch = isHostRef.current ? !!res.needsHostSwitch : !!res.needsGuestSwitch;
      const oppFaintSwitch = isHostRef.current ? !!res.needsGuestSwitch : !!res.needsHostSwitch;
      const waitingForOppSwitch = oppFaintSwitch && res.botNextIndex === undefined && pendingOppIdx === null;

      // Handle Bot Switch with a 1.6s delay so the defeated Pokémon animation is seen completely
      if (res.botNextIndex !== undefined) {
        setIsWaitingOpponent(true);
        setTimeout(() => {
          if (turnEpoch !== battleEpochRef.current) return;
          const nextIdx = res.botNextIndex!;
          setOpponentActiveIndex(nextIdx);
          opponentActiveIndexRef.current = nextIdx;
          const switchedPoke = opponentTeamRef.current[nextIdx];
          addLog(`🔄 ${opponentNameRef.current || opponentName} enviou ${switchedPoke?.name || 'Pokémon'}!`, 'switch');
          if (!mustChooseSwitchRef.current && !pendingMyFaintSwitchRef.current) {
            setIsWaitingOpponent(false);
          }
        }, 1600);
      }

      if (waitingForOppSwitch) {
        // Multiplayer opponent fainted: wait for remote peer to choose replacement
        setOpponentMustChooseSwitch(true);
        opponentMustChooseSwitchRef.current = true;
      }

      // Handle Player Forced Switch with a 1.6s delay so player watches their Pokémon fall before opening switch modal
      if (myFaintSwitch) {
        pendingMyFaintSwitchRef.current = true;
        setIsWaitingOpponent(true);
        setTimeout(() => {
          if (turnEpoch !== battleEpochRef.current) return;
          pendingMyFaintSwitchRef.current = false;
          setMustChooseSwitch(true);
          mustChooseSwitchRef.current = true;
          setIsWaitingOpponent(false);
        }, 1600);
      } else if (waitingForOppSwitch) {
        setIsWaitingOpponent(true);
      } else if (res.botNextIndex === undefined) {
        setIsWaitingOpponent(false);
      }
    };

    if (events.length === 0) {
      setTimeout(finalize, 800);
      return;
    }

    // Step 1 VFX sequence
    const ev1 = events[0];
    setCurrentAttackEvent(ev1);
    setAttackStage('lunge');
    if (res.initialLogs && ev1.startLogs && ev1.startLogs.length > 0) {
      setLogs((prev) => [...prev, ...ev1.startLogs!]);
    }

    setTimeout(() => {
      setAttackStage('projectile');
    }, 250);

    setTimeout(() => {
      setAttackStage('impact');
      // Diminui o HP do defensor IMEDIATAMENTE no impacto do 1º ataque!
      applyDamageFromEvent(ev1);
      if (res.initialLogs && ev1.impactLogs && ev1.impactLogs.length > 0) {
        setLogs((prev) => [...prev, ...ev1.impactLogs!]);
      }
    }, 700);

    setTimeout(() => {
      setAttackStage('idle');

      if (events.length > 1) {
        // Step 2 VFX sequence
        const ev2 = events[1];
        setTimeout(() => {
          setCurrentAttackEvent(ev2);
          setAttackStage('lunge');
          if (res.initialLogs && ev2.startLogs && ev2.startLogs.length > 0) {
            setLogs((prev) => [...prev, ...ev2.startLogs!]);
          }

          setTimeout(() => {
            setAttackStage('projectile');
          }, 250);

          setTimeout(() => {
            setAttackStage('impact');
            // Diminui o HP do defensor IMEDIATAMENTE no impacto do 2º ataque!
            applyDamageFromEvent(ev2);
            if (res.initialLogs && ev2.impactLogs && ev2.impactLogs.length > 0) {
              setLogs((prev) => [...prev, ...ev2.impactLogs!]);
            }
          }, 700);

          setTimeout(() => {
            setAttackStage('idle');
            setCurrentAttackEvent(null);
            finalize();
          }, 1300);
        }, 150);
      } else {
        setCurrentAttackEvent(null);
        finalize();
      }
    }, 1300);
  };

  const resetMatch = () => {
    battleEpochRef.current += 1;
    pendingOpponentForcedSwitchRef.current = null;
    pendingMyFaintSwitchRef.current = false;
    isAnimatingRef.current = false;
    setPlayerReady(false);
    setPlayerTeam([]);
    setOpponentTeam([]);
    setPlayerActiveIndex(0);
    setOpponentActiveIndex(0);
    setWinner(null);
    setIsWaitingOpponent(false);
    setIsAnimating(false);
    setMustChooseSwitch(false);
    mustChooseSwitchRef.current = false;
    setOpponentMustChooseSwitch(false);
    opponentMustChooseSwitchRef.current = false;
    playerActionRef.current = null;
    opponentActionRef.current = null;
    setTurnCount(1);
    turnCountRef.current = 1;
    setChatMessages([]);

    if (isBotMode) {
      setOpponentTeam(getRandomTeam(4));
      setOpponentReady(true);
    } else {
      setOpponentReady(false);
    }

    setLogs([{ id: Math.random().toString(), text: 'Nova partida iniciada! Escolham suas equipes.' }]);
    peerServiceRef.current?.setBattling(false);
    setPhase('TEAM_SELECT');
  };

  const handleRematch = () => {
    resetMatch();
    if (!isBotMode) {
      peerServiceRef.current?.send({ type: 'REMATCH' });
    }
  };

  // Player chooses next Pokemon when active faints
  const handleForcedSwitch = (newIndex: number) => {
    setPlayerActiveIndex(newIndex);
    playerActiveIndexRef.current = newIndex;
    setMustChooseSwitch(false);
    mustChooseSwitchRef.current = false;

    const chosenPokemon = playerTeamRef.current[newIndex];
    addLog(`🔄 ${playerNameRef.current || 'Você'} enviou ${chosenPokemon?.name || 'Pokémon'}!`, 'switch');

    if (!isBotMode) {
      peerServiceRef.current?.send({
        type: 'FORCED_SWITCH',
        pokemonIndex: newIndex
      });
    }

    if (opponentMustChooseSwitchRef.current) {
      setIsWaitingOpponent(true);
    } else {
      setIsWaitingOpponent(false);
    }
  };

  // Online 45s turn timer (auto-acts if player is AFK)
  const shouldRunTurnTimer =
    !isBotMode &&
    phase === 'BATTLE' &&
    !isAnimating &&
    (mustChooseSwitch || !isWaitingOpponent);

  useEffect(() => {
    if (!shouldRunTurnTimer) {
      setTurnTimeLeft(null);
      return;
    }

    setTurnTimeLeft(45);
    const interval = setInterval(() => {
      setTurnTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [shouldRunTurnTimer, turnCount, mustChooseSwitch]);

  useEffect(() => {
    if (turnTimeLeft !== 0 || !shouldRunTurnTimer) return;

    if (mustChooseSwitchRef.current) {
      const aliveIdx = playerTeamRef.current.findIndex((p) => !p.fainted && p.currentHp > 0);
      if (aliveIdx !== -1) {
        addLog('⏱️ Tempo esgotado! Troca automática realizada.', 'switch');
        handleForcedSwitch(aliveIdx);
      }
    } else if (!isWaitingOpponent) {
      const activePoke = playerTeamRef.current[playerActiveIndexRef.current];
      const validMoves = (activePoke?.moves || [])
        .map((m, idx) => ({ m, idx }))
        .filter((x) => (x.m.pp ?? x.m.maxPp) > 0);
      addLog('⏱️ Tempo esgotado! Ação automática selecionada.', 'normal');
      if (validMoves.length > 0) {
        handleSelectAction({ type: 'MOVE', moveIndex: validMoves[0].idx });
      } else {
        handleSelectAction({ type: 'STRUGGLE' });
      }
    }
  }, [turnTimeLeft, shouldRunTurnTimer, isWaitingOpponent]);

  // Surrender / Forfeit battle
  const handleSurrender = () => {
    if (phase !== 'BATTLE') return;

    addLog(`${playerName} desistiu da partida!`, 'faint');

    if (!isBotMode) {
      peerServiceRef.current?.send({
        type: 'SURRENDER',
        playerName: playerNameRef.current || 'Treinador'
      });
    }

    setWinner('opponent');
    setPhase('GAME_OVER');
    setIsWaitingOpponent(false);
    setIsAnimating(false);
    setMustChooseSwitch(false);
    mustChooseSwitchRef.current = false;
    setOpponentMustChooseSwitch(false);
    opponentMustChooseSwitchRef.current = false;
  };

  // Leave Room & return to Lobby
  const handleLeaveRoom = () => {
    if (!isBotMode && peerServiceRef.current) {
      try {
        peerServiceRef.current.setBattling(false);
        peerServiceRef.current.send({
          type: 'LEAVE_ROOM',
          playerName: playerNameRef.current || 'Treinador'
        });
        peerServiceRef.current.destroy();
      } catch (err) {
        console.error('Error leaving room:', err);
      }
      peerServiceRef.current = null;
    }

    battleEpochRef.current += 1;
    pendingOpponentForcedSwitchRef.current = null;
    pendingMyFaintSwitchRef.current = false;
    isAnimatingRef.current = false;
    setRoomId('');
    setPhase('LOBBY');
    setPlayerTeam([]);
    setOpponentTeam([]);
    setPlayerActiveIndex(0);
    setOpponentActiveIndex(0);
    setPlayerReady(false);
    setOpponentReady(false);
    setOpponentName('');
    setIsBotMode(false);
    setIsWaitingOpponent(false);
    setIsAnimating(false);
    setMustChooseSwitch(false);
    mustChooseSwitchRef.current = false;
    setOpponentMustChooseSwitch(false);
    opponentMustChooseSwitchRef.current = false;
    setWinner(null);
    setChatMessages([]);
    setLogs([{ id: Math.random().toString(), text: 'Bem-vindo à Arena Pokémon! Prepare seus melhores Pokémon.' }]);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('sala');
      window.history.replaceState({}, '', url.pathname);
    }
  };

  return (
    <div
      className={cn(
        'w-full bg-cobble-950',
        phase === 'BATTLE' || phase === 'GAME_OVER' || phase === 'LOBBY'
          ? 'h-[calc(100vh-2.5rem)] md:h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-4.5rem)] max-h-screen overflow-hidden flex flex-col p-1 sm:p-2'
          : 'min-h-[calc(100vh-5rem)] py-6'
      )}
    >
      {phase === 'LOBBY' && (
        <BattleLobby
          playerName={playerName}
          setPlayerName={setPlayerName}
          roomId={roomId}
          isHost={isHost}
          statusText={statusText}
          isConnecting={isConnecting}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onPlayBot={handlePlayBot}
          publicArenas={publicArenas}
          isScanningArenas={isScanningArenas}
          onRefreshArenas={refreshPublicArenas}
        />
      )}

      {phase === 'TEAM_SELECT' && (
        <TeamSelect
          playerName={playerName}
          opponentName={opponentName}
          opponentReady={opponentReady || isBotMode}
          onConfirmTeam={handleConfirmTeam}
          roomId={roomId}
          isHost={isHost}
          isBotMode={isBotMode}
          onLeaveRoom={handleLeaveRoom}
        />
      )}

      {(phase === 'BATTLE' || phase === 'GAME_OVER') && (
        <BattleArena
          isHost={isHost}
          playerName={playerName}
          opponentName={opponentName}
          playerTeam={playerTeam}
          opponentTeam={opponentTeam}
          playerActiveIndex={playerActiveIndex}
          opponentActiveIndex={opponentActiveIndex}
          logs={logs}
          isWaitingOpponent={isWaitingOpponent}
          isAnimating={isAnimating}
          isGameOver={phase === 'GAME_OVER'}
          winner={winner}
          onSelectAction={handleSelectAction}
          onRematch={handleRematch}
          chatMessages={chatMessages}
          onSendMessage={handleSendMessage}
          currentAttackEvent={currentAttackEvent}
          attackStage={attackStage}
          onSurrender={handleSurrender}
          onLeaveRoom={handleLeaveRoom}
          mustChooseSwitch={mustChooseSwitch}
          opponentMustChooseSwitch={opponentMustChooseSwitch}
          onForcedSwitch={handleForcedSwitch}
          turnTimeLeft={turnTimeLeft}
        />
      )}

      {phase === 'ROOM_FULL' && (
        <div className="max-w-md mx-auto px-4 py-14 text-center">
          <div className="bg-cobble-900/95 border-2 border-red-500/60 rounded-3xl p-8 shadow-2xl backdrop-blur-md space-y-6">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 animate-pulse">
              <Users className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-red-500/20 text-red-400 font-mono text-xs font-bold uppercase tracking-wider border border-red-500/30">
                Capacidade Máxima Atingida
              </span>
              <h2 className="text-2xl font-black text-white">
                Esta Sala Está Cheia!
              </h2>
              <p className="text-xs sm:text-sm text-cobble-300 leading-relaxed">
                A sala <span className="font-mono text-yellow-400 font-bold bg-cobble-950 px-2 py-0.5 rounded border border-cobble-700">{roomId}</span> já possui 2 treinadores duelando no modo 1v1.
              </p>
              <p className="text-xs text-cobble-400">
                Você pode criar uma nova sala para desafiar outro amigo ou treinar contra a I.A.!
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                onClick={handleLeaveRoom}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 font-black py-2.5 rounded-xl text-white shadow-lg text-xs"
              >
                Voltar e Criar Minha Própria Sala
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
