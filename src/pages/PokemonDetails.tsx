import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, Ruler, Weight, Shield, Sword, Heart, Zap, ArrowUp, Sparkles, 
  ShieldAlert, ZapOff, Compass, Swords, GitFork, Briefcase 
} from 'lucide-react';
import { pokeApi } from '../services/pokeapi';
import type { Pokemon, PokemonSpecies } from '../types/pokemon';
import { PokemonTypeBadge } from '../components/pokemon/PokemonTypeBadge';
import { Button } from '../components/ui/Button';
import { cn } from '../utils/cn';
import { SmogonBuilds } from '../components/pokemon/SmogonBuilds';
import { PokemonAbilities } from '../components/pokemon/PokemonAbilities';
import { PokemonLearnset } from '../components/pokemon/PokemonLearnset';
import { CobblemonSpawns } from '../components/pokemon/CobblemonSpawns';
import { CobbleworkersJobs } from '../components/pokemon/CobbleworkersJobs';
import { PokemonRaids } from '../components/pokemon/PokemonRaids';
import { REGIONAL_OBTAIN_GUIDE } from '../data/regionalForms';
import { COBBLEMON_NATURES } from '../data/natures';
import { TYPE_CHART, getTypeEffectiveness } from '../utils/battleEngine';
import type { PokemonType } from '../types/battle';
import raticateImg from '../assets/raticate.png';
import {
  countEvolutionNodes,
  extractSpeciesIdFromUrl,
  findNextEvolutions,
  formatEvolutionDetail,
} from '../utils/evolution';
import type { EvolutionChainNode, EvolutionDetail } from '../utils/evolution';

export default function PokemonDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [pokemon, setPokemon] = useState<Pokemon | null>(null);
  const [species, setSpecies] = useState<PokemonSpecies | null>(null);
  const [evolutionTree, setEvolutionTree] = useState<EvolutionChainNode | null>(null);
  const [weaknesses, setWeaknesses] = useState<{ type: string; multiplier: number }[]>([]);
  const [resistances, setResistances] = useState<{ type: string; multiplier: number }[]>([]);
  const [immunities, setImmunities] = useState<string[]>([]);
  
  // Variations / Regional Forms
  const [varieties, setVarieties] = useState<{ name: string; label: string; isDefault: boolean }[]>([]);
  const [selectedForm, setSelectedForm] = useState<string>('');

  // Nature selector for stat highlight
  const [selectedNature, setSelectedNature] = useState<string>('none');
  
  const [isShiny, setIsShiny] = useState(() => searchParams.get('shiny') === 'true');
  const [loading, setLoading] = useState(true);

  // Tab Navigation State (3 clean views)
  const [activeTab, setActiveTab] = useState<'overview' | 'pasture' | 'combat'>('overview');

  const calculateTypeMatchups = (p: Pokemon) => {
    const defenderTypes = p.types.map((t) => t.type.name as PokemonType);
    const weak: { type: string; multiplier: number }[] = [];
    const resist: { type: string; multiplier: number }[] = [];
    const immune: string[] = [];

    for (const atkType of Object.keys(TYPE_CHART) as PokemonType[]) {
      const mult = getTypeEffectiveness(atkType, defenderTypes);
      if (mult > 1) weak.push({ type: atkType, multiplier: mult });
      else if (mult < 1 && mult > 0) resist.push({ type: atkType, multiplier: mult });
      else if (mult === 0) immune.push(atkType);
    }

    weak.sort((a, b) => b.multiplier - a.multiplier);
    resist.sort((a, b) => a.multiplier - b.multiplier);

    setWeaknesses(weak);
    setResistances(resist);
    setImmunities(immune);
  };

  const formatFormLabel = (rawName: string, baseName: string): string => {
    if (rawName === baseName) return 'Forma Padrão / Clássica';
    const sub = rawName.replace(`${baseName}-`, '');
    const map: Record<string, string> = {
      'hisui': 'Hisuian (Hisui)',
      'alola': 'Alolan (Alola)',
      'galar': 'Galarian (Galar)',
      'paldea': 'Paldean (Paldea)',
      'mega': 'Mega Evolução',
      'mega-x': 'Mega Evolução X',
      'mega-y': 'Mega Evolução Y',
      'gmax': 'Gigantamax',
      'origin': 'Forma Origem',
      'therian': 'Forma Therian',
      'incarnate': 'Forma Incarnate',
      'crowned': 'Crowned Form',
      'bloodmoon': 'Bloodmoon',
      'totem': 'Totem'
    };
    return map[sub] || sub.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  // Switch between form variations
  const handleSwitchForm = async (formName: string) => {
    if (formName === selectedForm) return;
    try {
      setLoading(true);
      const newPokemonData = await pokeApi.getPokemon(formName);
      setPokemon(newPokemonData);
      setSelectedForm(formName);
      calculateTypeMatchups(newPokemonData);
    } catch (err) {
      console.error('Erro ao trocar de variação:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      try {
        setLoading(true);
        const p = await pokeApi.getPokemon(id);
        const s = await pokeApi.getPokemonSpecies(id);
        setPokemon(p);
        setSpecies(s);
        setSelectedForm(p.name);

        // Process Varieties / Regional Forms
        if (s.varieties && s.varieties.length > 1) {
          const formattedVarieties = s.varieties.map(v => ({
            name: v.pokemon.name,
            label: formatFormLabel(v.pokemon.name, s.name),
            isDefault: v.is_default
          }));
          setVarieties(formattedVarieties);
        } else {
          setVarieties([]);
        }

        // Fetch Evolution Chain
        setEvolutionTree(null);
        if (s.evolution_chain?.url) {
          const chainId = s.evolution_chain.url.split('/').filter(Boolean).pop();
          if (chainId) {
            const chainData = await pokeApi.get<any>(`/evolution-chain/${chainId}`);

            const buildNode = async (node: any): Promise<EvolutionChainNode | null> => {
              const speciesName: string = node.species.name;
              const speciesId = extractSpeciesIdFromUrl(node.species.url);
              const pokemonData = await pokeApi
                .getPokemon(speciesId ?? speciesName)
                .catch(() => null);
              if (!pokemonData) return null;

              const children = await Promise.all(
                (node.evolves_to || []).map((child: any) => buildNode(child))
              );

              return {
                speciesId: speciesId ?? pokemonData.id,
                speciesName,
                pokemon: pokemonData,
                evolutionDetails: (node.evolution_details || []) as EvolutionDetail[],
                evolvesTo: children.filter(Boolean) as EvolutionChainNode[],
              };
            };

            const tree = await buildNode(chainData.chain);
            setEvolutionTree(tree);
          }
        }

        // Calculate Type Matchups for default form
        calculateTypeMatchups(p);

      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
    setIsShiny(searchParams.get('shiny') === 'true');
  }, [id, searchParams]);

  if (loading) {
    return <div className="flex justify-center items-center h-64"><div className="animate-pulse w-16 h-16 bg-cobble-700 rounded-full"></div></div>;
  }

  if (!pokemon || !species) {
    return <div className="text-center text-red-400">Pokémon não encontrado.</div>;
  }

  const nextEvolutions = findNextEvolutions(evolutionTree, species.id);

  const description = species.flavor_text_entries.find(f => f.language.name === 'en')?.flavor_text.replace(/\f/g, ' ') || 'No description available.';

  const statIcons: Record<string, any> = {
    'hp': Heart,
    'attack': Sword,
    'defense': Shield,
    'special-attack': Zap,
    'special-defense': Shield,
    'speed': ArrowUp
  };

  const statColors: Record<string, string> = {
    'hp': 'bg-green-500',
    'attack': 'bg-red-500',
    'defense': 'bg-blue-500',
    'special-attack': 'bg-purple-500',
    'special-defense': 'bg-indigo-500',
    'speed': 'bg-yellow-500'
  };

  const isRaticate = pokemon.id === 20 || pokemon.name === 'raticate' || pokemon.name === 'raticate-alola';

  const currentSprite = isRaticate
    ? raticateImg
    : isShiny 
    ? (pokemon.sprites.other['official-artwork'].front_shiny || pokemon.sprites.front_shiny)
    : (pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default);

  return (
    <div className="relative max-w-5xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500 pb-12">
      <Button variant="ghost" onClick={() => navigate(-1)} className="text-cobble-300 hover:text-white">
        <ArrowLeft className="w-5 h-5 mr-2" /> Voltar
      </Button>

      {/* Main Pokémon Card */}
      <div className="w-full bg-cobble-900/85 backdrop-blur-md rounded-3xl border border-cobble-700/80 shadow-2xl overflow-hidden">
        {/* 2-Column Hero */}
        <div className="grid grid-cols-1 md:grid-cols-12 border-b border-cobble-700/70 bg-gradient-to-br from-cobble-850 via-cobble-900 to-cobble-950">
          {/* Left: Sprite Stage */}
          <div className="md:col-span-5 relative p-6 sm:p-8 flex items-center justify-center bg-[radial-gradient(circle_at_center,_rgba(51,65,85,0.35),_transparent_70%)] border-b md:border-b-0 md:border-r border-cobble-700/60">
            <span className="absolute top-4 left-5 text-4xl font-black font-mono text-white/10 tracking-tighter select-none">
              #{String(pokemon.id).padStart(4, '0')}
            </span>

            <button
              onClick={() => setIsShiny(!isShiny)}
              className={cn(
                "absolute top-4 right-4 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border shadow-md z-20",
                isShiny
                  ? "bg-yellow-400 text-yellow-950 border-yellow-300 hover:bg-yellow-300"
                  : "bg-cobble-800/90 text-cobble-300 border-cobble-600 hover:bg-cobble-700 hover:text-yellow-400"
              )}
              title="Ver versão Shiny"
            >
              <Sparkles className="w-4 h-4" />
              {isShiny ? 'Shiny' : 'Normal'}
            </button>

            <img
              key={currentSprite}
              src={currentSprite}
              alt={pokemon.name}
              className="h-52 w-52 sm:h-60 sm:w-60 object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.65)] z-10 hover:scale-105 transition-transform duration-300"
            />
          </div>

          {/* Right: Core Identity & Quick Info */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-3xl sm:text-4xl font-black capitalize text-white tracking-tight">
                  {pokemon.name.replace('-', ' ')}
                </h1>
                <div className="flex items-center gap-3 bg-cobble-950/70 px-3.5 py-2 rounded-xl border border-cobble-700/70 text-xs font-mono">
                  <span className="flex items-center gap-1.5 text-cobble-200">
                    <Ruler className="w-3.5 h-3.5 text-cobble-400" />
                    {pokemon.height / 10} m
                  </span>
                  <span className="text-cobble-700">|</span>
                  <span className="flex items-center gap-1.5 text-cobble-200">
                    <Weight className="w-3.5 h-3.5 text-cobble-400" />
                    {pokemon.weight / 10} kg
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {pokemon.types.map(t => (
                  <PokemonTypeBadge key={t.type.name} type={t.type.name} className="px-3.5 py-1 text-xs shadow-sm" />
                ))}
              </div>

              <p className="text-sm sm:text-base text-cobble-200 italic border-l-2 border-yellow-400/70 pl-4 py-1 bg-cobble-950/40 rounded-r-xl">
                "{description}"
              </p>
            </div>

            {nextEvolutions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {nextEvolutions.map((nextEvo) => {
                  const req = formatEvolutionDetail(nextEvo.evolutionDetails);
                  return (
                    <Link
                      key={nextEvo.speciesId}
                      to={`/pokemon/${nextEvo.pokemon.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cobble-950/80 border border-yellow-500/40 text-xs font-bold text-yellow-200 hover:border-yellow-400 hover:bg-cobble-800 transition-all"
                    >
                      <GitFork className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                      <span>
                        Evolui para{' '}
                        <span className="capitalize text-white">
                          {nextEvo.pokemon.name.replace('-', ' ')}
                        </span>
                        {req && <span className="text-yellow-400"> ({req})</span>}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Regional Forms / Variations Selector */}
          {varieties.length > 1 && (
            <div className="p-4 sm:p-5 rounded-2xl bg-cobble-950/60 border border-cobble-700/80 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-yellow-400 flex flex-wrap items-center justify-between gap-2">
                <span>Variações & Formas Regionais</span>
                <span className="text-cobble-400 font-normal">Selecione para alternar atributos, tipos e sprites</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {varieties.map((v) => {
                  const isActive = selectedForm === v.name;
                  return (
                    <button
                      key={v.name}
                      onClick={() => handleSwitchForm(v.name)}
                      className={cn(
                        "px-3.5 py-2 rounded-xl text-xs font-bold transition-all border",
                        isActive
                          ? "bg-yellow-400 text-yellow-950 border-yellow-300 shadow-md"
                          : "bg-cobble-800 text-cobble-300 border-cobble-700 hover:border-yellow-400/50 hover:text-white"
                      )}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>

              {selectedForm && REGIONAL_OBTAIN_GUIDE[selectedForm] && (
                <div className="mt-2 p-3.5 rounded-xl bg-cobble-900/90 border border-yellow-500/30 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-yellow-400">
                      Como Obter no Cobbleverse:
                    </span>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-cobble-950 text-cobble-300 border border-cobble-800">
                      Região: {REGIONAL_OBTAIN_GUIDE[selectedForm].region}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-white">
                    {REGIONAL_OBTAIN_GUIDE[selectedForm].obtainMethod}
                  </p>
                  <p className="text-xs text-cobble-300 leading-relaxed">
                    {REGIONAL_OBTAIN_GUIDE[selectedForm].cobblemonDetails}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 3 Clean Interactive Tabs */}
          <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-cobble-950/80 border border-cobble-700/70">
            {[
              { id: 'overview' as const, label: 'Visão Geral & Spawns', icon: Compass },
              { id: 'pasture' as const, label: 'Pasture & Drops', icon: Briefcase },
              { id: 'combat' as const, label: 'Combate & Builds', icon: Swords }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex-1 min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all border',
                    isActive
                      ? 'bg-yellow-500/15 text-yellow-300 border-yellow-400/60 shadow-sm'
                      : 'bg-transparent text-cobble-300 border-transparent hover:bg-cobble-800/70 hover:text-white'
                  )}
                >
                  <Icon className={cn('w-4 h-4', isActive ? 'text-yellow-400' : 'text-cobble-400')} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-8 animate-in fade-in duration-200">
              <CobblemonSpawns pokemonId={pokemon.id} pokemonName={pokemon.name} />

              <PokemonRaids pokemonId={pokemon.id} pokemonName={pokemon.name} />

              <div className="pt-6 border-t border-cobble-700/70">
                <PokemonAbilities abilities={pokemon.abilities} />
              </div>

              {evolutionTree && countEvolutionNodes(evolutionTree) > 1 && (
                <div className="pt-6 border-t border-cobble-700/70">
                  <h3 className="text-xl font-black mb-6 text-center text-white">Linha Evolutiva</h3>
                  <div className="flex justify-center items-center bg-cobble-950/50 p-6 rounded-2xl border border-cobble-700/60 overflow-x-auto">
                    <EvolutionBranch node={evolutionTree} currentSpeciesId={species.id} />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'pasture' && (
            <div className="animate-in fade-in duration-200">
              <CobbleworkersJobs pokemonId={pokemon.id} pokemonName={pokemon.name} />
            </div>
          )}

          {activeTab === 'combat' && (
            <div className="space-y-8 animate-in fade-in duration-200">
              <div className="grid md:grid-cols-2 gap-8">
            {/* Stats */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <h3 className="text-2xl font-black flex items-center text-white">
                  Stats Base
                </h3>

                {/* Nature Selector */}
                <div className="relative">
                  <select
                    value={selectedNature}
                    onChange={(e) => setSelectedNature(e.target.value)}
                    className="appearance-none bg-cobble-900 border border-cobble-700 rounded-xl pl-3 pr-8 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-yellow-400 cursor-pointer shadow-inner"
                    title="Simular efeito de Nature nos atributos"
                  >
                    <option value="none" className="bg-cobble-900 text-white">Nature: Padrão (Sem Nature)</option>
                    {COBBLEMON_NATURES.map((nat) => (
                      <option key={nat.id} value={nat.id} className="bg-cobble-900 text-white">
                        {nat.name} ({nat.increasedStat ? `${nat.increasedStatLabel} / ${nat.decreasedStatLabel}` : 'Neutra'})
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-cobble-400 text-[10px]">▼</div>
                </div>
              </div>

              {/* Active Nature Indicator Notice */}
              {selectedNature !== 'none' && (() => {
                const currentNat = COBBLEMON_NATURES.find(n => n.id === selectedNature);
                if (!currentNat) return null;
                return (
                  <div className="mb-4 p-2.5 rounded-xl bg-cobble-900/80 border border-cobble-700 text-xs flex items-center justify-between gap-2 shadow-inner">
                    <span className="font-bold text-white">Efeito de {currentNat.name}:</span>
                    {currentNat.increasedStat ? (
                      <div className="flex items-center gap-2">
                        <span className="font-black text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/40">
                          {currentNat.increasedStatLabel}
                        </span>
                        <span className="font-black text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-500/40">
                          {currentNat.decreasedStatLabel}
                        </span>
                      </div>
                    ) : (
                      <span className="text-cobble-300 font-semibold">Atributos Neutros (0%)</span>
                    )}
                  </div>
                );
              })()}

              <div className="space-y-5">
                {pokemon.stats.map(s => {
                  const Icon = statIcons[s.stat.name] || Heart;
                  const currentNat = COBBLEMON_NATURES.find(n => n.id === selectedNature);
                  const isBoosted = currentNat?.increasedStat === s.stat.name;
                  const isReduced = currentNat?.decreasedStat === s.stat.name;

                  let color = statColors[s.stat.name] || 'bg-blue-500';
                  if (isBoosted) color = 'bg-emerald-500';
                  if (isReduced) color = 'bg-red-500';

                  const percentage = Math.min(100, (s.base_stat / 255) * 100);
                  
                  return (
                    <div key={s.stat.name}>
                      <div className="flex justify-between items-center mb-2 text-sm">
                        <span className={cn(
                          "flex items-center capitalize font-bold transition-colors",
                          isBoosted ? "text-emerald-400 font-black" : isReduced ? "text-red-400 font-black" : "text-cobble-300"
                        )}>
                          <Icon className="w-4 h-4 mr-2" /> 
                          {s.stat.name.replace('-', ' ')}
                          {isBoosted && <span className="ml-1.5 text-[10px] px-1.5 py-0.2 bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 rounded uppercase font-black tracking-wide">+10%</span>}
                          {isReduced && <span className="ml-1.5 text-[10px] px-1.5 py-0.2 bg-red-950/80 text-red-300 border border-red-500/40 rounded uppercase font-black tracking-wide">-10%</span>}
                        </span>
                        <span className={cn(
                          "font-black text-white transition-colors",
                          isBoosted ? "text-emerald-300" : isReduced ? "text-red-300" : ""
                        )}>
                          {s.base_stat}
                        </span>
                      </div>
                      <div className="h-3 w-full bg-cobble-900 rounded-full overflow-hidden border border-cobble-800 shadow-inner">
                        <div 
                          className={`h-full rounded-full ${color} shadow-[0_0_10px_rgba(255,255,255,0.3)] transition-all duration-300`} 
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Combat Matchups */}
            <div className="space-y-6">
              <h3 className="text-2xl font-black mb-6 flex items-center text-white">
                Combate (Dano Recebido)
              </h3>
              
              <div className="bg-red-500/10 border-2 border-red-500/20 rounded-2xl p-5">
                <h4 className="font-bold text-red-400 mb-3 flex items-center text-sm uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 mr-2" /> Fraquezas (Dano Recebido)
                </h4>
                <div className="flex flex-wrap gap-2">
                  {weaknesses.length > 0 ? weaknesses.map(w => (
                    <div
                      key={w.type}
                      className="inline-flex items-center gap-1.5 bg-cobble-950/80 border border-red-500/30 rounded-xl p-1 pr-2.5"
                    >
                      <PokemonTypeBadge type={w.type} />
                      <span
                        className={cn(
                          'text-xs font-mono font-black',
                          w.multiplier >= 4 ? 'text-red-300' : 'text-amber-300'
                        )}
                      >
                        {w.multiplier}x
                      </span>
                    </div>
                  )) : <span className="text-cobble-400 text-sm font-bold">Nenhuma fraqueza extrema!</span>}
                </div>
              </div>

              <div className="bg-green-500/10 border-2 border-green-500/20 rounded-2xl p-5">
                <h4 className="font-bold text-green-400 mb-3 flex items-center text-sm uppercase tracking-wider">
                  <Shield className="w-4 h-4 mr-2" /> Resistências (Dano Reduzido)
                </h4>
                <div className="flex flex-wrap gap-2">
                  {resistances.length > 0 ? resistances.map(r => (
                    <div
                      key={r.type}
                      className="inline-flex items-center gap-1.5 bg-cobble-950/80 border border-emerald-500/30 rounded-xl p-1 pr-2.5"
                    >
                      <PokemonTypeBadge type={r.type} />
                      <span
                        className={cn(
                          'text-xs font-mono font-black',
                          r.multiplier <= 0.25 ? 'text-emerald-300' : 'text-green-400'
                        )}
                      >
                        {r.multiplier}x
                      </span>
                    </div>
                  )) : <span className="text-cobble-400 text-sm font-bold">Nenhuma resistência.</span>}
                </div>
              </div>

              {immunities.length > 0 && (
                <div className="bg-cobble-900 border-2 border-cobble-700 rounded-2xl p-5">
                  <h4 className="font-bold text-cobble-300 mb-3 flex items-center text-sm uppercase tracking-wider">
                    <ZapOff className="w-4 h-4 mr-2" /> Imunidades (0x Dano)
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {immunities.map(i => (
                      <div
                        key={i}
                        className="inline-flex items-center gap-1.5 bg-cobble-950/80 border border-cobble-700 rounded-xl p-1 pr-2.5"
                      >
                        <PokemonTypeBadge type={i} />
                        <span className="text-xs font-mono font-black text-cobble-400">0x</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-6 border-t border-cobble-700/70">
            <SmogonBuilds pokemonName={pokemon.name} />
          </div>

          <div className="pt-6 border-t border-cobble-700/70">
            <PokemonLearnset moves={pokemon.moves} />
          </div>
        </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EvolutionBranch({
  node,
  currentSpeciesId,
}: {
  node: EvolutionChainNode;
  currentSpeciesId: number;
}) {
  const { pokemon: evo, speciesId, evolvesTo } = node;
  const isCurrent = speciesId === currentSpeciesId;
  const sprite =
    evo.id === 20 || evo.name === 'raticate' || evo.name === 'raticate-alola'
      ? raticateImg
      : evo.sprites.other['official-artwork'].front_default || evo.sprites.front_default;

  return (
    <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6">
      <Link to={`/pokemon/${evo.id}`} className="group flex flex-col items-center shrink-0">
        <div
          className={cn(
            "w-24 h-24 md:w-28 md:h-28 rounded-full flex items-center justify-center p-4 transition-all duration-300 border-4 shadow-xl",
            isCurrent
              ? "bg-blue-500/20 border-blue-500 scale-110"
              : "bg-cobble-800 border-cobble-600 group-hover:border-blue-400 group-hover:scale-105"
          )}
        >
          <img
            src={sprite}
            alt={evo.name}
            className="w-full h-full object-contain drop-shadow-md"
          />
        </div>
        <span className="mt-3 font-bold capitalize text-cobble-200 group-hover:text-white transition-colors text-center">
          {evo.name.replace('-', ' ')}
        </span>
      </Link>

      {evolvesTo.length > 0 && (
        <div className={cn("flex flex-col gap-5", evolvesTo.length > 1 && "items-start")}>
          {evolvesTo.map((child) => {
            const requirement = formatEvolutionDetail(child.evolutionDetails);
            return (
              <div
                key={child.speciesId}
                className="flex flex-col md:flex-row items-center gap-3 md:gap-5"
              >
                <div className="flex flex-col items-center gap-1.5 min-w-[84px]">
                  {requirement && (
                    <span className="px-2.5 py-1 rounded-lg bg-cobble-800 border border-yellow-500/40 text-yellow-300 text-xs font-extrabold whitespace-nowrap shadow-sm">
                      {requirement}
                    </span>
                  )}
                  <ArrowLeft className="w-6 h-6 text-cobble-500 -rotate-90 md:rotate-180" />
                </div>
                <EvolutionBranch node={child} currentSpeciesId={currentSpeciesId} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
