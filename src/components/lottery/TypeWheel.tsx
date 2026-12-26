import {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';
import { ALL_POKEMON_TYPES, getTypeIconUrl, getTypeVisualMeta } from '../../utils/typeMeta';
import { formatPokemonType, PokemonTypeBadge } from '../pokemon/PokemonTypeBadge';

export interface TypeWheelHandle {
  spin: () => void;
}

interface TypeWheelProps {
  types?: string[];
  selectedType?: string | null;
  isSpinning?: boolean;
  onSpinStart?: () => void;
  onSpinComplete: (winnerType: string) => void;
  disabled?: boolean;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  className?: string;
  size?: number;
}

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!sharedAudioContext) {
      sharedAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (sharedAudioContext.state === 'suspended') {
      sharedAudioContext.resume();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

function playWheelTick(speedFactor: number = 1) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const freq = 660 + Math.min(speedFactor * 280, 380);
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(170, ctx.currentTime + 0.02);
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.02);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.02);
  } catch {
    // ignore audio playback restriction errors
  }
}

function playWheelVictory() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const notes = [
      { freq: 523.25, time: 0, dur: 0.1 },
      { freq: 659.25, time: 0.09, dur: 0.1 },
      { freq: 783.99, time: 0.18, dur: 0.13 },
      { freq: 1046.5, time: 0.28, dur: 0.35 },
    ];
    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, ctx.currentTime + n.time);
      gain.gain.setValueAtTime(0.11, ctx.currentTime + n.time);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.time + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + n.time);
      osc.stop(ctx.currentTime + n.time + n.dur);
    });
  } catch {
    // ignore audio playback restriction errors
  }
}

function adjustHexColor(color: string, amount: number): string {
  const clamp = (val: number) => Math.min(Math.max(val, 0), 255);
  let hex = color.replace('#', '');
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(hex, 16);
  const r = clamp((num >> 16) + amount);
  const g = clamp(((num >> 8) & 0xff) + amount);
  const b = clamp((num & 0xff) + amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const TypeWheel = forwardRef<TypeWheelHandle, TypeWheelProps>(function TypeWheel(
  {
    types,
    selectedType = null,
    isSpinning = false,
    onSpinStart,
    onSpinComplete,
    disabled = false,
    soundEnabled = true,
    onToggleSound,
    className,
    size = 360,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef<number>(0);
  const animFrameIdRef = useRef<number | null>(null);
  const lastPegIndexRef = useRef<number>(-1);
  const needleAngleRef = useRef<number>(0);
  const iconImagesRef = useRef<Record<string, HTMLImageElement>>({});

  const [internalSpinning, setInternalSpinning] = useState(false);
  const [livePreviewType, setLivePreviewType] = useState<string>('');
  const [iconsLoadedTick, setIconsLoadedTick] = useState(0);
  const isCurrentlySpinning = isSpinning || internalSpinning;

  const displayTypes = useMemo(() => {
    return types !== undefined ? types : [...ALL_POKEMON_TYPES];
  }, [types]);

  const numSlices = displayTypes.length;
  const sliceAngle = numSlices > 0 ? (2 * Math.PI) / numSlices : 0;

  const drawWheel = useCallback(
    (currentRotation: number, needleTilt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cx = size / 2;
      const cy = size / 2;
      const radius = Math.min(cx, cy) - 22;

      ctx.clearRect(0, 0, size, size);

      if (numSlices === 0) {
        return;
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(currentRotation);

      // Outer shadow halo
      ctx.beginPath();
      ctx.arc(0, 0, radius + 9, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      // Slices
      for (let i = 0; i < numSlices; i++) {
        const typeKey = displayTypes[i];
        const meta = getTypeVisualMeta(typeKey);
        const startAngle = i * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        const isSelected = !isCurrentlySpinning && selectedType === typeKey;

        ctx.beginPath();
        if (numSlices === 1) {
          ctx.arc(0, 0, radius, 0, 2 * Math.PI);
        } else {
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius, startAngle, endAngle);
          ctx.closePath();
        }

        const gradient = ctx.createRadialGradient(0, 0, 26, 0, 0, radius);
        gradient.addColorStop(0, adjustHexColor(meta.color, 18));
        gradient.addColorStop(1, adjustHexColor(meta.color, -26));
        ctx.fillStyle = gradient;
        ctx.fill();

        ctx.strokeStyle = isSelected ? '#fde047' : '#0f172a';
        ctx.lineWidth = isSelected ? 3.5 : 2;
        ctx.stroke();

        // Label + icon inside slice (comfortably inside the outer rim)
        ctx.save();
        const midAngle = startAngle + sliceAngle / 2;
        ctx.rotate(midAngle);

        const iconImg = iconImagesRef.current[typeKey];
        const iconSize = numSlices > 14 ? 14 : 16;
        const iconCenterX = radius - 22;

        if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
          ctx.save();
          ctx.translate(iconCenterX, 0);
          // Rotate icon upright along the slice radius and give subtle dark drop shadow
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = 3;
          ctx.drawImage(iconImg, -iconSize / 2, -iconSize / 2, iconSize, iconSize);
          ctx.restore();
        } else {
          ctx.font = `${numSlices > 14 ? 11 : 13}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(meta.emoji, iconCenterX, 0);
        }

        const label = formatPokemonType(typeKey).toUpperCase();
        const fontSize = numSlices > 14 ? 9.5 : numSlices > 10 ? 11 : 12.5;
        ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.lineJoin = 'round';
        ctx.strokeText(label, radius - 35, 0);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(label, radius - 35, 0);

        ctx.restore();
      }

      // Outer golden rim
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, 2 * Math.PI);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius + 3.5, 0, 2 * Math.PI);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Golden pegs at slice borders
      if (numSlices > 1) {
        for (let i = 0; i < numSlices; i++) {
          const angle = i * sliceAngle;
          const px = Math.cos(angle) * (radius - 1);
          const py = Math.sin(angle) * (radius - 1);

          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, 2 * Math.PI);
          ctx.fillStyle = '#fef08a';
          ctx.fill();
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      ctx.restore();

      // Center Pokéball-styled hub
      ctx.save();
      ctx.translate(cx, cy);

      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, 2 * Math.PI);
      ctx.fillStyle = selectedType ? getTypeVisualMeta(selectedType).color : '#eab308';
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, 2 * Math.PI);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isCurrentlySpinning ? '...' : 'GIRAR', 0, 0);

      ctx.restore();

      // Top pointer needle
      ctx.save();
      ctx.translate(cx, cy - radius - 2);
      ctx.rotate((needleTilt * Math.PI) / 180);

      ctx.beginPath();
      ctx.moveTo(-9, -16);
      ctx.lineTo(9, -16);
      ctx.lineTo(0, 15);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-8, -18);
      ctx.lineTo(8, -18);
      ctx.lineTo(0, 13);
      ctx.closePath();
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -18, 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    },
    [displayTypes, numSlices, sliceAngle, size, selectedType, isCurrentlySpinning]
  );

  useEffect(() => {
    let isMounted = true;
    displayTypes.forEach((typeKey) => {
      if (iconImagesRef.current[typeKey]) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        iconImagesRef.current[typeKey] = img;
        if (isMounted) {
          setIconsLoadedTick((t) => t + 1);
        }
      };
      img.src = getTypeIconUrl(typeKey);
    });
    return () => {
      isMounted = false;
    };
  }, [displayTypes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    drawWheel(rotationRef.current, needleAngleRef.current);
  }, [drawWheel, size, iconsLoadedTick]);

  const getWinnerAtRotation = useCallback(
    (rot: number) => {
      if (numSlices === 0) return '';
      const pointerAngle = 1.5 * Math.PI;
      const normalized =
        (((pointerAngle - (rot % (2 * Math.PI))) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const index = Math.floor(normalized / sliceAngle) % numSlices;
      return displayTypes[index];
    },
    [displayTypes, numSlices, sliceAngle]
  );

  const handleSpin = useCallback(() => {
    if (internalSpinning || disabled || displayTypes.length === 0) return;

    onSpinStart?.();
    setInternalSpinning(true);

    const startRot = rotationRef.current;
    const minRotations = 4;
    const extraRotations = Math.random() * 2.5;
    const totalExtraAngle =
      (minRotations + extraRotations) * 2 * Math.PI + Math.random() * 2 * Math.PI;
    const targetRot = startRot + totalExtraAngle;

    const duration = 3800;
    const startTime = performance.now();
    const easeOutQuart = (x: number): number => 1 - Math.pow(1 - x, 4);

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutQuart(progress);

      const currentRot = startRot + (targetRot - startRot) * easedProgress;
      rotationRef.current = currentRot;

      const pointerAngle = 1.5 * Math.PI;
      const normalized =
        (((pointerAngle - (currentRot % (2 * Math.PI))) % (2 * Math.PI)) + 2 * Math.PI) %
        (2 * Math.PI);
      const currentPeg = Math.floor(normalized / sliceAngle);

      if (currentPeg !== lastPegIndexRef.current) {
        lastPegIndexRef.current = currentPeg;
        needleAngleRef.current = -18;
        if (soundEnabled) {
          playWheelTick(1 - progress);
        }
      } else {
        needleAngleRef.current *= 0.85;
      }

      drawWheel(currentRot, needleAngleRef.current);

      const currentType = getWinnerAtRotation(currentRot);
      setLivePreviewType(currentType);

      if (progress < 1) {
        animFrameIdRef.current = requestAnimationFrame(animate);
      } else {
        needleAngleRef.current = 0;
        drawWheel(targetRot, 0);
        const finalType = getWinnerAtRotation(targetRot);
        setInternalSpinning(false);
        setLivePreviewType('');
        if (soundEnabled) {
          playWheelVictory();
        }
        onSpinComplete(finalType);
      }
    };

    animFrameIdRef.current = requestAnimationFrame(animate);
  }, [
    internalSpinning,
    disabled,
    displayTypes.length,
    onSpinStart,
    sliceAngle,
    drawWheel,
    getWinnerAtRotation,
    soundEnabled,
    onSpinComplete,
  ]);

  useImperativeHandle(
    ref,
    () => ({
      spin: handleSpin,
    }),
    [handleSpin]
  );

  useEffect(() => {
    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, []);

  return (
    <div className={cn('flex flex-col items-center justify-center select-none w-full', className)}>
      <div className="w-full flex items-center justify-between mb-1.5 px-1 max-w-[360px]">
        <div className="flex items-center gap-1.5 text-xs font-bold text-cobble-300">
          <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
          <span>
            {displayTypes.length} {displayTypes.length === 1 ? 'Tipo na Roleta' : 'Tipos na Roleta'}
          </span>
        </div>

        {onToggleSound && (
          <button
            type="button"
            onClick={onToggleSound}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-cobble-950/80 border border-cobble-700 text-[11px] font-bold text-cobble-300 hover:text-white cursor-pointer transition-colors"
            title={soundEnabled ? 'Silenciar som da roleta' : 'Ativar som da roleta'}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Som</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-red-400" />
                <span>Mudo</span>
              </>
            )}
          </button>
        )}
      </div>

      <div
        className={cn(
          'relative group transition-transform',
          !isCurrentlySpinning && !disabled ? 'cursor-pointer hover:scale-[1.01]' : 'cursor-default'
        )}
        onClick={handleSpin}
        title={!isCurrentlySpinning && !disabled ? 'Clique para girar a roleta de tipos' : undefined}
      >
        <canvas
          ref={canvasRef}
          style={{ width: `min(${size}px, 43dvh)`, height: `min(${size}px, 43dvh)` }}
          className="max-w-full aspect-square rounded-full shadow-2xl drop-shadow-[0_12px_28px_rgba(0,0,0,0.75)]"
        />

        {!isCurrentlySpinning && !disabled && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-14 h-14 rounded-full border-2 border-yellow-400/50 animate-ping opacity-25" />
          </div>
        )}
      </div>

      <div className="min-h-[28px] mt-1.5 flex items-center justify-center">
        {isCurrentlySpinning && livePreviewType ? (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cobble-950/90 border border-yellow-500/40 text-xs font-bold text-yellow-300 shadow">
            <span className="text-cobble-400">Passando:</span>
            <PokemonTypeBadge type={livePreviewType} />
          </div>
        ) : !isCurrentlySpinning && selectedType ? (
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cobble-950/90 border border-yellow-500/50 text-xs font-bold text-yellow-300 shadow">
            <span className="text-cobble-300">Último sorteado:</span>
            <PokemonTypeBadge type={selectedType} />
          </div>
        ) : (
          <p className="text-xs text-cobble-400 font-medium">
            Clique na roleta ou no botão abaixo para sortear um tipo
          </p>
        )}
      </div>
    </div>
  );
});
