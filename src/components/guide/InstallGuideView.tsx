import { useState, useEffect } from 'react';
import {
  Download,
  Trash2,
  PackagePlus,
  CheckCircle2,
  Circle,
  ExternalLink,
  Rocket,
  Cpu,
  Info,
  ZoomIn,
  X,
} from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { cn } from '../../utils/cn';

interface ComplementaryMod {
  id: string;
  name: string;
  fileHint: string;
  description: string;
  category: 'Cobblemon' | 'Utilidade' | 'Exploração' | 'Social';
  note?: string;
}

const COMPLEMENTARY_MODS: ComplementaryMod[] = [
  {
    id: 'cobbleworkers',
    name: 'Cobbleworkers',
    fileHint: 'cobbleworkers-fabric-2.0.7+1.8.3.jar',
    description: 'Permite que seus Pokémon no Pasture realizem tarefas automáticas (colher, minerar, gerar itens, etc.).',
    category: 'Cobblemon',
  },
  {
    id: 'cobblemon-smartphone',
    name: 'Cobblemon Smartphone',
    fileHint: 'cobblemon_smartphone-fabric-2.5.1.jar',
    description: 'Adiciona um smartphone para acessar PC, Healer e utilidades do Cobblemon de qualquer lugar.',
    category: 'Cobblemon',
  },
  {
    id: 'cobblemon-expeditions',
    name: 'Cobblemon Expeditions',
    fileHint: 'cobblemon-expeditions-fabric-1.8.3.jar',
    description: 'Envie Pokémon guardados no PC para expedições temporizadas em troca de recompensas e XP.',
    category: 'Cobblemon',
  },
  {
    id: 'lootr',
    name: 'Lootr',
    fileHint: 'lootr-fabric-1.21.1-1.11.38.127.jar',
    description: 'Faz com que baús de estruturas gerem loot individual para cada jogador, evitando que alguém saqueie tudo sozinho.',
    category: 'Utilidade',
  },
  {
    id: 'veinminer',
    name: 'VeinMiner + VeinMiner Hotkey',
    fileHint: 'veinminer-fabric-2.14.1+1.21.1.jar + veinminer-client-fabric-2.14.1+1.21.1.jar',
    description: 'Permite minerar veios inteiros de minério ou troncos de árvore de uma só vez usando uma tecla de atalho.',
    category: 'Utilidade',
    note: 'Inclui os 2 arquivos (VeinMiner e VeinMiner Hotkey) para 1.21.1 Fabric.',
  },
  {
    id: 'voicechat',
    name: 'Simple Voice Chat',
    fileHint: 'voicechat-fabric-1.21.1-2.6.22.jar',
    description: 'Chat de voz por proximidade integrado ao jogo para conversar com quem estiver perto.',
    category: 'Social',
  },
  {
    id: 'natures-compass',
    name: "Nature's Compass",
    fileHint: 'NaturesCompass-1.21.1-2.6.0-fabric.jar',
    description: 'Bússola especial que aponta a direção exata de qualquer bioma que você procurar.',
    category: 'Exploração',
  },
  {
    id: 'explorers-compass',
    name: "Explorer's Compass",
    fileHint: 'ExplorersCompass-1.21.1-2.6.0-fabric.jar',
    description: 'Bússola especial para localizar estruturas raras pelo mundo (templos, vilas, Trial Chambers, etc.).',
    category: 'Exploração',
  },
  {
    id: 'better-furnaces-reforged',
    name: 'Better Furnaces Reforged',
    fileHint: 'BetterFurnacesReforged-1.21.1-1.1.2518.1-fabric.jar + FactoryAPI-1.21.1-2.2.9-fabric.jar',
    description: 'Adiciona fornalhas aprimoradas (ferro, ouro, diamante, obsidiana, etc.) que fundem itens muito mais rápido e suportam upgrades.',
    category: 'Utilidade',
    note: 'Inclui os 2 arquivos (Better Furnaces Reforged e a dependência obrigatória Factory API) para 1.21.1 Fabric.',
  },
  {
    id: 'construction-wand',
    name: 'Construction Wand',
    fileHint: 'constructionwand-1.0.6+1.21.1.jar',
    description: 'Adiciona varinhas de construção que permitem colocar vários blocos de uma só vez, agilizando grandes construções.',
    category: 'Utilidade',
  },
  {
    id: 'inventory-profiles-next',
    name: 'Inventory Profiles Next',
    fileHint: 'InventoryProfilesNext-fabric-1.21.1-2.2.6.jar + libIPN-fabric-1.21.1-6.6.3.jar',
    description: 'Organiza automaticamente inventário e baús com um clique, além de repor ferramentas/blocos na hotbar.',
    category: 'Utilidade',
    note: 'Inclui os 2 arquivos (Inventory Profiles Next e a dependência obrigatória libIPN) para 1.21.1 Fabric.',
  },
  {
    id: 'corpse-graves',
    name: 'Corpse Graves',
    fileHint: 'corpsegraves-1.1.0+1.21.1.jar',
    description: 'Ao morrer, guarda seus itens e XP em um túmulo protegido com holograma para você recuperar tudo sem risco de perder o loot.',
    category: 'Utilidade',
  },
];

const STEPS = [
  { id: 'step-1', label: '1. Baixar e instalar o SKlauncher 4.0+' },
  { id: 'step-2', label: '2. Instalar o modpack COBBLEVERSE' },
  { id: 'step-3', label: '3. Abrir a aba Mods e remover o Interactic' },
  { id: 'step-4', label: '4. Baixar os mods complementares' },
] as const;

const CATEGORY_COLORS: Record<ComplementaryMod['category'], string> = {
  Cobblemon: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  Utilidade: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Exploração: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Social: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
};

export function InstallGuideView() {
  const [completedSteps, setCompletedSteps] = useLocalStorage<string[]>('pokesumas-install-steps', []);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string; caption: string } | null>(null);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const toggleStep = (id: string) => {
    setCompletedSteps((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const progress = Math.round((completedSteps.length / STEPS.length) * 100);

  return (
    <div className="space-y-6">
      {/* Header Banner + Checklist Progress */}
      <div className="bg-gradient-to-br from-cobble-900 via-cobble-900/95 to-emerald-950/30 border border-cobble-700/80 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black uppercase tracking-wider">
              <Rocket className="w-3.5 h-3.5" />
              Fabric 1.21.1 • COBBLEVERSE
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Tutorial de Instalação Passo a Passo
            </h2>
            <p className="text-sm text-cobble-300 max-w-2xl">
              Siga as etapas abaixo usando o <strong className="text-white">SKlauncher 4.0+</strong> para instalar o modpack Cobbleverse, remover o Interactic e adicionar os mods complementares direto pelo launcher.
            </p>
          </div>

          <div className="bg-cobble-950/80 border border-cobble-700/80 rounded-xl p-4 min-w-[230px] shrink-0">
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-cobble-300">Seu Progresso</span>
              <span className="text-emerald-400 font-black">
                {completedSteps.length}/{STEPS.length} ({progress}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-cobble-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-yellow-400 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Quick Interactive Checklist */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {STEPS.map((step) => {
            const done = completedSteps.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => toggleStep(step.id)}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-xl border text-left text-xs font-bold transition-all',
                  done
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-cobble-950/60 border-cobble-700/70 text-cobble-300 hover:border-cobble-500 hover:text-white'
                )}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-cobble-500 shrink-0" />
                )}
                <span className="line-clamp-2">{step.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: SKlauncher */}
      <section className="bg-cobble-900/80 border border-cobble-700/80 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center text-yellow-400 font-black shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-yellow-400">Passo 1</span>
              <h3 className="text-lg font-black text-white">Baixar e instalar o SKlauncher</h3>
            </div>
          </div>
          <a
            href="https://next.skmedix.pl/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-yellow-950 font-black text-xs transition-colors shrink-0"
          >
            Site Oficial
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <ol className="list-decimal list-inside space-y-2 text-sm text-cobble-200 leading-relaxed">
          <li>
            Acesse o site oficial do <strong className="text-white">SKlauncher 4.0+</strong> (
            <a
              href="https://next.skmedix.pl/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-1.5 py-0.5 rounded bg-cobble-950 text-yellow-300 hover:text-yellow-200 underline underline-offset-2 text-xs font-mono inline-flex items-center gap-1"
            >
              next.skmedix.pl
              <ExternalLink className="w-3 h-3" />
            </a>
            ) e clique em <strong className="text-white">Download</strong>.
          </li>
          <li>
            Baixe a versão para <strong className="text-white">Windows (.exe)</strong> (ou <code className="px-1.5 py-0.5 rounded bg-cobble-950 text-cobble-200 text-xs">.jar</code> para Linux/Mac) e execute o launcher.
          </li>
          <li>
            Ao abrir o launcher, escolha o modo <strong className="text-white">Offline</strong> e informe seu nickname.
          </li>
        </ol>
      </section>

      {/* Step 2: COBBLEVERSE Modpack */}
      <section className="bg-cobble-900/80 border border-cobble-700/80 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-black shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">Passo 2</span>
              <h3 className="text-lg font-black text-white">Instalar o modpack COBBLEVERSE</h3>
            </div>
          </div>
          <a
            href="https://www.curseforge.com/minecraft/modpacks/cobbleverse-cobblemon"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cobble-800 hover:bg-cobble-700 border border-cobble-600 text-white font-bold text-xs transition-colors shrink-0"
          >
            Página do Modpack
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <ol className="list-decimal list-inside space-y-2 text-sm text-cobble-200 leading-relaxed">
          <li>
            No SKlauncher, abra a <strong className="text-white">Central de Conteúdo</strong> e pesquise por <strong className="text-white">COBBLEVERSE - Pokémon Adventure [Cobblemon]</strong>.
          </li>
          <li>
            Clique em <strong className="text-white">Instalar</strong>.
          </li>
          <li>
            Aguarde o download completo de todos os mods e datapacks base antes de abrir o jogo.
          </li>
        </ol>

        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <span>
            <strong>Dica de desempenho:</strong> clique em <strong>Configuração de Instância → Java e Memória</strong> e coloque entre <strong>6 GB e 8 GB</strong> de RAM para evitar travamentos.
          </span>
        </div>
      </section>

      {/* Step 3: Open Mods tab & Remove Interactic */}
      <section className="bg-cobble-900/80 border border-red-500/30 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 font-black shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-red-400">Passo 3</span>
            <h3 className="text-lg font-black text-white">Abrir a aba Mods e remover o Interactic</h3>
          </div>
        </div>

        <ol className="list-decimal list-inside space-y-2 text-sm text-cobble-200 leading-relaxed">
          <li>
            No <strong className="text-white">SKlauncher 4.0 ou superior</strong>, clique na instância do <strong className="text-white">COBBLEVERSE</strong> na barra lateral para abrir a aba <strong className="text-white">Mods</strong>.
          </li>
          <li>
            Na barra de busca dos mods instalados, pesquise por{' '}
            <code className="px-1.5 py-0.5 rounded bg-red-950/80 border border-red-500/40 text-red-300 text-xs font-bold">Interactic</code>{' '}
            e clique para <strong className="text-red-300">remover / excluir</strong> o mod direto pelo launcher (ou apague o arquivo <code className="text-red-300 text-xs">interactic-...jar</code> na pasta <code className="text-yellow-300 text-xs">mods/</code>).
          </li>
        </ol>

        <figure className="rounded-xl overflow-hidden border border-cobble-700/80 bg-cobble-950/80 max-w-3xl">
          <button
            type="button"
            onClick={() =>
              setLightboxImage({
                src: '/cobbleverse1.png',
                alt: 'Selecionar a instância do COBBLEVERSE no SKlauncher',
                caption: 'Clique na instância do COBBLEVERSE na barra lateral para abrir a aba Mods.',
              })
            }
            className="group relative block w-full cursor-zoom-in focus:outline-none"
          >
            <img
              src="/cobbleverse1.png"
              alt="Selecionar a instância do COBBLEVERSE no SKlauncher"
              className="w-full h-auto object-cover transition-transform duration-200 group-hover:scale-[1.01]"
              loading="lazy"
            />
            <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-white text-[11px] font-bold opacity-80 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="w-3.5 h-3.5" />
              Ampliar
            </span>
          </button>
          <figcaption className="px-3.5 py-2 text-xs font-bold text-cobble-300 border-t border-cobble-800">
            Clique na instância do <strong className="text-white">COBBLEVERSE</strong> na barra lateral para abrir a aba Mods.
          </figcaption>
        </figure>
      </section>

      {/* Step 4: Complementary Mods */}
      <section className="bg-cobble-900/80 border border-cobble-700/80 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400 font-black shrink-0">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-400">Passo 4</span>
              <h3 className="text-lg font-black text-white">Buscar e instalar os Mods Complementares</h3>
            </div>
          </div>
          <span className="text-xs font-bold text-cobble-300 bg-cobble-950 px-3 py-1.5 rounded-xl border border-cobble-700">
            Busque direto no <strong className="text-yellow-300">SKlauncher 4.0+</strong> (1.21.1 Fabric)
          </span>
        </div>

        <p className="text-sm text-cobble-300 leading-relaxed">
          Você pode baixar <strong className="text-white">todos os 15 arquivos de uma vez</strong> pelo pacote <code className="text-yellow-300">.zip</code> abaixo (extrair e colocar na pasta <code className="text-yellow-300">mods/</code> da instância), ou buscar cada nome listado abaixo direto na aba <strong className="text-white">Adicionar</strong> dentro da instância do modpack:
        </p>

        {/* Download All ZIP Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-r from-violet-500/15 via-emerald-500/10 to-cobble-950 border border-violet-500/40">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-white">Pacote Completo dos Mods Complementares</span>
              <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                15,4 MB • .ZIP
              </span>
            </div>
            <p className="text-xs text-cobble-300">
              Contém os 15 arquivos <code className="text-cobble-200">.jar</code> prontos para Fabric 1.21.1. Basta extrair dentro da pasta <code className="text-yellow-300">mods/</code> da instância.
            </p>
          </div>
          <a
            href="/downloads/mods-complementares-pokesumas.zip"
            download="mods-complementares-pokesumas.zip"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-black text-xs transition-colors shrink-0 shadow-lg shadow-emerald-500/20"
          >
            <Download className="w-4 h-4" />
            Baixar Mods (.zip)
          </a>
        </div>

        {/* Visual Guide for Option 1 (.zip) & Option 2 (+ Adicionar) */}
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-emerald-300">
              Se baixou o .zip (extrair direto na pasta mods):
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <figure className="rounded-xl overflow-hidden border border-cobble-700/80 bg-cobble-950/80">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      src: '/cobbleverse3.png',
                      alt: 'Clicar em Mais e depois em Abrir pasta no SKlauncher',
                      caption: '1. Clique em Mais → Abrir pasta na instância do COBBLEVERSE.',
                    })
                  }
                  className="group relative block w-full cursor-zoom-in focus:outline-none"
                >
                  <img
                    src="/cobbleverse3.png"
                    alt="Clicar em Mais e depois em Abrir pasta no SKlauncher"
                    className="w-full h-auto object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                    loading="lazy"
                  />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-white text-[11px] font-bold opacity-80 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="w-3.5 h-3.5" />
                    Ampliar
                  </span>
                </button>
                <figcaption className="px-3.5 py-2 text-xs font-bold text-cobble-300 border-t border-cobble-800">
                  1. Clique em <strong className="text-white">Mais → Abrir pasta</strong> na instância do COBBLEVERSE.
                </figcaption>
              </figure>
              <figure className="rounded-xl overflow-hidden border border-cobble-700/80 bg-cobble-950/80">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      src: '/cobbleverse4.png',
                      alt: 'Extrair os arquivos do zip dentro da pasta mods',
                      caption: '2. Abra a pasta mods e extraia todos os arquivos do .zip dentro dela.',
                    })
                  }
                  className="group relative block w-full cursor-zoom-in focus:outline-none"
                >
                  <img
                    src="/cobbleverse4.png"
                    alt="Extrair os arquivos do zip dentro da pasta mods"
                    className="w-full h-auto object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                    loading="lazy"
                  />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-white text-[11px] font-bold opacity-80 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="w-3.5 h-3.5" />
                    Ampliar
                  </span>
                </button>
                <figcaption className="px-3.5 py-2 text-xs font-bold text-cobble-300 border-t border-cobble-800">
                  2. Abra a pasta <strong className="text-yellow-300">mods</strong> e extraia todos os arquivos do <code className="text-emerald-300">.zip</code> dentro dela.
                </figcaption>
              </figure>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h4 className="text-base sm:text-lg font-black text-violet-300">
              Ou se preferir instalar um por um pelo launcher:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <figure className="rounded-xl overflow-hidden border border-cobble-700/80 bg-cobble-950/80">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      src: '/cobbleadicionarmods.png',
                      alt: 'Clicar no botão + Adicionar dentro da instância do COBBLEVERSE',
                      caption: '1. Clique em + Adicionar dentro da instância do COBBLEVERSE.',
                    })
                  }
                  className="group relative block w-full cursor-zoom-in focus:outline-none"
                >
                  <img
                    src="/cobbleadicionarmods.png"
                    alt="Clicar no botão + Adicionar dentro da instância do COBBLEVERSE"
                    className="w-full h-auto object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                    loading="lazy"
                  />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-white text-[11px] font-bold opacity-80 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="w-3.5 h-3.5" />
                    Ampliar
                  </span>
                </button>
                <figcaption className="px-3.5 py-2 text-xs font-bold text-cobble-300 border-t border-cobble-800">
                  1. Clique em <strong className="text-white">+ Adicionar</strong> dentro da instância do COBBLEVERSE.
                </figcaption>
              </figure>
              <figure className="rounded-xl overflow-hidden border border-cobble-700/80 bg-cobble-950/80">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxImage({
                      src: '/cobbleverse2.png',
                      alt: 'Pesquisar pelo nome de cada mod na barra Search mod do SKlauncher',
                      caption: '2. Pesquise pelo nome de cada mod na barra Search mod... e instale.',
                    })
                  }
                  className="group relative block w-full cursor-zoom-in focus:outline-none"
                >
                  <img
                    src="/cobbleverse2.png"
                    alt="Pesquisar pelo nome de cada mod na barra Search mod do SKlauncher"
                    className="w-full h-auto object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                    loading="lazy"
                  />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-white text-[11px] font-bold opacity-80 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="w-3.5 h-3.5" />
                    Ampliar
                  </span>
                </button>
                <figcaption className="px-3.5 py-2 text-xs font-bold text-cobble-300 border-t border-cobble-800">
                  2. Pesquise pelo nome de cada mod na barra <strong className="text-white">Search mod...</strong> e instale.
                </figcaption>
              </figure>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COMPLEMENTARY_MODS.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-col justify-between gap-3 p-4 rounded-xl bg-cobble-950/75 border border-cobble-700/80 hover:border-cobble-500 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-black text-white text-base">{mod.name}</h4>
                  <span
                    className={cn(
                      'text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0',
                      CATEGORY_COLORS[mod.category]
                    )}
                  >
                    {mod.category}
                  </span>
                </div>
                <p className="text-xs text-cobble-300 leading-relaxed">{mod.description}</p>
                <div className="text-[11px] text-cobble-400 bg-cobble-900/90 border border-cobble-800 rounded-lg px-2.5 py-1.5 font-mono break-all">
                  {mod.fileHint}
                </div>
                {mod.note && (
                  <p className="text-[11px] text-amber-300 font-semibold">{mod.note}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Depois de confirmar que os mods complementares foram instalados na instância e que o <code className="px-1 py-0.5 rounded bg-cobble-950 text-red-300">Interactic</code> foi removido, é só clicar em <strong className="text-white">Jogar</strong> no SKlauncher!
          </span>
        </div>
      </section>

      {/* Lightbox Modal for Enlarged Screenshots */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-6xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="self-end inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cobble-800 hover:bg-cobble-700 border border-cobble-600 text-white text-xs font-bold transition-colors"
              aria-label="Fechar imagem"
            >
              <X className="w-4 h-4" />
              Fechar
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.alt}
              className="max-h-[82vh] w-auto max-w-full rounded-xl border border-cobble-700 shadow-2xl object-contain"
            />
            <p className="text-sm font-bold text-cobble-200 text-center">{lightboxImage.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
