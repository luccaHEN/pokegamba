import { useState, useMemo } from 'react';
import { Shield, Swords, RotateCcw, Sparkles } from 'lucide-react';
import { TYPE_CHART, getTypeEffectiveness } from '../../utils/battleEngine';
import type { PokemonType } from '../../types/battle';
import { PokemonTypeBadge, formatPokemonType } from '../pokemon/PokemonTypeBadge';
import { cn } from '../../utils/cn';

const ALL_TYPES = Object.keys(TYPE_CHART) as PokemonType[];

export function TypeChartGuideView() {
  const [selectedTypes, setSelectedTypes] = useState<PokemonType[]>(['fire']);

  const toggleType = (type: PokemonType) => {
    setSelectedTypes((prev) => {
      if (prev.includes(type)) {
        return prev.filter((t) => t !== type);
      }
      if (prev.length >= 2) {
        return [prev[1], type];
      }
      return [...prev, type];
    });
  };

  // Offensive effectiveness for each selected type (1 or 2)
  const offensiveBreakdowns = useMemo(() => {
    return selectedTypes.map((atkType) => {
      const superEffective: PokemonType[] = [];
      const notVeryEffective: PokemonType[] = [];
      const noEffect: PokemonType[] = [];

      for (const defType of ALL_TYPES) {
        const mult = TYPE_CHART[atkType]?.[defType] ?? 1;
        if (mult > 1) superEffective.push(defType);
        else if (mult === 0) noEffect.push(defType);
        else if (mult < 1) notVeryEffective.push(defType);
      }

      return { atkType, superEffective, notVeryEffective, noEffect };
    });
  }, [selectedTypes]);

  // Defensive effectiveness (supports single or dual-type combinations!)
  const defensiveBreakdown = useMemo(() => {
    if (selectedTypes.length === 0) return null;
    const quadWeak: PokemonType[] = [];
    const weak: PokemonType[] = [];
    const resist: PokemonType[] = [];
    const quadResist: PokemonType[] = [];
    const immune: PokemonType[] = [];

    for (const atkType of ALL_TYPES) {
      const mult = getTypeEffectiveness(atkType, selectedTypes);
      if (mult === 0) immune.push(atkType);
      else if (mult >= 4) quadWeak.push(atkType);
      else if (mult > 1) weak.push(atkType);
      else if (mult <= 0.25) quadResist.push(atkType);
      else if (mult < 1) resist.push(atkType);
    }

    return { quadWeak, weak, resist, quadResist, immune };
  }, [selectedTypes]);

  return (
    <div className="space-y-6">
      {/* Header & Type Selector */}
      <div className="bg-cobble-900/70 border border-cobble-700/80 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-yellow-400 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Tabela de Vantagens & Fraquezas
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Escolha 1 ou 2 Tipos
            </h2>
            <p className="text-xs sm:text-sm text-cobble-300 mt-0.5">
              Clique em um tipo para ver suas vantagens de ataque e defesa, ou combine 2 tipos para simular um Pokémon de tipagem dupla.
            </p>
          </div>

          {selectedTypes.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedTypes([])}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cobble-800 hover:bg-cobble-700 text-xs font-bold text-cobble-200 border border-cobble-600 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpar seleção
            </button>
          )}
        </div>

        {/* 18 Types Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-2">
          {ALL_TYPES.map((type) => {
            const isSelected = selectedTypes.includes(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleType(type)}
                className={cn(
                  'p-1.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center',
                  isSelected
                    ? 'bg-yellow-400/20 border-yellow-400 ring-2 ring-yellow-400/40 scale-[1.03]'
                    : 'bg-cobble-950/70 border-cobble-800 hover:border-cobble-600 opacity-85 hover:opacity-100'
                )}
              >
                <PokemonTypeBadge type={type} className="w-full justify-center" />
              </button>
            );
          })}
        </div>

        {/* Active Selection Summary */}
        {selectedTypes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-cobble-800">
            <span className="text-xs font-bold text-cobble-400">Selecionado:</span>
            {selectedTypes.map((t) => (
              <PokemonTypeBadge key={t} type={t} />
            ))}
            {selectedTypes.length === 2 && (
              <span className="text-xs text-cobble-400 ml-1">
                (Tipagem dupla: {formatPokemonType(selectedTypes[0])} / {formatPokemonType(selectedTypes[1])})
              </span>
            )}
          </div>
        )}
      </div>

      {selectedTypes.length === 0 ? (
        <div className="bg-cobble-900/40 border border-cobble-800 rounded-2xl p-12 text-center text-cobble-400">
          <p className="text-base font-bold">Selecione pelo menos 1 tipo acima para ver as vantagens e fraquezas.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* DEFENSIVE CARD */}
          {defensiveBreakdown && (
            <div className="bg-cobble-900/70 border border-cobble-700/80 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-cobble-800 pb-3">
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-sky-400" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Defendendo</h3>
                  <p className="text-xs text-cobble-400">
                    Quanto dano um Pokémon {selectedTypes.map(formatPokemonType).join(' / ')} recebe
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {defensiveBreakdown.quadWeak.length > 0 && (
                  <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 space-y-2">
                    <span className="text-xs font-black text-red-300 uppercase tracking-wider block">
                      Fraqueza Extrema (4x dano)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {defensiveBreakdown.quadWeak.map((t) => (
                        <PokemonTypeBadge key={t} type={t} />
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 space-y-2">
                  <span className="text-xs font-black text-red-300 uppercase tracking-wider block">
                    Fraco contra (2x dano)
                  </span>
                  {defensiveBreakdown.weak.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {defensiveBreakdown.weak.map((t) => (
                        <PokemonTypeBadge key={t} type={t} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-cobble-400 italic">Nenhuma fraqueza 2x.</p>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                  <span className="text-xs font-black text-emerald-300 uppercase tracking-wider block">
                    Resiste a (0.5x{defensiveBreakdown.quadResist.length > 0 ? ' / 0.25x' : ''} dano)
                  </span>
                  {defensiveBreakdown.resist.length > 0 || defensiveBreakdown.quadResist.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {defensiveBreakdown.quadResist.map((t) => (
                        <div key={t} className="inline-flex items-center gap-1">
                          <PokemonTypeBadge type={t} />
                          <span className="text-[10px] font-mono font-black text-emerald-300">0.25x</span>
                        </div>
                      ))}
                      {defensiveBreakdown.resist.map((t) => (
                        <PokemonTypeBadge key={t} type={t} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-cobble-400 italic">Nenhuma resistência.</p>
                  )}
                </div>

                {defensiveBreakdown.immune.length > 0 && (
                  <div className="p-3 rounded-xl bg-cobble-950/80 border border-cobble-700 space-y-2">
                    <span className="text-xs font-black text-yellow-400 uppercase tracking-wider block">
                      Imune a (0x dano)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {defensiveBreakdown.immune.map((t) => (
                        <PokemonTypeBadge key={t} type={t} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* OFFENSIVE CARD */}
          {offensiveBreakdowns.length > 0 && (
            <div className="bg-cobble-900/70 border border-cobble-700/80 rounded-2xl p-5 space-y-5">
              <div className="flex items-center gap-2 border-b border-cobble-800 pb-3">
                <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center">
                  <Swords className="w-5 h-5 text-orange-400" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Atacando com {selectedTypes.map(formatPokemonType).join(' / ')}
                  </h3>
                  <p className="text-xs text-cobble-400">
                    Efetividade dos golpes de {selectedTypes.length === 2 ? 'cada tipo selecionado' : `tipo ${formatPokemonType(selectedTypes[0])}`}
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {offensiveBreakdowns.map(({ atkType, superEffective, notVeryEffective, noEffect }) => (
                  <div key={atkType} className="space-y-2.5">
                    {selectedTypes.length === 2 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-cobble-300">Golpes do tipo</span>
                        <PokemonTypeBadge type={atkType} />
                      </div>
                    )}

                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                      <span className="text-xs font-black text-emerald-300 uppercase tracking-wider block">
                        Super Efetivo contra (2x dano)
                      </span>
                      {superEffective.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {superEffective.map((t) => (
                            <PokemonTypeBadge key={t} type={t} />
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-cobble-400 italic">Nenhum tipo toma 2x.</p>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                      <span className="text-xs font-black text-amber-300 uppercase tracking-wider block">
                        Pouco Efetivo contra (0.5x dano)
                      </span>
                      {notVeryEffective.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {notVeryEffective.map((t) => (
                            <PokemonTypeBadge key={t} type={t} />
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-cobble-400 italic">Nenhum tipo resiste.</p>
                      )}
                    </div>

                    {noEffect.length > 0 && (
                      <div className="p-3 rounded-xl bg-cobble-950/80 border border-cobble-700 space-y-2">
                        <span className="text-xs font-black text-red-400 uppercase tracking-wider block">
                          Não afeta / Imune (0x dano)
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {noEffect.map((t) => (
                            <PokemonTypeBadge key={t} type={t} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
