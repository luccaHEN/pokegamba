export interface BerryMutationRecipe {
  parents: [string, string];
  label: string;
}

export interface BerryObtainInfo {
  wildTrees: string;
  chestsAndFarming: string;
  mutations?: BerryMutationRecipe[];
}

export interface BerryData {
  id: string;
  name: string;
  category: 'cura' | 'status' | 'ev' | 'resistencia' | 'utilidade';
  categoryLabel: string;
  effect: string;
  growthTime: string;
  mutationHint?: string;
  description: string;
  obtain: BerryObtainInfo;
}

export const COBBLEMON_BERRIES: BerryData[] = [
  // --- Cura de HP / Status ---
  {
    id: 'oran',
    name: 'Oran Berry',
    category: 'cura',
    categoryLabel: 'Cura de HP',
    effect: 'Restaura 10 HP quando a vida do Pokémon cai abaixo de 50%.',
    growthTime: '16 horas no Minecraft (16 min reais)',
    description: 'Baga muito comum e fácil de cultivar, essencial para o início da aventura.',
    obtain: {
      wildTrees: 'Árvores de bagas comuns em Planícies, Florestas e biomas temperados.',
      chestsAndFarming: 'Frequente em baús de Vilas, PokéLoot inicial e plantio direto em terra arada.'
    }
  },
  {
    id: 'sitrus',
    name: 'Sitrus Berry',
    category: 'cura',
    categoryLabel: 'Cura de HP',
    effect: 'Restaura 25% do HP máximo quando a vida cai abaixo de 50%.',
    growthTime: '24 horas no Minecraft (24 min reais)',
    mutationHint: 'Cruzamento entre Lum Berry + Aguav, Figy, Iapapa, Mago ou Wiki Berry.',
    description: 'Uma das melhores bagas de cura para batalhas difíceis e chefes.',
    obtain: {
      wildTrees: 'Não nasce livremente como baga básica comum; priorize mutação ou Raids.',
      chestsAndFarming: 'Pode aparecer em baús de estruturas/PokéLoot raros e é multiplicável por plantio após obter a primeira.',
      mutations: [
        { parents: ['lum', 'aguav'], label: 'Lum Berry + Aguav Berry' },
        { parents: ['lum', 'figy'], label: 'Lum Berry + Figy Berry' },
        { parents: ['lum', 'mago'], label: 'Lum Berry + Mago Berry' },
        { parents: ['lum', 'iapapa'], label: 'Lum Berry + Iapapa Berry' },
        { parents: ['lum', 'wiki'], label: 'Lum Berry + Wiki Berry' }
      ]
    }
  },
  {
    id: 'pecha',
    name: 'Pecha Berry',
    category: 'status',
    categoryLabel: 'Cura de Status',
    effect: 'Cura instantaneamente o envenenamento (Poison).',
    growthTime: '16 horas no Minecraft',
    description: 'Doce e suculenta, neutraliza toxinas no corpo do Pokémon.',
    obtain: {
      wildTrees: 'Árvores de bagas selvagens em Florestas, Campos Floridos e Pântanos.',
      chestsAndFarming: 'Comum em baús de Vilas, PokéLoot e fácil de multiplicar em plantações.'
    }
  },
  {
    id: 'cheri',
    name: 'Cheri Berry',
    category: 'status',
    categoryLabel: 'Cura de Status',
    effect: 'Cura instantaneamente a paralisia (Paralysis).',
    growthTime: '16 horas no Minecraft',
    description: 'Baga picante que restaura a mobilidade do Pokémon.',
    obtain: {
      wildTrees: 'Árvores de bagas selvagens em Planícies, Savanas e Florestas.',
      chestsAndFarming: 'Encontrada em baús de Vilas/PokéLoot e cultivável diretamente no solo.'
    }
  },
  {
    id: 'chesto',
    name: 'Chesto Berry',
    category: 'status',
    categoryLabel: 'Cura de Status',
    effect: 'Acorda o Pokémon de sono (Sleep) instantaneamente.',
    growthTime: '16 horas no Minecraft',
    description: 'Muito utilizada em combinação com o golpe Rest para cura imediata.',
    obtain: {
      wildTrees: 'Árvores de bagas selvagens em Florestas, Taigas e Colinas.',
      chestsAndFarming: 'Encontrada em baús de estruturas/PokéLoot e multiplicável por plantio.'
    }
  },
  {
    id: 'rawst',
    name: 'Rawst Berry',
    category: 'status',
    categoryLabel: 'Cura de Status',
    effect: 'Cura queimaduras (Burn) instantaneamente.',
    growthTime: '16 horas no Minecraft',
    description: 'Resfria e regenera a pele danificada pelo fogo.',
    obtain: {
      wildTrees: 'Árvores de bagas selvagens em Savanas, Badlands e biomas quentes.',
      chestsAndFarming: 'Aparece em baús de estruturas/PokéLoot e pode ser plantada diretamente.'
    }
  },
  {
    id: 'aspear',
    name: 'Aspear Berry',
    category: 'status',
    categoryLabel: 'Cura de Status',
    effect: 'Descongela o Pokémon de congelamento (Freeze) na hora.',
    growthTime: '16 horas no Minecraft',
    description: 'Casca espessa que gera calor ao ser consumida.',
    obtain: {
      wildTrees: 'Árvores de bagas selvagens em Taigas nevadas, Montanhas e biomas frios.',
      chestsAndFarming: 'Encontrada em baús de vilas nevadas/PokéLoot e cultivável no solo.'
    }
  },
  {
    id: 'persim',
    name: 'Persim Berry',
    category: 'status',
    categoryLabel: 'Cura de Status',
    effect: 'Cura a confusão (Confusion) durante a batalha.',
    growthTime: '16 horas no Minecraft',
    description: 'Restaura a concentração mental do Pokémon.',
    obtain: {
      wildTrees: 'Árvores de bagas selvagens em Florestas, Pradarias e Selvas.',
      chestsAndFarming: 'Encontrada em baús de estruturas/PokéLoot e multiplicável por plantio.'
    }
  },
  {
    id: 'lum',
    name: 'Lum Berry',
    category: 'status',
    categoryLabel: 'Cura de Status',
    effect: 'Cura qualquer problema de status (Sono, Veneno, Fogo, Paralisia, Gelo, Confusão).',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Oran Berry + Cheri, Chesto, Pecha, Rawst ou Aspear Berry.',
    description: 'A baga medicinal universal mais cobiçada em batalhas competitivas.',
    obtain: {
      wildTrees: 'Rara na natureza; o método principal é cruzar Oran Berry com bagas de status.',
      chestsAndFarming: 'Pode aparecer em PokéLoot/baús raros e ser multiplicada em plantações.',
      mutations: [
        { parents: ['oran', 'pecha'], label: 'Oran Berry + Pecha Berry' },
        { parents: ['oran', 'cheri'], label: 'Oran Berry + Cheri Berry' },
        { parents: ['oran', 'chesto'], label: 'Oran Berry + Chesto Berry' },
        { parents: ['oran', 'rawst'], label: 'Oran Berry + Rawst Berry' },
        { parents: ['oran', 'aspear'], label: 'Oran Berry + Aspear Berry' }
      ]
    }
  },
  {
    id: 'leppa',
    name: 'Leppa Berry',
    category: 'utilidade',
    categoryLabel: 'Restauração de PP',
    effect: 'Restaura 10 PP do primeiro golpe sem pontos de uso.',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Oran Berry + Razz, Bluk, Nanab, Wepear ou Pinap Berry.',
    description: 'Excelente para exploração de cavernas e caçadas longas sem precisar de Centro Pokémon.',
    obtain: {
      wildTrees: 'Obtida principalmente por mutação em plantação ou em Raids Tier 5.',
      chestsAndFarming: 'Também aparece em baús de estruturas/PokéLoot; replante para multiplicar.',
      mutations: [
        { parents: ['oran', 'razz'], label: 'Oran Berry + Razz Berry' },
        { parents: ['oran', 'bluk'], label: 'Oran Berry + Bluk Berry' },
        { parents: ['oran', 'nanab'], label: 'Oran Berry + Nanab Berry' },
        { parents: ['oran', 'wepear'], label: 'Oran Berry + Wepear Berry' },
        { parents: ['oran', 'pinap'], label: 'Oran Berry + Pinap Berry' }
      ]
    }
  },

  // --- Bagas Redutoras de EVs (Treino Competitivo) ---
  {
    id: 'pomeg',
    name: 'Pomeg Berry',
    category: 'ev',
    categoryLabel: 'Redutor de EV',
    effect: 'Reduz 10 EVs de HP e aumenta a felicidade do Pokémon.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Sitrus Berry + Haban Berry.',
    description: 'Usada para reiniciar pontos de esforço indesejados em HP.',
    obtain: {
      wildTrees: 'Não é comum em árvores iniciais; obtenha por mutação, Raids Tier 5 ou PokéLoot.',
      chestsAndFarming: 'Após conseguir a primeira, plante em canteiro para farmar em quantidade.',
      mutations: [{ parents: ['sitrus', 'haban'], label: 'Sitrus Berry + Haban Berry' }]
    }
  },
  {
    id: 'kelpsy',
    name: 'Kelpsy Berry',
    category: 'ev',
    categoryLabel: 'Redutor de EV',
    effect: 'Reduz 10 EVs de Ataque (Attack) e aumenta a felicidade.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Rindo Berry + Cornn Berry.',
    description: 'Ideal para otimizar Pokémon voltados para Ataque Especial.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação, Raids Tier 5 ou baús/PokéLoot.',
      chestsAndFarming: 'Multiplique plantando em solo arado com água próxima.',
      mutations: [{ parents: ['rindo', 'cornn'], label: 'Rindo Berry + Cornn Berry' }]
    }
  },
  {
    id: 'qualot',
    name: 'Qualot Berry',
    category: 'ev',
    categoryLabel: 'Redutor de EV',
    effect: 'Reduz 10 EVs de Defesa (Defense) e aumenta a felicidade.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Roseli Berry + Magost Berry.',
    description: 'Permite reequilibrar a distribuição defensiva.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação, Raids Tier 5 ou baús/PokéLoot.',
      chestsAndFarming: 'Plante perto de outras árvores de bagas para acelerar sua produção.',
      mutations: [{ parents: ['roseli', 'magost'], label: 'Roseli Berry + Magost Berry' }]
    }
  },
  {
    id: 'hondew',
    name: 'Hondew Berry',
    category: 'ev',
    categoryLabel: 'Redutor de EV',
    effect: 'Reduz 10 EVs de Ataque Especial (Sp. Atk) e aumenta a felicidade.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Shuca Berry + Rabuta Berry.',
    description: 'Usada para zerar Sp. Atk em atacantes físicos puros.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação, Raids Tier 5 ou baús/PokéLoot.',
      chestsAndFarming: 'Replantável continuamente depois de desbloquear a primeira muda.',
      mutations: [{ parents: ['shuca', 'rabuta'], label: 'Shuca Berry + Rabuta Berry' }]
    }
  },
  {
    id: 'grepa',
    name: 'Grepa Berry',
    category: 'ev',
    categoryLabel: 'Redutor de EV',
    effect: 'Reduz 10 EVs de Defesa Especial (Sp. Def) e aumenta a felicidade.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Yache Berry + Nomel Berry.',
    description: 'Ajusta a Defesa Especial para estratégias competitivas específicas.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação, Raids Tier 5 ou baús/PokéLoot.',
      chestsAndFarming: 'Cultivável em massa assim que obtida por Raid ou cruzamento.',
      mutations: [{ parents: ['yache', 'nomel'], label: 'Yache Berry + Nomel Berry' }]
    }
  },
  {
    id: 'tamato',
    name: 'Tamato Berry',
    category: 'ev',
    categoryLabel: 'Redutor de EV',
    effect: 'Reduz 10 EVs de Velocidade (Speed) e aumenta a felicidade.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Occa Berry + Touga Berry.',
    description: 'Essencial para times de Trick Room que precisam de velocidade mínima.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação, Raids Tier 5 ou baús/PokéLoot.',
      chestsAndFarming: 'Replantável em solo comum para gerar estoque para ajuste de EVs.',
      mutations: [{ parents: ['occa', 'touga'], label: 'Occa Berry + Touga Berry' }]
    }
  },

  // --- Bagas de Resistência Elemental (Super Efetivo) ---
  {
    id: 'occa',
    name: 'Occa Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo FOGO.',
    growthTime: '48 horas no Minecraft',
    description: 'Muito comum em Pokémon do tipo Aço e Planta (ex: Scizor, Ferrothorn).',
    obtain: {
      wildTrees: 'Árvores raras em biomas quentes/áridos, Savanas e Selvas.',
      chestsAndFarming: 'Drop de Pokémon Inseto/Aço/Planta, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'passho',
    name: 'Passho Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo ÁGUA.',
    growthTime: '48 horas no Minecraft',
    description: 'Protege Pokémon de Fogo e Terra contra surpresas aquáticas.',
    obtain: {
      wildTrees: 'Árvores raras próximas a Rios, Praias e Pântanos.',
      chestsAndFarming: 'Drop de Pokémon de Pedra/Terra/Fogo, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'wacan',
    name: 'Wacan Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo ELÉTRICO.',
    growthTime: '48 horas no Minecraft',
    description: 'Frequentemente equipada em Gyarados para sobreviver a choque 4x.',
    obtain: {
      wildTrees: 'Árvores raras em Planícies, Colinas e costas oceânicas.',
      chestsAndFarming: 'Drop de Pokémon Voador/Água, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'rindo',
    name: 'Rindo Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo PLANTA.',
    growthTime: '48 horas no Minecraft',
    description: 'Salva Pokémon de Água/Terra (Swampert, Quagsire) de ataques de grama.',
    obtain: {
      wildTrees: 'Árvores raras em Selvas, Pântanos e Florestas úmidas.',
      chestsAndFarming: 'Drop de Pokémon Terra/Pedra/Água, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'yache',
    name: 'Yache Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo GELO.',
    growthTime: '48 horas no Minecraft',
    description: 'A clássica baga de dragões como Garchomp e Dragonite.',
    obtain: {
      wildTrees: 'Árvores raras em Taigas, Montanhas e biomas frios.',
      chestsAndFarming: 'Drop de Pokémon Dragão/Voador, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'chople',
    name: 'Chople Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo LUTADOR.',
    growthTime: '48 horas no Minecraft',
    description: 'Usada em Pokémon como Tyranitar e Blissey.',
    obtain: {
      wildTrees: 'Árvores raras em Montanhas, Colinas e Planícies.',
      chestsAndFarming: 'Drop de Pokémon Normal/Pedra/Sombrio, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'shuca',
    name: 'Shuca Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo TERRA.',
    growthTime: '48 horas no Minecraft',
    description: 'Evita K.O. imediato causado por terremotos (Earthquake).',
    obtain: {
      wildTrees: 'Árvores raras em Savanas, Badlands e Planaltos.',
      chestsAndFarming: 'Drop de Pokémon Fogo/Elétrico/Aço, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'coba',
    name: 'Coba Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo VOADOR.',
    growthTime: '48 horas no Minecraft',
    description: 'Excelente proteção para Pokémon Lutadores e Insetos.',
    obtain: {
      wildTrees: 'Árvores raras em Florestas, Selvas e Picos ventosos.',
      chestsAndFarming: 'Drop de Pokémon Planta/Inseto/Lutador, Raids Tier 5 e PokéLoot.'
    }
  },
  {
    id: 'haban',
    name: 'Haban Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo DRAGÃO.',
    growthTime: '48 horas no Minecraft',
    description: 'Permite que um dragão resista ao golpe de outro dragão e revide.',
    obtain: {
      wildTrees: 'Árvores raras em Montanhas altas e biomas escarpados.',
      chestsAndFarming: 'Drop de Pokémon Dragão (ex: Gible, Axew, Bagon), Raids Tier 5 e PokéLoot.'
    }
  },
  {
    id: 'kasib',
    name: 'Kasib Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo FANTASMA.',
    growthTime: '48 horas no Minecraft',
    description: 'Protege Pokémon Psíquicos e Fantasmas.',
    obtain: {
      wildTrees: 'Árvores raras em Florestas Sombrias (Dark Forest) e Pântanos.',
      chestsAndFarming: 'Drop de Pokémon Psíquico/Fantasma, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'colbur',
    name: 'Colbur Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo SOMBRIO (Dark).',
    growthTime: '48 horas no Minecraft',
    description: 'Proteção contra golpes como Knock Off e Sucker Punch.',
    obtain: {
      wildTrees: 'Árvores raras em Florestas Sombrias, biomas mágicos e Taigas.',
      chestsAndFarming: 'Drop de Pokémon Psíquico/Fantasma, Raids Tier 5 e PokéLoot.'
    }
  },
  {
    id: 'babiri',
    name: 'Babiri Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo AÇO (Steel).',
    growthTime: '48 horas no Minecraft',
    description: 'Usada em fadas e Pokémon de pedra contra golpes de aço.',
    obtain: {
      wildTrees: 'Árvores raras em Campos Floridos, Cerejeiras e Montanhas.',
      chestsAndFarming: 'Drop de Pokémon Fada/Pedra/Gelo, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'roseli',
    name: 'Roseli Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo FADA (Fairy).',
    growthTime: '48 horas no Minecraft',
    description: 'Equipada em Pokémon Sombrios e Dragões contra golpes do tipo Fada.',
    obtain: {
      wildTrees: 'Árvores raras em Campos Floridos e biomas mágicos/noturnos.',
      chestsAndFarming: 'Drop de Pokémon Sombrio/Dragão/Lutador, Raids Tier 5 e PokéLoot.'
    }
  }
];
