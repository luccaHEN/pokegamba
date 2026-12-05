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
    id: 'figy',
    name: 'Figy Berry',
    category: 'cura',
    categoryLabel: 'Cura de HP',
    effect: 'Restaura 33% do HP máximo quando a vida cai para 25% ou menos (confunde se o Pokémon não gostar do sabor Picante).',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Cheri Berry + Persim Berry.',
    description: 'Excelente opção de cura pesada para Pokémon de naturezas que apreciam sabor Picante (ex: Adamant, Jolly).',
    obtain: {
      wildTrees: 'Pode surgir por mutação em plantação ou em árvores raras de biomas quentes.',
      chestsAndFarming: 'Encontrada em baús de PokéLoot, drops de Pokémon e multiplicável por plantio.',
      mutations: [{ parents: ['cheri', 'persim'], label: 'Cheri Berry + Persim Berry' }]
    }
  },
  {
    id: 'wiki',
    name: 'Wiki Berry',
    category: 'cura',
    categoryLabel: 'Cura de HP',
    effect: 'Restaura 33% do HP máximo quando a vida cai para 25% ou menos (confunde se o Pokémon não gostar do sabor Seco).',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Chesto Berry + Persim Berry.',
    description: 'Muito usada por atacantes especiais (ex: Modest, Timid) para recuperar grande parte da vida.',
    obtain: {
      wildTrees: 'Obtida principalmente por mutação em plantação ou em árvores raras.',
      chestsAndFarming: 'Aparece em PokéLoot/baús de estruturas e é fácil de multiplicar após a primeira muda.',
      mutations: [{ parents: ['chesto', 'persim'], label: 'Chesto Berry + Persim Berry' }]
    }
  },
  {
    id: 'mago',
    name: 'Mago Berry',
    category: 'cura',
    categoryLabel: 'Cura de HP',
    effect: 'Restaura 33% do HP máximo quando a vida cai para 25% ou menos (confunde se o Pokémon não gostar do sabor Doce).',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Pecha Berry + Persim Berry.',
    description: 'Ideal para Pokémon que reduzem Velocidade (Brave, Quiet, Relaxed, Sassy) e apreciam sabor Doce.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou árvores raras de florestas.',
      chestsAndFarming: 'Encontrada em baús de PokéLoot, drops de Pokémon e multiplicável por cultivo.',
      mutations: [{ parents: ['pecha', 'persim'], label: 'Pecha Berry + Persim Berry' }]
    }
  },
  {
    id: 'aguav',
    name: 'Aguav Berry',
    category: 'cura',
    categoryLabel: 'Cura de HP',
    effect: 'Restaura 33% do HP máximo quando a vida cai para 25% ou menos (confunde se o Pokémon não gostar do sabor Amargo).',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Rawst Berry + Persim Berry.',
    description: 'Popular em tanques de Defesa Especial (ex: Calm, Careful) e ingrediente para Sitrus Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou árvores raras de savanas e colinas.',
      chestsAndFarming: 'Aparece em PokéLoot/baús e pode ser plantada diretamente após obtida.',
      mutations: [{ parents: ['rawst', 'persim'], label: 'Rawst Berry + Persim Berry' }]
    }
  },
  {
    id: 'iapapa',
    name: 'Iapapa Berry',
    category: 'cura',
    categoryLabel: 'Cura de HP',
    effect: 'Restaura 33% do HP máximo quando a vida cai para 25% ou menos (confunde se o Pokémon não gostar do sabor Azedo).',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Aspear Berry + Persim Berry.',
    description: 'Indicada para paredes defensivas físicas (ex: Bold, Impish) e usada para gerar Sitrus Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou árvores raras de biomas frios.',
      chestsAndFarming: 'Aparece em baús de PokéLoot, drops de Pokémon e cultivo em canteiro.',
      mutations: [{ parents: ['aspear', 'persim'], label: 'Aspear Berry + Persim Berry' }]
    }
  },
  {
    id: 'enigma',
    name: 'Enigma Berry',
    category: 'cura',
    categoryLabel: 'Cura Reativa',
    effect: 'Restaura 25% do HP máximo quando o Pokémon é atingido por um golpe super efetivo.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Hopo Berry + qualquer baga de resistência elemental (Occa, Passho, Wacan, Rindo, Yache, etc.).',
    description: 'Baga raríssima e misteriosa, essencial também para mutar Kee e Maranga Berry.',
    obtain: {
      wildTrees: 'Não nasce naturalmente na natureza; obtenha por mutação avançada ou Raids de alto nível.',
      chestsAndFarming: 'Pode aparecer em PokéLoot raro/Raids e é multiplicável por plantio após desbloqueada.',
      mutations: [
        { parents: ['hopo', 'occa'], label: 'Hopo Berry + Occa Berry' },
        { parents: ['hopo', 'passho'], label: 'Hopo Berry + Passho Berry' },
        { parents: ['hopo', 'wacan'], label: 'Hopo Berry + Wacan Berry' },
        { parents: ['hopo', 'rindo'], label: 'Hopo Berry + Rindo Berry' },
        { parents: ['hopo', 'yache'], label: 'Hopo Berry + Yache Berry' },
        { parents: ['hopo', 'chople'], label: 'Hopo Berry + Chople Berry' },
        { parents: ['hopo', 'kebia'], label: 'Hopo Berry + Kebia Berry' },
        { parents: ['hopo', 'shuca'], label: 'Hopo Berry + Shuca Berry' },
        { parents: ['hopo', 'coba'], label: 'Hopo Berry + Coba Berry' },
        { parents: ['hopo', 'payapa'], label: 'Hopo Berry + Payapa Berry' },
        { parents: ['hopo', 'tanga'], label: 'Hopo Berry + Tanga Berry' },
        { parents: ['hopo', 'charti'], label: 'Hopo Berry + Charti Berry' },
        { parents: ['hopo', 'kasib'], label: 'Hopo Berry + Kasib Berry' },
        { parents: ['hopo', 'haban'], label: 'Hopo Berry + Haban Berry' },
        { parents: ['hopo', 'colbur'], label: 'Hopo Berry + Colbur Berry' },
        { parents: ['hopo', 'babiri'], label: 'Hopo Berry + Babiri Berry' },
        { parents: ['hopo', 'chilan'], label: 'Hopo Berry + Chilan Berry' },
        { parents: ['hopo', 'roseli'], label: 'Hopo Berry + Roseli Berry' }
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
    id: 'eggant',
    name: 'Eggant Berry',
    category: 'status',
    categoryLabel: 'Cura de Status',
    effect: 'Cura instantaneamente o estado de Paixão (Infatuation / Attract).',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Leppa Berry + Aguav, Figy, Mago ou Wiki Berry.',
    description: 'Baga exclusiva do universo Cobblemon/Hisui voltada para neutralizar golpes como Attract.',
    obtain: {
      wildTrees: 'Obtida principalmente por mutação em plantação.',
      chestsAndFarming: 'Após conseguir a primeira muda por cruzamento ou loot, replante para multiplicar.',
      mutations: [
        { parents: ['leppa', 'aguav'], label: 'Leppa Berry + Aguav Berry' },
        { parents: ['leppa', 'figy'], label: 'Leppa Berry + Figy Berry' },
        { parents: ['leppa', 'mago'], label: 'Leppa Berry + Mago Berry' },
        { parents: ['leppa', 'wiki'], label: 'Leppa Berry + Wiki Berry' }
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
  {
    id: 'hopo',
    name: 'Hopo Berry',
    category: 'utilidade',
    categoryLabel: 'Restauração de PP',
    effect: 'Restaura 10 PP de um golpe fora de batalha (não é consumida automaticamente pelo Pokémon em combate).',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Lum Berry + Leppa Berry.',
    description: 'Originária de Hisui e indispensável como base para gerar a rara Enigma Berry.',
    obtain: {
      wildTrees: 'Obtida principalmente por mutação entre Lum e Leppa Berry.',
      chestsAndFarming: 'Pode aparecer em PokéLoot raro e é multiplicável por plantio direto.',
      mutations: [{ parents: ['lum', 'leppa'], label: 'Lum Berry + Leppa Berry' }]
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
  },
  {
    id: 'chilan',
    name: 'Chilan Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe do tipo NORMAL.',
    growthTime: '48 horas no Minecraft',
    description: 'Útil contra golpes neutros poderosos como Extreme Speed, Boomburst e Giga Impact.',
    obtain: {
      wildTrees: 'Árvores raras em Planícies, Vilas e Pradarias.',
      chestsAndFarming: 'Drop de Pokémon Normal, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'kebia',
    name: 'Kebia Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo VENENO (Poison).',
    growthTime: '48 horas no Minecraft',
    description: 'Protege Pokémon de Fada e Planta contra Sludge Bomb e Gunk Shot.',
    obtain: {
      wildTrees: 'Árvores raras em Pântanos, Selvas e Florestas Sombrias.',
      chestsAndFarming: 'Drop de Pokémon Veneno/Planta, Raids Tier 5 e baús de PokéLoot.'
    }
  },
  {
    id: 'payapa',
    name: 'Payapa Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo PSÍQUICO (Psychic).',
    growthTime: '48 horas no Minecraft',
    description: 'Ajuda Pokémon Lutadores e Venenosos a resistirem a ataques psíquicos.',
    obtain: {
      wildTrees: 'Árvores raras em Florestas mágicas, Campos Floridos e Montanhas.',
      chestsAndFarming: 'Drop de Pokémon Psíquico/Lutador, Raids Tier 5 e PokéLoot.'
    }
  },
  {
    id: 'tanga',
    name: 'Tanga Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo INSETO (Bug).',
    growthTime: '48 horas no Minecraft',
    description: 'Proteção estratégica contra U-turn e First Impression em Pokémon Psíquicos e Sombrios.',
    obtain: {
      wildTrees: 'Árvores raras em Florestas, Selvas e Pântanos.',
      chestsAndFarming: 'Drop de Pokémon Inseto/Planta, Raids Tier 5 e PokéLoot.'
    }
  },
  {
    id: 'charti',
    name: 'Charti Berry',
    category: 'resistencia',
    categoryLabel: 'Resistência a Dano',
    effect: 'Reduz em 50% o dano recebido de um golpe super efetivo do tipo PEDRA (Rock).',
    growthTime: '48 horas no Minecraft',
    description: 'Muito equipada em Pokémon de Fogo e Voadores (ex: Volcarona, Charizard) contra Rock Slide.',
    obtain: {
      wildTrees: 'Árvores raras em Montanhas, Badlands e Colinas rochosas.',
      chestsAndFarming: 'Drop de Pokémon Pedra/Terra/Voador, Raids Tier 5 e PokéLoot.'
    }
  },

  // --- Bagas de Combate e Boost de Atributos (Pinch & Reação) ---
  {
    id: 'liechi',
    name: 'Liechi Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta o Ataque (Attack) em 1 estágio quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Pamtre Berry + Kelpsy Berry.',
    description: 'Clássica baga de finalização para atacantes físicos após aguantar um golpe com Focus Sash ou Substitute.',
    obtain: {
      wildTrees: 'Não nasce comumente; obtenha por mutação ou Raids de alto nível.',
      chestsAndFarming: 'Pode aparecer em PokéLoot raro e ser multiplicada em canteiros.',
      mutations: [{ parents: ['pamtre', 'kelpsy'], label: 'Pamtre Berry + Kelpsy Berry' }]
    }
  },
  {
    id: 'ganlon',
    name: 'Ganlon Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta a Defesa (Defense) em 1 estágio quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Watmel Berry + Qualot Berry.',
    description: 'Ajuda defensores físicos a sobreviverem em situações críticas.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou Raids de alto nível.',
      chestsAndFarming: 'Aparece em PokéLoot raro e é multiplicável por plantio após obtida.',
      mutations: [{ parents: ['watmel', 'qualot'], label: 'Watmel Berry + Qualot Berry' }]
    }
  },
  {
    id: 'salac',
    name: 'Salac Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta a Velocidade (Speed) em 1 estágio quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Durin Berry + Hondew Berry.',
    description: 'Uma das bagas competitivas mais fortes, ótima com Belly Drum ou Substitute.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou Raids de alto nível.',
      chestsAndFarming: 'Pode surgir em PokéLoot raro e ser cultivada continuamente.',
      mutations: [{ parents: ['durin', 'hondew'], label: 'Durin Berry + Hondew Berry' }]
    }
  },
  {
    id: 'petaya',
    name: 'Petaya Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta o Ataque Especial (Sp. Atk) em 1 estágio quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Belue Berry + Grepa Berry.',
    description: 'Impulsiona sweepers especiais no fim da batalha.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou Raids de alto nível.',
      chestsAndFarming: 'Aparece em PokéLoot raro e pode ser multiplicada por plantio.',
      mutations: [{ parents: ['belue', 'grepa'], label: 'Belue Berry + Grepa Berry' }]
    }
  },
  {
    id: 'apicot',
    name: 'Apicot Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta a Defesa Especial (Sp. Def) em 1 estágio quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Spelon Berry + Tamato Berry.',
    description: 'Reforça a resistência especial quando o Pokémon está com pouca vida.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou Raids de alto nível.',
      chestsAndFarming: 'Pode aparecer em PokéLoot raro e ser multiplicada em plantações.',
      mutations: [{ parents: ['spelon', 'tamato'], label: 'Spelon Berry + Tamato Berry' }]
    }
  },
  {
    id: 'lansat',
    name: 'Lansat Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta a taxa de acerto crítico em 2 estágios quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Tamato Berry + Salac Berry.',
    description: 'Baga lendária de torneios que eleva drasticamente a chance de golpes críticos.',
    obtain: {
      wildTrees: 'Extremamente rara; obtida por mutação avançada ou Raids de alto nível.',
      chestsAndFarming: 'Multiplicável por plantio após desbloquear a primeira muda.',
      mutations: [{ parents: ['tamato', 'salac'], label: 'Tamato Berry + Salac Berry' }]
    }
  },
  {
    id: 'starf',
    name: 'Starf Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta um atributo aleatório em 2 estágios quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Pomeg Berry + Kelpsy, Qualot, Hondew, Grepa ou Tamato Berry.',
    description: 'A baga mais cobiçada de alto risco e alta recompensa.',
    obtain: {
      wildTrees: 'Extremamente rara; obtida por mutação entre bagas redutoras de EV ou Raids.',
      chestsAndFarming: 'Pode aparecer em PokéLoot raro e ser cultivada em canteiro.',
      mutations: [
        { parents: ['pomeg', 'kelpsy'], label: 'Pomeg Berry + Kelpsy Berry' },
        { parents: ['pomeg', 'qualot'], label: 'Pomeg Berry + Qualot Berry' },
        { parents: ['pomeg', 'hondew'], label: 'Pomeg Berry + Hondew Berry' },
        { parents: ['pomeg', 'grepa'], label: 'Pomeg Berry + Grepa Berry' },
        { parents: ['pomeg', 'tamato'], label: 'Pomeg Berry + Tamato Berry' }
      ]
    }
  },
  {
    id: 'micle',
    name: 'Micle Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta a precisão do próximo golpe em 20% quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Pamtre Berry + Kebia Berry.',
    description: 'Garante golpes decisivos de baixa precisão (como Focus Blast ou Hypnosis) na hora H.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou Raids.',
      chestsAndFarming: 'Aparece em PokéLoot raro e é multiplicável por plantio.',
      mutations: [{ parents: ['pamtre', 'kebia'], label: 'Pamtre Berry + Kebia Berry' }]
    }
  },
  {
    id: 'custap',
    name: 'Custap Berry',
    category: 'utilidade',
    categoryLabel: 'Prioridade em Combate',
    effect: 'Permite que o Pokémon ataque primeiro dentro de sua faixa de prioridade quando o HP cai para 25% ou menos.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Watmel Berry + Chilan Berry.',
    description: 'Clássica em usuários de Sturdy, Explosion ou Destiny Bond para garantir uma última ação.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou Raids.',
      chestsAndFarming: 'Pode aparecer em PokéLoot raro e ser multiplicada em plantações.',
      mutations: [{ parents: ['watmel', 'chilan'], label: 'Watmel Berry + Chilan Berry' }]
    }
  },
  {
    id: 'jaboca',
    name: 'Jaboca Berry',
    category: 'utilidade',
    categoryLabel: 'Reação a Dano',
    effect: 'Causa dano equivalente a 1/8 do HP máximo ao atacante quando o portador recebe um golpe físico.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Durin Berry + Charti Berry.',
    description: 'Pune atacantes físicos e ajuda a quebrar Focus Sash inimigos.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou Raids.',
      chestsAndFarming: 'Aparece em PokéLoot raro e pode ser multiplicada por plantio.',
      mutations: [{ parents: ['durin', 'charti'], label: 'Durin Berry + Charti Berry' }]
    }
  },
  {
    id: 'rowap',
    name: 'Rowap Berry',
    category: 'utilidade',
    categoryLabel: 'Reação a Dano',
    effect: 'Causa dano equivalente a 1/8 do HP máximo ao atacante quando o portador recebe um golpe especial.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Belue Berry + Coba Berry.',
    description: 'Contraparte especial da Jaboca Berry, punindo atacantes especiais.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou Raids.',
      chestsAndFarming: 'Aparece em PokéLoot raro e pode ser multiplicada por plantio.',
      mutations: [{ parents: ['belue', 'coba'], label: 'Belue Berry + Coba Berry' }]
    }
  },
  {
    id: 'kee',
    name: 'Kee Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta a Defesa (Defense) em 1 estágio quando o portador é atingido por um golpe físico.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Enigma Berry + Kasib Berry.',
    description: 'Muito forte em tanques que entram em campo contra atacantes físicos.',
    obtain: {
      wildTrees: 'Obtida por mutação avançada envolvendo a Enigma Berry.',
      chestsAndFarming: 'Multiplicável por plantio após conseguir a primeira muda.',
      mutations: [{ parents: ['enigma', 'kasib'], label: 'Enigma Berry + Kasib Berry' }]
    }
  },
  {
    id: 'maranga',
    name: 'Maranga Berry',
    category: 'utilidade',
    categoryLabel: 'Boost em Combate',
    effect: 'Aumenta a Defesa Especial (Sp. Def) em 1 estágio quando o portador é atingido por um golpe especial.',
    growthTime: '48 horas no Minecraft',
    mutationHint: 'Cruzamento entre Enigma Berry + Wacan Berry.',
    description: 'Contraparte especial da Kee Berry, reforçando a Defesa Especial ao sofrer ataques.',
    obtain: {
      wildTrees: 'Obtida por mutação avançada envolvendo a Enigma Berry.',
      chestsAndFarming: 'Multiplicável por plantio após conseguir a primeira muda.',
      mutations: [{ parents: ['enigma', 'wacan'], label: 'Enigma Berry + Wacan Berry' }]
    }
  },

  // --- Bagas Base e de Mutação / Culinária ---
  {
    id: 'razz',
    name: 'Razz Berry',
    category: 'utilidade',
    categoryLabel: 'Base / Mutação',
    effect: 'Baga básica usada em cruzamentos (Leppa Berry) e receitas culinárias.',
    growthTime: '16 horas no Minecraft',
    description: 'Fruta avermelhada comum na natureza, ótima para iniciar cadeias de mutação.',
    obtain: {
      wildTrees: 'Árvores comuns em Planícies, Florestas e Savanas.',
      chestsAndFarming: 'Frequente em baús, drops de Pokémon e fácil de multiplicar em plantações.'
    }
  },
  {
    id: 'bluk',
    name: 'Bluk Berry',
    category: 'utilidade',
    categoryLabel: 'Base / Mutação',
    effect: 'Baga básica usada para mutar Leppa Berry e Cornn Berry.',
    growthTime: '16 horas no Minecraft',
    description: 'Baga azulada comum usada em cruzamentos intermediários.',
    obtain: {
      wildTrees: 'Árvores comuns em Florestas, Taigas e Pântanos.',
      chestsAndFarming: 'Frequente em baús, drops de Pokémon e plantio direto.'
    }
  },
  {
    id: 'nanab',
    name: 'Nanab Berry',
    category: 'utilidade',
    categoryLabel: 'Base / Mutação',
    effect: 'Baga básica usada para mutar Leppa Berry e Magost Berry.',
    growthTime: '16 horas no Minecraft',
    description: 'Baga rosada alongada, essencial na cadeia da Qualot Berry.',
    obtain: {
      wildTrees: 'Árvores comuns em Selvas, Praias e biomas tropicais.',
      chestsAndFarming: 'Encontrada em baús, drops de Pokémon e cultivável no solo.'
    }
  },
  {
    id: 'wepear',
    name: 'Wepear Berry',
    category: 'utilidade',
    categoryLabel: 'Base / Mutação',
    effect: 'Baga básica usada para mutar Leppa Berry e Rabuta Berry.',
    growthTime: '16 horas no Minecraft',
    description: 'Baga esverdeada em formato de pera usada na cadeia da Hondew Berry.',
    obtain: {
      wildTrees: 'Árvores comuns em Florestas, Campos Floridos e Planícies.',
      chestsAndFarming: 'Encontrada em baús, drops de Pokémon e fácil de multiplicar.'
    }
  },
  {
    id: 'pinap',
    name: 'Pinap Berry',
    category: 'utilidade',
    categoryLabel: 'Base / Mutação',
    effect: 'Baga básica usada para mutar Leppa Berry e Nomel Berry.',
    growthTime: '16 horas no Minecraft',
    description: 'Baga amarela espinhosa usada na cadeia da Grepa Berry.',
    obtain: {
      wildTrees: 'Árvores comuns em Savanas, Selvas e Praias.',
      chestsAndFarming: 'Encontrada em baús, drops de Pokémon e plantio direto.'
    }
  },
  {
    id: 'touga',
    name: 'Touga Berry',
    category: 'utilidade',
    categoryLabel: 'Base / Mutação',
    effect: 'Baga picante usada para mutar Tamato Berry e Spelon Berry.',
    growthTime: '24 horas no Minecraft',
    description: 'Ingrediente fundamental para criar a linha de velocidade (Tamato) e Apicot Berry.',
    obtain: {
      wildTrees: 'Árvores em biomas quentes, Savanas e Badlands.',
      chestsAndFarming: 'Aparece em PokéLoot, drops de Pokémon e pode ser replantada.'
    }
  },
  {
    id: 'cornn',
    name: 'Cornn Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente intermediário para mutar Kelpsy Berry e Pamtre Berry.',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Bluk Berry + Wiki Berry.',
    description: 'Baga de 2ª geração indispensável para chegar à Liechi e Micle Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús/PokéLoot.',
      chestsAndFarming: 'Multiplicável em canteiros após obter a primeira muda.',
      mutations: [{ parents: ['bluk', 'wiki'], label: 'Bluk Berry + Wiki Berry' }]
    }
  },
  {
    id: 'magost',
    name: 'Magost Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente intermediário para mutar Qualot Berry e Watmel Berry.',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Mago Berry + Nanab Berry.',
    description: 'Baga doce usada na cadeia de Ganlon e Custap Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús/PokéLoot.',
      chestsAndFarming: 'Multiplicável em canteiros após obter a primeira muda.',
      mutations: [{ parents: ['mago', 'nanab'], label: 'Mago Berry + Nanab Berry' }]
    }
  },
  {
    id: 'rabuta',
    name: 'Rabuta Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente intermediário para mutar Hondew Berry e Durin Berry.',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Aguav Berry + Wepear Berry.',
    description: 'Baga amarga essencial na cadeia da Salac e Jaboca Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús/PokéLoot.',
      chestsAndFarming: 'Multiplicável por plantio direto após desbloqueada.',
      mutations: [{ parents: ['aguav', 'wepear'], label: 'Aguav Berry + Wepear Berry' }]
    }
  },
  {
    id: 'nomel',
    name: 'Nomel Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente intermediário para mutar Grepa Berry e Belue Berry.',
    growthTime: '24 horas no Minecraft',
    mutationHint: 'Cruzamento entre Iapapa Berry + Pinap Berry.',
    description: 'Baga azeda usada na cadeia da Petaya e Rowap Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús/PokéLoot.',
      chestsAndFarming: 'Multiplicável por plantio direto após desbloqueada.',
      mutations: [{ parents: ['iapapa', 'pinap'], label: 'Iapapa Berry + Pinap Berry' }]
    }
  },
  {
    id: 'spelon',
    name: 'Spelon Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente de 3ª geração usado para mutar a Apicot Berry.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Colbur Berry + Touga Berry.',
    description: 'Baga rara e extremamente picante, passo obrigatório para a Apicot Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús raros.',
      chestsAndFarming: 'Replante para farmar e cruzar com Tamato Berry.',
      mutations: [{ parents: ['colbur', 'touga'], label: 'Colbur Berry + Touga Berry' }]
    }
  },
  {
    id: 'pamtre',
    name: 'Pamtre Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente de 3ª geração usado para mutar Liechi Berry e Micle Berry.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Cornn Berry + Passho Berry.',
    description: 'Baga seca rara, base para duas das melhores bagas ofensivas/precisão.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús raros.',
      chestsAndFarming: 'Replante para cruzar com Kelpsy ou Kebia Berry.',
      mutations: [{ parents: ['cornn', 'passho'], label: 'Cornn Berry + Passho Berry' }]
    }
  },
  {
    id: 'watmel',
    name: 'Watmel Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente de 3ª geração usado para mutar Ganlon Berry e Custap Berry.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Magost Berry + Tanga Berry.',
    description: 'Baga enorme e muito doce, base para Ganlon e Custap Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús raros.',
      chestsAndFarming: 'Replante para cruzar com Qualot ou Chilan Berry.',
      mutations: [{ parents: ['magost', 'tanga'], label: 'Magost Berry + Tanga Berry' }]
    }
  },
  {
    id: 'durin',
    name: 'Durin Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente de 3ª geração usado para mutar Salac Berry e Jaboca Berry.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Babiri Berry + Rabuta Berry.',
    description: 'Baga amarga rara, passo fundamental para obter a cobiçada Salac Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús raros.',
      chestsAndFarming: 'Replante para cruzar com Hondew ou Charti Berry.',
      mutations: [{ parents: ['babiri', 'rabuta'], label: 'Babiri Berry + Rabuta Berry' }]
    }
  },
  {
    id: 'belue',
    name: 'Belue Berry',
    category: 'utilidade',
    categoryLabel: 'Mutação / Culinária',
    effect: 'Ingrediente de 3ª geração usado para mutar Petaya Berry e Rowap Berry.',
    growthTime: '32 horas no Minecraft',
    mutationHint: 'Cruzamento entre Nomel Berry + Payapa Berry.',
    description: 'Baga azeda rara, passo obrigatório para Petaya e Rowap Berry.',
    obtain: {
      wildTrees: 'Obtida por mutação em plantação ou baús raros.',
      chestsAndFarming: 'Replante para cruzar com Grepa ou Coba Berry.',
      mutations: [{ parents: ['nomel', 'payapa'], label: 'Nomel Berry + Payapa Berry' }]
    }
  }
];
