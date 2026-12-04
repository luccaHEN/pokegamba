export interface PokeBallData {
  id: string;
  name: string;
  catchRateMultiplier: string;
  apricornRecipe: string;
  baseMaterial: string;
  specialCondition: string;
  description: string;
}

export const COBBLEMON_POKEBALLS: PokeBallData[] = [
  {
    id: 'poke-ball',
    name: 'Poké Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: '3 Apricorns Vermelhos',
    baseMaterial: 'Base de Ferro ou Cobre + Botão de Pedra',
    specialCondition: 'Nenhuma condição especial.',
    description: 'A cápsula de captura padrão para iniciar qualquer jornada Pokémon.'
  },
  {
    id: 'great-ball',
    name: 'Great Ball',
    catchRateMultiplier: '1.5x',
    apricornRecipe: '2 Apricorns Azuis + 1 Apricorn Vermelho',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Multiplicador constante de 1.5x em todas as situações.',
    description: 'Oferece taxa de captura superior à Poké Ball comum com cápsula azul e vermelha.'
  },
  {
    id: 'ultra-ball',
    name: 'Ultra Ball',
    catchRateMultiplier: '2x',
    apricornRecipe: '2 Apricorns Pretos + 1 Apricorn Amarelo',
    baseMaterial: 'Base de Ouro ou Ferro + Botão de Pedra',
    specialCondition: 'Multiplicador alto constante de 2x.',
    description: 'Uma das melhores bolas padrão para capturar Pokémon fortes e de nível elevado.'
  },
  {
    id: 'master-ball',
    name: 'Master Ball',
    catchRateMultiplier: 'Garantido (100% / Infinito)',
    apricornRecipe: 'Não pode ser craftada com Apricorns',
    baseMaterial: 'Drop raro de chefes lendários ou baús do The End / Cidades Antigas',
    specialCondition: 'Captura qualquer Pokémon selvagem instantaneamente sem chance de falha.',
    description: 'A esfera de captura suprema de tecnologia lendária e desempenho infalível.'
  },
  {
    id: 'net-ball',
    name: 'Net Ball',
    catchRateMultiplier: '3.5x (Água / Inseto) ou 1x',
    apricornRecipe: '2 Apricorns Pretos + 1 Apricorn Azul',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: '3.5x contra Pokémon do tipo Água (Water) ou Inseto (Bug).',
    description: 'Projetada com malha de contenção ideal para pesca, lagos e criaturas da floresta.'
  },
  {
    id: 'dusk-ball',
    name: 'Dusk Ball',
    catchRateMultiplier: '3x (Noite / Cavernas) ou 1x',
    apricornRecipe: '2 Apricorns Verdes + 1 Apricorn Preto',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: '3x durante a Noite no Minecraft ou em Cavernas sem luz solar.',
    description: 'A bola favorita para mineradores e exploradores de cavernas profundas.'
  },
  {
    id: 'dive-ball',
    name: 'Dive Ball',
    catchRateMultiplier: '3.5x (Submerso) ou 1x',
    apricornRecipe: '2 Apricorns Azuis + 1 Apricorn Rosa',
    baseMaterial: 'Base de Cobre ou Ferro + Botão de Pedra',
    specialCondition: '3.5x quando o Pokémon selvagem ou o jogador estão debaixo d\'água.',
    description: 'Excelente para capturar Pokémon nos oceanos e fossas marinhas do Minecraft.'
  },
  {
    id: 'quick-ball',
    name: 'Quick Ball',
    catchRateMultiplier: '5x (Primeiro Turno) ou 1x',
    apricornRecipe: '2 Apricorns Amarelos + 1 Apricorn Azul',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: '5x se utilizada imediatamente no primeiro turno do encontro.',
    description: 'Arremesso rápido com a maior taxa de sucesso inicial do jogo.'
  },
  {
    id: 'timer-ball',
    name: 'Timer Ball',
    catchRateMultiplier: '1x a 4x (Aumenta a cada turno)',
    apricornRecipe: '1 Apricorn Vermelho + 1 Apricorn Preto + 1 Apricorn Branco',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Começa em 1x e sobe +0.3x por turno, atingindo o máximo de 4x após 10 turnos.',
    description: 'A melhor escolha para batalhas prolongadas e combates desgastantes.'
  },
  {
    id: 'heavy-ball',
    name: 'Heavy Ball',
    catchRateMultiplier: 'Bônus proporcional ao Peso (+20 a +30)',
    apricornRecipe: '2 Apricorns Azuis + 1 Apricorn Preto',
    baseMaterial: 'Base de Ferro Pesada + Botão de Pedra',
    specialCondition: 'Bônus massivo contra Pokémon muito pesados (ex: Snorlax, Steelix, Wailord, Groudon).',
    description: 'Forjada para suportar o impacto de Pokémon de massa colossal.'
  },
  {
    id: 'fast-ball',
    name: 'Fast Ball',
    catchRateMultiplier: '4x (Velozes) ou 1x',
    apricornRecipe: '2 Apricorns Vermelhos + 1 Apricorn Amarelo',
    baseMaterial: 'Base de Cobre ou Ferro + Botão de Pedra',
    specialCondition: '4x contra Pokémon com Velocidade Base ≥ 100 ou com tendência a fugir.',
    description: 'Desenvolvida especialmente para capturar Pokémon velozes antes que fujam.'
  },
  {
    id: 'luxury-ball',
    name: 'Luxury Ball',
    catchRateMultiplier: '1x (Dobra ganho de Felicidade)',
    apricornRecipe: '1 Apricorn Preto + 1 Apricorn Vermelho + 1 Apricorn Branco',
    baseMaterial: 'Base de Ouro + Botão de Pedra',
    specialCondition: 'O Pokémon capturado ganha amizade e felicidade o dobro mais rápido.',
    description: 'Cápsula luxuosa e confortável que acelera evoluções por amizade (ex: Eevee, Riolu, Pichu).'
  },
  {
    id: 'repeat-ball',
    name: 'Repeat Ball',
    catchRateMultiplier: '3.5x (Se já registrado) ou 1x',
    apricornRecipe: '2 Apricorns Vermelhos + 1 Apricorn Preto',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: '3.5x se você já capturou ou registrou essa espécie na Pokédex anteriormente.',
    description: 'Perfeita para caçar cópias de Pokémon para selecionar melhores IVs ou natures.'
  },
  {
    id: 'moon-ball',
    name: 'Moon Ball',
    catchRateMultiplier: '4x (Evoluem por Moon Stone) ou 1x',
    apricornRecipe: '2 Apricorns Azuis + 1 Apricorn Amarelo',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: '4x contra espécies que evoluem com Moon Stone (Clefairy, Jigglypuff, Nidorino, Skitty).',
    description: 'Decorada com o símbolo da lua crescente em tons escuros.'
  },
  {
    id: 'love-ball',
    name: 'Love Ball',
    catchRateMultiplier: '8x (Mesma Espécie + Sexo Oposto) ou 1x',
    apricornRecipe: '3 Apricorns Rosa',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: '8x se o Pokémon adversário for da mesma espécie e sexo oposto ao seu Pokémon ativo.',
    description: 'A maior taxa de captura condicional do jogo quando há atração entre os parceiros.'
  },
  {
    id: 'beast-ball',
    name: 'Beast Ball',
    catchRateMultiplier: '5x (Ultra Beasts) ou 0.1x (Comuns)',
    apricornRecipe: 'Tecnologia do Ultra Espaço / Recompensa Rara',
    baseMaterial: 'Placas dimensionais e circuito alienígena',
    specialCondition: 'Multiplicador de 5x contra Ultra Beasts. Penalidade severa (0.1x) contra Pokémon normais.',
    description: 'Esfera especial desenvolvida especificamente para conter a energia das Ultra Beasts.'
  },
  {
    id: 'premier-ball',
    name: 'Premier Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: '3 Apricorns Brancos',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Mesma taxa da Poké Ball comum (1x), com visual comemorativo branco.',
    description: 'Edição comemorativa elegante, muito usada para capturar Pokémon especiais ou Shinies.'
  },
  {
    id: 'heal-ball',
    name: 'Heal Ball',
    catchRateMultiplier: '1x (Cura Total ao Capturar)',
    apricornRecipe: '2 Apricorns Rosa + 1 Apricorn Branco',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Restaura completamente o HP, PP e cura condições de status do Pokémon capturado.',
    description: 'Ideal para capturar novos parceiros e já colocá-los prontos para a próxima batalha.'
  },
  {
    id: 'friend-ball',
    name: 'Friend Ball',
    catchRateMultiplier: '1x (Felicidade Inicial 150)',
    apricornRecipe: '2 Apricorns Verdes + 1 Apricorn Amarelo',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Define a amizade inicial do Pokémon capturado para 150 instantaneamente.',
    description: 'Acelera drasticamente evoluções por amizade logo no momento da captura.'
  },
  {
    id: 'level-ball',
    name: 'Level Ball',
    catchRateMultiplier: '1x a 8x (Diferença de Nível)',
    apricornRecipe: '1 Apricorn Vermelho + 1 Apricorn Amarelo + 1 Apricorn Preto',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: '2x se seu Pokémon tiver nível maior; 4x se tiver o dobro do nível; 8x se tiver 4x o nível do alvo.',
    description: 'Excelente quando você está com um Pokémon de nível bem mais alto que o selvagem.'
  },
  {
    id: 'lure-ball',
    name: 'Lure Ball',
    catchRateMultiplier: '2x (Pesca / Água) ou 1x',
    apricornRecipe: '2 Apricorns Azuis + 1 Apricorn Vermelho',
    baseMaterial: 'Base de Cobre ou Ferro + Botão de Pedra',
    specialCondition: 'Bônus de captura ao fisgar Pokémon com vara de pesca ou em encontros aquáticos.',
    description: 'Feita para pescadores de Pokémon que buscam raridades nos rios e oceanos.'
  },
  {
    id: 'nest-ball',
    name: 'Nest Ball',
    catchRateMultiplier: '1x a 4x (Nível Baixo)',
    apricornRecipe: '2 Apricorns Verdes + 1 Apricorn Amarelo',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Quanto menor o nível do Pokémon selvagem (abaixo do nível 30), maior o multiplicador (até 4x).',
    description: 'Perfeita para completar a Pokédex capturando pré-evoluções de nível baixo.'
  },
  {
    id: 'dream-ball',
    name: 'Dream Ball',
    catchRateMultiplier: '4x (Dormindo) ou 1x',
    apricornRecipe: '2 Apricorns Rosa + 1 Apricorn Azul',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: '4x se o Pokémon selvagem estiver sob o efeito de Sleep (Dormindo).',
    description: 'Combina perfeitamente com golpes como Spore, Hypnosis ou Sleep Powder.'
  },
  {
    id: 'safari-ball',
    name: 'Safari Ball',
    catchRateMultiplier: '1.5x (Fora de Batalha) ou 1x',
    apricornRecipe: '2 Apricorns Verdes + 1 Apricorn Branco',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Multiplicador de 1.5x ao ser arremessada diretamente fora de batalha.',
    description: 'Bola clássica camuflada para capturas rápidas durante a exploração.'
  },
  {
    id: 'sport-ball',
    name: 'Sport Ball',
    catchRateMultiplier: '1.5x',
    apricornRecipe: '2 Apricorns Vermelhos + 1 Apricorn Branco',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Multiplicador constante de 1.5x em capturas gerais.',
    description: 'Cápsula esportiva usada tradicionalmente em competições de captura.'
  },
  {
    id: 'cherish-ball',
    name: 'Cherish Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: 'Não pode ser craftada com Apricorns',
    baseMaterial: 'Item exclusivo de eventos, comandos ou recompensas especiais',
    specialCondition: 'Taxa padrão de 1x; usada para Pokémon comemorativos e de evento.',
    description: 'Esfera vermelha brilhante rara reservada para ocasiões especiais.'
  },
  {
    id: 'park-ball',
    name: 'Park Ball',
    catchRateMultiplier: '2.5x (Parques/Planícies) ou 1x',
    apricornRecipe: '2 Apricorns Amarelos + 1 Apricorn Verde',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Bônus em biomas abertos de planície e floresta temperada.',
    description: 'Cápsula dourada pensada para exploração de parques naturais.'
  },
  {
    id: 'azure-ball',
    name: 'Azure Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: '4 Apricorns Azuis (ou variação de receita)',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Taxa padrão de 1x (variante cosmética azul do Cobblemon).',
    description: 'Variante artesanal monocromática feita com Apricorns azuis.'
  },
  {
    id: 'citrine-ball',
    name: 'Citrine Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: '4 Apricorns Amarelos',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Taxa padrão de 1x (variante cosmética amarela do Cobblemon).',
    description: 'Variante artesanal monocromática feita com Apricorns amarelos.'
  },
  {
    id: 'roseate-ball',
    name: 'Roseate Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: '4 Apricorns Rosa',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Taxa padrão de 1x (variante cosmética rosa do Cobblemon).',
    description: 'Variante artesanal monocromática feita com Apricorns rosa.'
  },
  {
    id: 'slate-ball',
    name: 'Slate Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: '4 Apricorns Pretos',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Taxa padrão de 1x (variante cosmética escura do Cobblemon).',
    description: 'Variante artesanal monocromática feita com Apricorns pretos.'
  },
  {
    id: 'verdant-ball',
    name: 'Verdant Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: '4 Apricorns Verdes',
    baseMaterial: 'Base de Ferro + Botão de Pedra',
    specialCondition: 'Taxa padrão de 1x (variante cosmética verde do Cobblemon).',
    description: 'Variante artesanal monocromática feita com Apricorns verdes.'
  },
  {
    id: 'ancient-poke-ball',
    name: 'Ancient Poké Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: 'Apricorns + Tumblestone',
    baseMaterial: 'Madeira / Tumblestone (estilo Hisui)',
    specialCondition: 'Taxa padrão de 1x com estética ancestral da região de Hisui.',
    description: 'Modelo antigo artesanal que libera vapor ao capturar um Pokémon.'
  },
  {
    id: 'ancient-great-ball',
    name: 'Ancient Great Ball',
    catchRateMultiplier: '1.5x',
    apricornRecipe: 'Apricorns Azuis + Vermelhos + Tumblestone',
    baseMaterial: 'Tumblestone + Ferro',
    specialCondition: 'Multiplicador constante de 1.5x.',
    description: 'Versão ancestral da Great Ball forjada com materiais rústicos.'
  },
  {
    id: 'ancient-ultra-ball',
    name: 'Ancient Ultra Ball',
    catchRateMultiplier: '2x',
    apricornRecipe: 'Apricorns Pretos + Amarelos + Tumblestone',
    baseMaterial: 'Tumblestone + Ferro / Ouro',
    specialCondition: 'Multiplicador constante de 2x.',
    description: 'Versão ancestral da Ultra Ball com acabamento dourado e escuro.'
  },
  {
    id: 'ancient-feather-ball',
    name: 'Ancient Feather Ball',
    catchRateMultiplier: '1x (Longo Alcance)',
    apricornRecipe: 'Apricorns + Sky Tumblestone',
    baseMaterial: 'Sky Tumblestone',
    specialCondition: 'Voa mais longe e mais rápido com menor queda de gravidade.',
    description: 'Ideal para acertar Pokémon voadores ou ariscos a longa distância.'
  },
  {
    id: 'ancient-wing-ball',
    name: 'Ancient Wing Ball',
    catchRateMultiplier: '1x (Alcance Aprimorado)',
    apricornRecipe: 'Apricorns + Sky Tumblestone + Ferro',
    baseMaterial: 'Sky Tumblestone + Ferro',
    specialCondition: 'Velocidade e alcance superiores aos da Feather Ball.',
    description: 'Evolução aerodinâmica da linha Feather para alvos distantes.'
  },
  {
    id: 'ancient-jet-ball',
    name: 'Ancient Jet Ball',
    catchRateMultiplier: '1x (Alcance Máximo)',
    apricornRecipe: 'Apricorns + Sky Tumblestone + Ouro',
    baseMaterial: 'Sky Tumblestone + Ouro',
    specialCondition: 'Trajetória praticamente reta e o maior alcance de arremesso do jogo.',
    description: 'A melhor bola de longo alcance para Pokémon em voo alto ou distantes.'
  },
  {
    id: 'ancient-heavy-ball',
    name: 'Ancient Heavy Ball',
    catchRateMultiplier: '1.5x (Curta Distância)',
    apricornRecipe: 'Apricorns + Black Tumblestone',
    baseMaterial: 'Black Tumblestone',
    specialCondition: 'Arremesso curto e pesado, com maior eficiência de perto ou em alvos distraídos.',
    description: 'Bola maciça de Hisui feita para aproximação furtiva.'
  },
  {
    id: 'ancient-leaden-ball',
    name: 'Ancient Leaden Ball',
    catchRateMultiplier: '2x (Curta Distância)',
    apricornRecipe: 'Apricorns + Black Tumblestone + Ferro',
    baseMaterial: 'Black Tumblestone + Ferro',
    specialCondition: 'Versão mais pesada da Ancient Heavy Ball com 2x de eficiência de perto.',
    description: 'Excelente para emboscadas silenciosas em Pokémon desprevenidos.'
  },
  {
    id: 'ancient-gigaton-ball',
    name: 'Ancient Gigaton Ball',
    catchRateMultiplier: '2.5x (Curta Distância)',
    apricornRecipe: 'Apricorns + Black Tumblestone + Ouro',
    baseMaterial: 'Black Tumblestone + Ouro',
    specialCondition: 'Maior poder de captura da linha pesada ancestral a curta distância.',
    description: 'Extremamente pesada, exige arremesso próximo para máxima eficácia.'
  },
  {
    id: 'ancient-origin-ball',
    name: 'Ancient Origin Ball',
    catchRateMultiplier: 'Garantido (100% / Infinito)',
    apricornRecipe: 'Não pode ser craftada com Apricorns',
    baseMaterial: 'Item exclusivo de eventos, comandos ou relíquia rara de Hisui',
    specialCondition: 'Captura qualquer Pokémon selvagem instantaneamente com 100% de chance, funcionando como uma Master Ball ancestral.',
    description: 'Artefato raríssimo da região de Hisui com poder de captura infalível.'
  },
  {
    id: 'ancient-azure-ball',
    name: 'Ancient Azure Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: 'Apricorns Azuis + Tumblestone',
    baseMaterial: 'Tumblestone',
    specialCondition: 'Taxa padrão de 1x (variante cosmética antiga azul).',
    description: 'Versão ancestral monocromática feita com Apricorns azuis.'
  },
  {
    id: 'ancient-citrine-ball',
    name: 'Ancient Citrine Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: 'Apricorns Amarelos + Tumblestone',
    baseMaterial: 'Tumblestone',
    specialCondition: 'Taxa padrão de 1x (variante cosmética antiga amarela).',
    description: 'Versão ancestral monocromática feita com Apricorns amarelos.'
  },
  {
    id: 'ancient-ivory-ball',
    name: 'Ancient Ivory Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: 'Apricorns Brancos + Tumblestone',
    baseMaterial: 'Tumblestone',
    specialCondition: 'Taxa padrão de 1x (variante cosmética antiga marfim).',
    description: 'Versão ancestral monocromática feita com Apricorns brancos.'
  },
  {
    id: 'ancient-roseate-ball',
    name: 'Ancient Roseate Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: 'Apricorns Rosa + Tumblestone',
    baseMaterial: 'Tumblestone',
    specialCondition: 'Taxa padrão de 1x (variante cosmética antiga rosa).',
    description: 'Versão ancestral monocromática feita com Apricorns rosa.'
  },
  {
    id: 'ancient-slate-ball',
    name: 'Ancient Slate Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: 'Apricorns Pretos + Tumblestone',
    baseMaterial: 'Tumblestone',
    specialCondition: 'Taxa padrão de 1x (variante cosmética antiga escura).',
    description: 'Versão ancestral monocromática feita com Apricorns pretos.'
  },
  {
    id: 'ancient-verdant-ball',
    name: 'Ancient Verdant Ball',
    catchRateMultiplier: '1x',
    apricornRecipe: 'Apricorns Verdes + Tumblestone',
    baseMaterial: 'Tumblestone',
    specialCondition: 'Taxa padrão de 1x (variante cosmética antiga verde).',
    description: 'Versão ancestral monocromática feita com Apricorns verdes.'
  }
];
