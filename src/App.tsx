import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';

const Lottery = lazy(() => import('./pages/Lottery'));
const Pokedex = lazy(() => import('./pages/Pokedex'));
const PokemonDetails = lazy(() => import('./pages/PokemonDetails'));
const History = lazy(() => import('./pages/History'));
const Favorites = lazy(() => import('./pages/Favorites'));
const LootTable = lazy(() => import('./pages/LootTable'));
const Guide = lazy(() => import('./pages/Guide'));
const Arena = lazy(() => import('./pages/Arena'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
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
            <Route path="arena" element={<Arena />} />
            <Route path="favoritos" element={<Favorites />} />
            <Route path="historico" element={<History />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
