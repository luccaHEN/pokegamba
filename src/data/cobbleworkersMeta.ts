export interface CobbleworkerJobMeta {
  title: string;
  iconItemId: string;
  category: 'harvest' | 'loot' | 'utility' | 'generator';
  description: string;
  pastureOutput: string;
}

export const COBBLEWORKER_JOB_META: Record<string, CobbleworkerJobMeta> = {
  amethyst_harvester: {
    title: 'Colhedor de Ametista',
    iconItemId: 'minecraft:amethyst_shard',
    category: 'harvest',
    description: 'Procura drusas/aglomerados de ametista maduros perto da Pasture Block e colhe os cristais.',
    pastureOutput: 'Fragmentos de Ametista (minecraft:amethyst_shard)'
  },
  apricorn_harvester: {
    title: 'Colhedor de Apricorns',
    iconItemId: 'cobblemon:red_apricorn',
    category: 'harvest',
    description: 'Colhe Apricorns maduros (idade 3) e reinicia o crescimento automaticamente.',
    pastureOutput: 'Apricorns de todas as cores (para craftar Pokébolas)'
  },
  archaeologist: {
    title: 'Arqueólogo',
    iconItemId: 'minecraft:brush',
    category: 'loot',
    description: 'Escava blocos de arqueologia (Areia/Cascalho Suspeito) próximos e deposita tesouros no baú da Pasture.',
    pastureOutput: 'Tesouros de escavação (só funciona se houver Areia/Cascalho Suspeito perto da Pasture)'
  },
  berry_harvester: {
    title: 'Colhedor de Berries',
    iconItemId: 'cobblemon:oran_berry',
    category: 'harvest',
    description: 'Colhe Berries do Cobblemon maduras ao redor da Pasture Block.',
    pastureOutput: 'Berries diversas colhidas dos pés próximos'
  },
  black_tumblestone_harvester: {
    title: 'Colhedor de Black Tumblestone',
    iconItemId: 'cobblemon:black_tumblestone',
    category: 'harvest',
    description: 'Quebra e coleta Black Tumblestones crescidos na área da Pasture.',
    pastureOutput: 'Black Tumblestone'
  },
  brewing_stand_fuel_generator: {
    title: 'Energia de Suporte de Poções',
    iconItemId: 'minecraft:brewing_stand',
    category: 'utility',
    description: 'Abastece suportes de poções (Brewing Stands) com combustível.',
    pastureOutput: 'Combustível automático em Brewing Stands próximos'
  },
  bush_harvester: {
    title: 'Colhedor de Arbustos',
    iconItemId: 'minecraft:sweet_berries',
    category: 'harvest',
    description: 'Colhe arbustos produtores (como Sweet Berries) próximos à Pasture.',
    pastureOutput: 'Frutos de arbustos (Sweet Berries, etc.)'
  },
  crops_harvester: {
    title: 'Agricultor (Plantações)',
    iconItemId: 'minecraft:wheat',
    category: 'harvest',
    description: 'Colhe plantações maduras (trigo, cenoura, batata, beterraba, etc.) e replanta.',
    pastureOutput: 'Colheitas agrícolas depositadas no baú'
  },
  dive_looter: {
    title: 'Mergulhador de Tesouros',
    iconItemId: 'cobblemon:dive_ball',
    category: 'loot',
    description: 'Quando está na água, mergulha em busca de tesouros subaquáticos.',
    pastureOutput: 'Relic Coins, Esmeraldas, Ouro, Gemas, Water Stone e Pokébolas aquáticas'
  },
  extinguisher: {
    title: 'Bombeiro (Extintor)',
    iconItemId: 'minecraft:water_bucket',
    category: 'utility',
    description: 'Apaga blocos em chamas dentro do alcance da Pasture Block.',
    pastureOutput: 'Proteção contra incêndios na base'
  },
  fishing_looter: {
    title: 'Pescador',
    iconItemId: 'minecraft:fishing_rod',
    category: 'loot',
    description: 'Quando está na água, pesca itens da tabela padrão de pesca do Minecraft.',
    pastureOutput: 'Peixes, tesouros de pesca e lixo reciclável'
  },
  fletcher: {
    title: 'Flecheiro Venenoso',
    iconItemId: 'minecraft:arrow',
    category: 'utility',
    description: 'Converte flechas comuns próximas em flechas com efeito.',
    pastureOutput: 'Flechas encantadas/envenenadas (Tipped Arrows)'
  },
  fuel_generator: {
    title: 'Combustível de Fornalha',
    iconItemId: 'minecraft:coal',
    category: 'utility',
    description: 'Aquece fornalhas com itens pendentes adicionando tempo de queima.',
    pastureOutput: 'Fornalhas funcionando sem precisar de carvão'
  },
  hearty_grains_harvester: {
    title: 'Colhedor de Hearty Grains',
    iconItemId: 'cobblemon:hearty_grains',
    category: 'harvest',
    description: 'Colhe Hearty Grains maduros perto da Pasture Block.',
    pastureOutput: 'Hearty Grains'
  },
  honey_collection: {
    title: 'Coletor de Mel',
    iconItemId: 'minecraft:honeycomb',
    category: 'loot',
    description: 'Coleta favos de mel (Honeycombs) de colmeias cheias perto da Pasture.',
    pastureOutput: 'Favos de Mel (minecraft:honeycomb, 1-3)'
  },
  honey_generation: {
    title: 'Produtor de Mel',
    iconItemId: 'minecraft:honey_bottle',
    category: 'generator',
    description: 'Preenche colmeias próximas com mel ao longo do tempo.',
    pastureOutput: 'Colmeias cheias de mel prontas para coleta'
  },
  irrigator: {
    title: 'Irrigador',
    iconItemId: 'minecraft:wheat_seeds',
    category: 'utility',
    description: 'Umedece terras aradas (Farmland) secas ao redor da Pasture.',
    pastureOutput: 'Plantações irrigadas sem precisar de blocos d\'água'
  },
  item_gatherer: {
    title: 'Coletor de Itens (Telecinese)',
    iconItemId: 'minecraft:hopper',
    category: 'utility',
    description: 'Recolhe itens caídos no chão e guarda no inventário selecionado da Pasture.',
    pastureOutput: 'Organização automática de drops soltos no chão'
  },
  lava_generator: {
    title: 'Gerador de Lava',
    iconItemId: 'minecraft:lava_bucket',
    category: 'generator',
    description: 'Preenche caldeirões vazios com lava dentro do alcance da Pasture.',
    pastureOutput: 'Caldeirões cheios de Lava'
  },
  lucibell_harvester: {
    title: 'Colhedor de Lucibell',
    iconItemId: 'cobblemon:lucibell',
    category: 'harvest',
    description: 'Colhe plantas Lucibell maduras ao redor da Pasture.',
    pastureOutput: 'Lucibell'
  },
  mint_harvester: {
    title: 'Colhedor de Mints',
    iconItemId: 'cobblemon:adamant_mint',
    category: 'harvest',
    description: 'Colhe Mints (ervas de Nature) maduras na área da Pasture.',
    pastureOutput: 'Mints de Nature'
  },
  mistleaf_harvester: {
    title: 'Colhedor de Mistleaf',
    iconItemId: 'cobblemon:mistleaf',
    category: 'harvest',
    description: 'Colhe Mistleaf maduros na área da Pasture.',
    pastureOutput: 'Mistleaf'
  },
  netherwart_harvester: {
    title: 'Colhedor de Fungo do Nether',
    iconItemId: 'minecraft:nether_wart',
    category: 'harvest',
    description: 'Colhe Nether Warts maduros na área da Pasture.',
    pastureOutput: 'Fungos do Nether (minecraft:nether_wart)'
  },
  pickup_looter: {
    title: 'Saqueador (Pickup)',
    iconItemId: 'cobblemon:exp_candy_l',
    category: 'loot',
    description: 'Gera itens periodicamente usando as tabelas de Pickup do Cobblemon.',
    pastureOutput: 'Pokébolas, Pedras Evolutivas, Exp. Candies, Itens Segurados, Gemas e Sementes'
  },
  powder_snow_generator: {
    title: 'Gerador de Neve Fofa',
    iconItemId: 'minecraft:powder_snow_bucket',
    category: 'generator',
    description: 'Preenche caldeirões vazios com Neve Fofa (Powder Snow).',
    pastureOutput: 'Caldeirões cheios de Powder Snow'
  },
  rain_dancer: {
    title: 'Dança da Chuva',
    iconItemId: 'cobblemon:damp_rock',
    category: 'utility',
    description: 'Altera o clima para chuvoso periodicamente.',
    pastureOutput: 'Clima chuvoso automático (ótimo para evoluções e spawns)'
  },
  sky_tumblestone_harvester: {
    title: 'Colhedor de Sky Tumblestone',
    iconItemId: 'cobblemon:sky_tumblestone',
    category: 'harvest',
    description: 'Quebra e coleta Sky Tumblestones crescidos na área da Pasture.',
    pastureOutput: 'Sky Tumblestone'
  },
  tumblestone_harvester: {
    title: 'Colhedor de Tumblestone',
    iconItemId: 'cobblemon:tumblestone',
    category: 'harvest',
    description: 'Quebra e coleta Tumblestones crescidos na área da Pasture.',
    pastureOutput: 'Tumblestone'
  },
  verdroot_harvester: {
    title: 'Colhedor de Verdroot',
    iconItemId: 'cobblemon:verdroot',
    category: 'harvest',
    description: 'Colhe Verdroot maduros na área da Pasture.',
    pastureOutput: 'Verdroot'
  },
  voltaconia_harvester: {
    title: 'Colhedor de Voltaconia',
    iconItemId: 'cobblemon:voltaconia',
    category: 'harvest',
    description: 'Colhe Voltaconia maduras na área da Pasture.',
    pastureOutput: 'Voltaconia'
  },
  water_generator: {
    title: 'Gerador de Água',
    iconItemId: 'minecraft:cauldron',
    category: 'generator',
    description: 'Preenche caldeirões vazios com água dentro do alcance da Pasture.',
    pastureOutput: 'Caldeirões cheios de Água'
  }
};
