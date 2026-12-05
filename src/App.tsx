import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import Layout from './components/layout/Layout';

const Lottery = lazy(() => import('./pages/Lottery'));
const Pokedex = lazy(() => import('./pages/Pokedex'));
const PokemonDetails = lazy(() => import('./pages/PokemonDetails'));
const History = lazy(() => import('./pages/History'));
const Favorites = lazy(() => import('./pages/Favorites'));
const LootTable = lazy(() => import('./pages/LootTable'));
const Guide = lazy(() => import('./pages/Guide'));
const Install = lazy(() => import('./pages/Install'));
const Arena = lazy(() => import('./pages/Arena'));
const Compare = lazy(() => import('./pages/Compare'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <span className="text-xs font-black uppercase tracking-widest text-yellow-400 bg-yellow-400/10 border border-yellow-400/30 px-3 py-1 rounded-full mb-4">
        Erro 404
      </span>
      <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">
        Página não encontrada
      </h1>
      <p className="text-cobble-300 max-w-md mb-6 text-sm sm:text-base">
        A rota que você tentou acessar não existe ou foi movida.
      </p>
      <Link
        to="/sorteio"
        className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-yellow-950 font-black text-sm transition-colors"
      >
        Voltar para o início
      </Link>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/sorteio" replace />} />
            <Route path="sorteio" element={<Lottery />} />
            <Route path="pokedex" element={<Pokedex />} />
            <Route path="pokemon/:id" element={<PokemonDetails />} />
            <Route path="loot" element={<LootTable />} />
            <Route path="guia" element={<Guide />} />
            <Route path="guide" element={<Guide />} />
            <Route path="instalacao" element={<Install />} />
            <Route path="tutorial" element={<Navigate to="/instalacao" replace />} />
            <Route path="arena" element={<Arena />} />
            <Route path="comparar" element={<Compare />} />
            <Route path="favoritos" element={<Favorites />} />
            <Route path="historico" element={<History />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
