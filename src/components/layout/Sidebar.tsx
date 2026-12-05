import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import {
  Menu, X, Dices, Book, History, Star, Package, Compass, Swords, Scale, Search, Shield,
  ChevronLeft, ChevronRight, ChevronDown, Globe, Apple, Bone, Disc, Dna, Layers, Briefcase, Download
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { useLocalStorage } from '../../hooks/useLocalStorage';

export const LOOT_CATEGORIES = [
  { id: 'by-item', name: 'Por Itens', icon: Package },
  { id: 'by-pokemon', name: 'Por Pokémon', icon: Layers },
] as const;

export const GUIDE_CATEGORIES = [
  { id: 'atlas', name: 'Biomas', icon: Globe },
  { id: 'cobbleworkers', name: 'Cobbleworkers', icon: Briefcase },
  { id: 'raids', name: 'Raids', icon: Swords },
  { id: 'types', name: 'Tipos', icon: Shield },
  { id: 'evolutions', name: 'Evoluções', icon: Compass },
  { id: 'berries', name: 'Bagas', icon: Apple },
  { id: 'fossils', name: 'Fósseis', icon: Bone },
  { id: 'pokeballs', name: 'Poké Balls', icon: Disc },
  { id: 'natures', name: 'Natures', icon: Dna },
] as const;

interface NavItemDef {
  name: string;
  href: string;
  icon: typeof Dices;
  badge?: string;
}

const PLAY_NAV_ITEMS: NavItemDef[] = [
  { name: 'Sorteio', href: '/sorteio', icon: Dices },
  { name: 'Batalha 1v1', href: '/arena', icon: Swords },
];

const ENCYCLOPEDIA_NAV_ITEMS: NavItemDef[] = [
  { name: 'Instalação', href: '/instalacao', icon: Download },
  { name: 'Pokédex', href: '/pokedex', icon: Book },
  { name: 'Comparador', href: '/comparar', icon: Scale },
];

const PERSONAL_NAV_ITEMS: NavItemDef[] = [
  { name: 'Favoritos', href: '/favoritos', icon: Star },
  { name: 'Histórico', href: '/historico', icon: History },
];

export default function Sidebar({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useLocalStorage<boolean>('pokesumas-sidebar-expanded', false);
  const [favorites] = useLocalStorage<number[]>('cobblemon-favorites', []);
  const [history] = useLocalStorage<unknown[]>('cobblemon-history', []);

  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isLootActive = location.pathname.startsWith('/loot');
  const currentLootView = searchParams.get('view') || 'by-item';

  const isGuideActive = location.pathname.startsWith('/guia') || location.pathname.startsWith('/guide');
  const currentTab = searchParams.get('tab') || 'atlas';

  const [openSection, setOpenSection] = useState<'loot' | 'guide' | null>(() => {
    if (isLootActive) return 'loot';
    if (isGuideActive) return 'guide';
    return null;
  });

  useEffect(() => {
    if (isLootActive) setOpenSection('loot');
    else if (isGuideActive) setOpenSection('guide');
  }, [isLootActive, isGuideActive]);

  const toggleSection = (section: 'loot' | 'guide') => {
    setOpenSection((prev) => (prev === section ? null : section));
  };

  useEffect(() => {
    document.body.classList.remove('font-pixel', 'font-modern');
  }, []);

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isMobileOpen]);

  const getPersonalCount = (href: string): number => {
    if (href === '/favoritos') return favorites.length;
    if (href === '/historico') return history.length;
    return 0;
  };

  const renderDesktopLink = (item: NavItemDef, count?: number) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.href}
        to={item.href}
        className={({ isActive }) =>
          cn(
            'group relative flex items-center rounded-2xl transition-all duration-200 font-bold',
            isExpanded ? 'px-3.5 py-2.5 gap-3 text-sm' : 'p-3 justify-center text-base',
            isActive
              ? 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-950 shadow-lg shadow-yellow-500/20 font-black'
              : 'text-cobble-300 hover:text-white hover:bg-cobble-800/80 border border-transparent hover:border-cobble-700/60'
          )
        }
      >
        {({ isActive }) => (
          <>
            <div className="relative shrink-0">
              <Icon className={cn('transition-transform group-hover:scale-110', isExpanded ? 'w-5 h-5' : 'w-6 h-6')} />
              {!isExpanded && count !== undefined && count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-yellow-400 text-yellow-950 text-[9px] font-black flex items-center justify-center shadow">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </div>

            {isExpanded && <span className="truncate flex-1">{item.name}</span>}

            {isExpanded && item.badge && (
              <span
                className={cn(
                  'text-[10px] px-2 py-0.5 rounded-full font-black shrink-0 border',
                  isActive
                    ? 'bg-yellow-950/15 text-yellow-950 border-yellow-950/30'
                    : 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30'
                )}
              >
                {item.badge}
              </span>
            )}

            {isExpanded && count !== undefined && count > 0 && (
              <span
                className={cn(
                  'text-[10px] px-2 py-0.5 rounded-full font-black shrink-0',
                  isActive
                    ? 'bg-yellow-950/20 text-yellow-950'
                    : 'bg-cobble-800 text-cobble-200 border border-cobble-700'
                )}
              >
                {count}
              </span>
            )}

            {!isExpanded && (
              <div className="absolute left-full ml-3 px-3 py-1.5 bg-cobble-800 border border-cobble-600 text-white text-xs font-bold rounded-xl shadow-2xl opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-150 whitespace-nowrap z-50 flex items-center gap-1.5">
                <span>{item.name}</span>
                {item.badge && (
                  <span className="text-[10px] bg-yellow-400 text-yellow-950 px-1.5 py-0.5 rounded font-black">
                    {item.badge}
                  </span>
                )}
                {count !== undefined && count > 0 && (
                  <span className="text-[10px] bg-cobble-700 text-yellow-300 px-1.5 py-0.5 rounded font-black">
                    {count}
                  </span>
                )}
              </div>
            )}
          </>
        )}
      </NavLink>
    );
  };

  const renderMobileLink = (item: NavItemDef, count?: number) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.href}
        to={item.href}
        onClick={() => setIsMobileOpen(false)}
        className={({ isActive }) =>
          cn(
            'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all',
            isActive
              ? 'bg-yellow-400 text-yellow-950 shadow-md font-black shadow-yellow-500/20'
              : 'text-cobble-200 hover:bg-cobble-800 hover:text-white'
          )
        }
      >
        {({ isActive }) => (
          <>
            <div className="flex items-center gap-3">
              <Icon className="w-5 h-5" />
              <span>{item.name}</span>
            </div>
            {item.badge && (
              <span
                className={cn(
                  'text-[10px] px-2 py-0.5 rounded-full font-bold border',
                  isActive
                    ? 'bg-yellow-950/15 text-yellow-950 border-yellow-950/30'
                    : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
                )}
              >
                {item.badge}
              </span>
            )}
            {count !== undefined && count > 0 && (
              <span
                className={cn(
                  'text-[10px] px-2 py-0.5 rounded-full font-black',
                  isActive
                    ? 'bg-yellow-950/20 text-yellow-950'
                    : 'bg-cobble-800 text-cobble-200 border border-cobble-700'
                )}
              >
                {count}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <>
      {/* MOBILE TOP BAR (Hidden on desktop) */}
      <header className="md:hidden sticky top-0 z-50 bg-cobble-900/95 backdrop-blur-md border-b border-cobble-700 px-4 py-3 grid grid-cols-3 items-center shadow-xl">
        <div className="flex justify-start">
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 text-cobble-200 hover:text-white rounded-lg hover:bg-cobble-800 transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        <Link to="/sorteio" className="flex items-center justify-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-yellow-500/20 border border-yellow-500/40 flex items-center justify-center shadow-inner p-1 shrink-0">
            <img src="/sea-lion-pokemon-transparent.png" alt="PokeSumas" className="w-6 h-6 object-contain" />
          </div>
          <span className="text-xl font-black italic tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-yellow-500">
            PokeSumas
          </span>
        </Link>

        <div className="flex justify-end">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="p-2 text-cobble-200 hover:text-yellow-400 rounded-lg hover:bg-cobble-800 transition-colors"
              aria-label="Buscar no site"
            >
              <Search className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {/* MOBILE OVERLAY DRAWER */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileOpen(false)}
          />

          <div className="relative w-72 max-w-[85vw] bg-cobble-900 border-r border-cobble-700/80 h-full flex flex-col justify-between p-4 z-10 shadow-2xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-cobble-800 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-yellow-500/20 border border-yellow-500/40 flex items-center justify-center p-1">
                    <img src="/sea-lion-pokemon-transparent.png" alt="PokeSumas" className="w-7 h-7 object-contain" />
                  </div>
                  <span className="text-xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-yellow-500">
                    PokeSumas
                  </span>
                </div>
                <button
                  onClick={() => setIsMobileOpen(false)}
                  className="p-1.5 text-cobble-400 hover:text-white rounded-lg hover:bg-cobble-800"
                  aria-label="Fechar menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {onOpenSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileOpen(false);
                    onOpenSearch();
                  }}
                  className="w-full mb-4 px-3.5 py-2.5 rounded-xl bg-cobble-950/80 hover:bg-cobble-800 text-cobble-300 hover:text-white border border-cobble-700/80 flex items-center justify-between text-xs font-bold"
                >
                  <span className="flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-yellow-400" />
                    Buscar Pokémon, itens, guias...
                  </span>
                </button>
              )}

              <nav className="space-y-4">
                {/* Jogar */}
                <div className="space-y-1">
                  <div className="px-3 text-[10px] font-black uppercase tracking-wider text-cobble-400">
                    Jogar
                  </div>
                  {PLAY_NAV_ITEMS.map((item) => renderMobileLink(item))}
                </div>

                {/* Enciclopédia */}
                <div className="space-y-1">
                  <div className="px-3 text-[10px] font-black uppercase tracking-wider text-cobble-400">
                    Ajuda
                  </div>
                  {ENCYCLOPEDIA_NAV_ITEMS.map((item) => renderMobileLink(item))}

                  {/* Drops / Loot Mobile Accordion */}
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleSection('loot')}
                      className={cn(
                        'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer',
                        isLootActive
                          ? 'bg-yellow-400 text-yellow-950 font-black shadow-md shadow-yellow-500/20'
                          : 'text-cobble-200 hover:bg-cobble-800 hover:text-white'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Package className="w-5 h-5 shrink-0" />
                        <span>Drops / Loot</span>
                      </div>
                      <ChevronDown
                        className={cn('w-4 h-4 transition-transform duration-200', openSection === 'loot' && 'rotate-180')}
                      />
                    </button>

                    {openSection === 'loot' && (
                      <div className="pl-4 pr-1 py-1 space-y-1 border-l-2 border-cobble-700/80 ml-4">
                        {LOOT_CATEGORIES.map((cat) => {
                          const CatIcon = cat.icon;
                          const isSubActive = isLootActive && currentLootView === cat.id;
                          return (
                            <NavLink
                              key={cat.id}
                              to={`/loot?view=${cat.id}`}
                              onClick={() => setIsMobileOpen(false)}
                              className={cn(
                                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold transition-all',
                                isSubActive
                                  ? 'bg-yellow-400 text-yellow-950 font-black shadow-sm shadow-yellow-500/20'
                                  : 'text-cobble-300 hover:text-white hover:bg-cobble-800'
                              )}
                            >
                              <CatIcon className={cn('w-4 h-4 shrink-0', isSubActive ? 'text-yellow-950' : 'text-yellow-400')} />
                              <span>{cat.name}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Guia Cobblemon Mobile Accordion */}
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleSection('guide')}
                      className={cn(
                        'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer',
                        isGuideActive
                          ? 'bg-yellow-400 text-yellow-950 font-black shadow-md shadow-yellow-500/20'
                          : 'text-cobble-200 hover:bg-cobble-800 hover:text-white'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Compass className="w-5 h-5 shrink-0" />
                        <span>Guia Cobblemon</span>
                      </div>
                      <ChevronDown
                        className={cn('w-4 h-4 transition-transform duration-200', openSection === 'guide' && 'rotate-180')}
                      />
                    </button>

                    {openSection === 'guide' && (
                      <div className="pl-4 pr-1 py-1 space-y-1 border-l-2 border-cobble-700/80 ml-4">
                        {GUIDE_CATEGORIES.map((cat) => {
                          const CatIcon = cat.icon;
                          const isSubActive = isGuideActive && currentTab === cat.id;
                          return (
                            <NavLink
                              key={cat.id}
                              to={`/guia?tab=${cat.id}`}
                              onClick={() => setIsMobileOpen(false)}
                              className={cn(
                                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold transition-all',
                                isSubActive
                                  ? 'bg-yellow-400 text-yellow-950 font-black shadow-sm shadow-yellow-500/20'
                                  : 'text-cobble-300 hover:text-white hover:bg-cobble-800'
                              )}
                            >
                              <CatIcon className={cn('w-4 h-4 shrink-0', isSubActive ? 'text-yellow-950' : 'text-yellow-400')} />
                              <span>{cat.name}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Pessoal */}
                <div className="space-y-1">
                  <div className="px-3 text-[10px] font-black uppercase tracking-wider text-cobble-400">
                    Pessoal
                  </div>
                  {PERSONAL_NAV_ITEMS.map((item) => renderMobileLink(item, getPersonalCount(item.href)))}
                </div>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* DESKTOP FIXED SIDEBAR */}
      <aside
        className={cn(
          'hidden md:flex fixed top-0 bottom-0 left-0 z-40 bg-cobble-900/95 backdrop-blur-md border-r border-cobble-700/80 flex-col justify-between transition-all duration-300 shadow-2xl',
          isExpanded ? 'w-64 overflow-hidden' : 'w-20 overflow-visible'
        )}
      >
        {/* Top: Logo & Main Nav */}
        <div className={cn('flex flex-col flex-1 min-h-0', isExpanded ? 'overflow-hidden' : 'overflow-visible')}>
          {/* Header */}
          <div className="h-16 flex items-center px-4 border-b border-cobble-700/80 justify-between shrink-0">
            {isExpanded ? (
              <Link to="/sorteio" className="flex items-center gap-3 min-w-0 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400/20 to-amber-600/10 border border-yellow-500/40 flex items-center justify-center shrink-0 shadow-lg shadow-yellow-500/10 p-1 group-hover:scale-105 transition-transform">
                  <img src="/sea-lion-pokemon-transparent.png" alt="PokeSumas" className="w-8 h-8 object-contain" />
                </div>
                <div className="truncate">
                  <h1 className="text-xl font-black italic tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-500">
                    PokeSumas
                  </h1>
                </div>
              </Link>
            ) : (
              <div className="w-full flex justify-center">
                <div
                  onClick={() => setIsExpanded(true)}
                  className="w-11 h-11 rounded-xl bg-gradient-to-br from-yellow-400/20 to-amber-600/10 border border-yellow-500/40 flex items-center justify-center shadow-lg shadow-yellow-500/10 group cursor-pointer hover:scale-105 transition-transform p-1.5"
                  title="PokeSumas - Clique para expandir"
                >
                  <img src="/sea-lion-pokemon-transparent.png" alt="PokeSumas" className="w-8 h-8 object-contain group-hover:scale-110 transition-transform" />
                </div>
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <nav
            className={cn(
              'p-3 space-y-1.5 flex-1 min-h-0',
              isExpanded ? 'overflow-y-auto overflow-x-hidden custom-scrollbar' : 'overflow-visible'
            )}
          >
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                title="Busca Universal (Ctrl+K)"
                className={cn(
                  'group relative w-full flex items-center rounded-2xl transition-all duration-200 font-bold bg-cobble-950/80 hover:bg-cobble-800 text-cobble-300 hover:text-white border border-cobble-700/80 hover:border-yellow-400/50 cursor-pointer mb-2',
                  isExpanded ? 'px-3.5 py-2.5 justify-between text-xs' : 'p-3 justify-center'
                )}
              >
                <span className="flex items-center gap-3">
                  <Search className={cn('shrink-0 text-yellow-400', isExpanded ? 'w-4 h-4' : 'w-5 h-5')} />
                  {isExpanded && <span>Buscar...</span>}
                </span>
                {isExpanded && (
                  <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cobble-900 border border-cobble-700 text-cobble-400">
                    Ctrl+K
                  </kbd>
                )}
                {!isExpanded && (
                  <div className="absolute left-full ml-3 px-3 py-1.5 bg-cobble-800 border border-cobble-600 text-white text-xs font-bold rounded-xl shadow-2xl opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-150 whitespace-nowrap z-50 flex items-center gap-2">
                    <span>Busca Universal</span>
                    <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cobble-900 border border-cobble-700 text-yellow-300">
                      Ctrl+K
                    </kbd>
                  </div>
                )}
              </button>
            )}

            {/* Section: Jogar */}
            {isExpanded && (
              <div className="px-3 pt-1 pb-0.5 text-[10px] font-black uppercase tracking-wider text-cobble-400">
                Jogar
              </div>
            )}
            {PLAY_NAV_ITEMS.map((item) => renderDesktopLink(item))}

            {/* Section: Enciclopédia */}
            {isExpanded ? (
              <div className="px-3 pt-3 pb-0.5 text-[10px] font-black uppercase tracking-wider text-cobble-400">
                Ajuda
              </div>
            ) : (
              <div className="border-t border-cobble-800/80 my-1.5" />
            )}
            {ENCYCLOPEDIA_NAV_ITEMS.map((item) => renderDesktopLink(item))}

            {/* DROPS / LOOT */}
            {isExpanded ? (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleSection('loot')}
                  className={cn(
                    'w-full group relative flex items-center rounded-2xl transition-all duration-200 font-bold px-3.5 py-2.5 gap-3 text-sm cursor-pointer justify-between',
                    isLootActive
                      ? 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-950 shadow-lg shadow-yellow-500/20 font-black'
                      : 'text-cobble-300 hover:text-white hover:bg-cobble-800/80 border border-transparent hover:border-cobble-700/60'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Package className="w-5 h-5 shrink-0 transition-transform group-hover:scale-110" />
                    <span className="truncate">Drops / Loot</span>
                  </div>
                  <ChevronDown
                    className={cn('w-4 h-4 shrink-0 transition-transform duration-200', openSection === 'loot' && 'rotate-180')}
                  />
                </button>

                {openSection === 'loot' && (
                  <div className="pl-3.5 pr-1 py-0.5 space-y-0.5 border-l-2 border-cobble-700/70 ml-5 my-0.5">
                    {LOOT_CATEGORIES.map((cat) => {
                      const CatIcon = cat.icon;
                      const isSubActive = isLootActive && currentLootView === cat.id;
                      return (
                        <NavLink
                          key={cat.id}
                          to={`/loot?view=${cat.id}`}
                          className={cn(
                            'flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all',
                            isSubActive
                              ? 'bg-yellow-400 text-yellow-950 font-black shadow-md shadow-yellow-500/20'
                              : 'text-cobble-300 hover:text-white hover:bg-cobble-800/80'
                          )}
                        >
                          <CatIcon className={cn('w-4 h-4 shrink-0', isSubActive ? 'text-yellow-950' : 'text-yellow-400')} />
                          <span className="truncate">{cat.name}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="relative group">
                <button
                  type="button"
                  onClick={() => {
                    setIsExpanded(true);
                    setOpenSection('loot');
                  }}
                  className={cn(
                    'w-full flex items-center justify-center p-3 rounded-2xl transition-all duration-200 font-bold cursor-pointer',
                    isLootActive
                      ? 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-950 shadow-lg shadow-yellow-500/20 font-black'
                      : 'text-cobble-300 hover:text-white hover:bg-cobble-800/80 border border-transparent hover:border-cobble-700/60'
                  )}
                  title="Drops / Loot"
                >
                  <Package className="w-6 h-6 shrink-0 transition-transform group-hover:scale-110" />
                </button>

                {/* Flyout Popover on Hover */}
                <div className="absolute left-full ml-3 top-0 bg-cobble-900 border border-cobble-700 text-white rounded-2xl shadow-2xl p-2 w-48 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-150 z-50">
                  <div className="px-3 py-1.5 border-b border-cobble-800 mb-1 flex items-center justify-between">
                    <span className="text-xs font-black text-yellow-400 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5" /> Drops / Loot
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {LOOT_CATEGORIES.map((cat) => {
                      const CatIcon = cat.icon;
                      const isSubActive = isLootActive && currentLootView === cat.id;
                      return (
                        <NavLink
                          key={cat.id}
                          to={`/loot?view=${cat.id}`}
                          className={cn(
                            'flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all',
                            isSubActive
                              ? 'bg-yellow-400 text-yellow-950 font-black'
                              : 'text-cobble-300 hover:text-white hover:bg-cobble-800'
                          )}
                        >
                          <CatIcon className={cn('w-3.5 h-3.5 shrink-0', isSubActive ? 'text-yellow-950' : 'text-yellow-400')} />
                          <span>{cat.name}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* GUIA COBBLEMON */}
            {isExpanded ? (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleSection('guide')}
                  className={cn(
                    'w-full group relative flex items-center rounded-2xl transition-all duration-200 font-bold px-3.5 py-2.5 gap-3 text-sm cursor-pointer justify-between',
                    isGuideActive
                      ? 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-950 shadow-lg shadow-yellow-500/20 font-black'
                      : 'text-cobble-300 hover:text-white hover:bg-cobble-800/80 border border-transparent hover:border-cobble-700/60'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Compass className="w-5 h-5 shrink-0 transition-transform group-hover:scale-110" />
                    <span className="truncate">Guia Cobblemon</span>
                  </div>
                  <ChevronDown
                    className={cn('w-4 h-4 shrink-0 transition-transform duration-200', openSection === 'guide' && 'rotate-180')}
                  />
                </button>

                {openSection === 'guide' && (
                  <div className="pl-3.5 pr-1 py-0.5 space-y-0.5 border-l-2 border-cobble-700/70 ml-5 my-0.5">
                    {GUIDE_CATEGORIES.map((cat) => {
                      const CatIcon = cat.icon;
                      const isSubActive = isGuideActive && currentTab === cat.id;
                      return (
                        <NavLink
                          key={cat.id}
                          to={`/guia?tab=${cat.id}`}
                          className={cn(
                            'flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all',
                            isSubActive
                              ? 'bg-yellow-400 text-yellow-950 font-black shadow-md shadow-yellow-500/20'
                              : 'text-cobble-300 hover:text-white hover:bg-cobble-800/80'
                          )}
                        >
                          <CatIcon className={cn('w-4 h-4 shrink-0', isSubActive ? 'text-yellow-950' : 'text-yellow-400')} />
                          <span className="truncate">{cat.name}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="relative group">
                <button
                  type="button"
                  onClick={() => {
                    setIsExpanded(true);
                    setOpenSection('guide');
                  }}
                  className={cn(
                    'w-full flex items-center justify-center p-3 rounded-2xl transition-all duration-200 font-bold cursor-pointer',
                    isGuideActive
                      ? 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-950 shadow-lg shadow-yellow-500/20 font-black'
                      : 'text-cobble-300 hover:text-white hover:bg-cobble-800/80 border border-transparent hover:border-cobble-700/60'
                  )}
                  title="Guia Cobblemon"
                >
                  <Compass className="w-6 h-6 shrink-0 transition-transform group-hover:scale-110" />
                </button>

                {/* Flyout Popover on Hover */}
                <div className="absolute left-full ml-3 top-0 bg-cobble-900 border border-cobble-700 text-white rounded-2xl shadow-2xl p-2 w-52 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-150 z-50">
                  <div className="px-3 py-1.5 border-b border-cobble-800 mb-1 flex items-center justify-between">
                    <span className="text-xs font-black text-yellow-400 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5" /> Guia Cobblemon
                    </span>
                    <span className="text-[10px] text-cobble-400 font-mono">8 guias</span>
                  </div>
                  <div className="space-y-0.5">
                    {GUIDE_CATEGORIES.map((cat) => {
                      const CatIcon = cat.icon;
                      const isSubActive = isGuideActive && currentTab === cat.id;
                      return (
                        <NavLink
                          key={cat.id}
                          to={`/guia?tab=${cat.id}`}
                          className={cn(
                            'flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all',
                            isSubActive
                              ? 'bg-yellow-400 text-yellow-950 font-black'
                              : 'text-cobble-300 hover:text-white hover:bg-cobble-800'
                          )}
                        >
                          <CatIcon className={cn('w-3.5 h-3.5 shrink-0', isSubActive ? 'text-yellow-950' : 'text-yellow-400')} />
                          <span>{cat.name}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Section: Pessoal */}
            {isExpanded ? (
              <div className="px-3 pt-3 pb-0.5 text-[10px] font-black uppercase tracking-wider text-cobble-400">
                Pessoal
              </div>
            ) : (
              <div className="border-t border-cobble-800/80 my-1.5" />
            )}
            {PERSONAL_NAV_ITEMS.map((item) => renderDesktopLink(item, getPersonalCount(item.href)))}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-cobble-700/80 shrink-0">
          {isExpanded ? (
            <button
              onClick={() => setIsExpanded(false)}
              className="w-full py-2 px-3 rounded-xl bg-cobble-800/40 hover:bg-cobble-800 text-cobble-400 hover:text-white border border-cobble-700/40 transition-colors flex items-center justify-between text-xs font-bold cursor-pointer"
              title="Recolher Menu"
            >
              <span>Recolher Menu</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex flex-col items-center">
              <button
                onClick={() => setIsExpanded(true)}
                className="p-2.5 rounded-xl bg-cobble-800/40 hover:bg-cobble-800 text-cobble-400 hover:text-white border border-cobble-700/40 transition-colors flex items-center justify-center cursor-pointer"
                title="Expandir Menu"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
