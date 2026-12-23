/**
 * Conteúdo de "Ayurveda hoje" (AYV-03).
 *
 * A redação aqui segue a seção 9 do plano, e isso muda cada frase:
 *
 *  - nada afirma causa. "Costuma acompanhar", "a tradição descreve", "é o que
 *    se observa" — nunca "reduz o estresse" ou "melhora o sono";
 *  - o que é leitura ayurvédica está dito como leitura ayurvédica, e mora num
 *    campo separado do que vem da fisiologia. Num campo só, as duas coisas
 *    chegariam ao aluno com o mesmo peso;
 *  - `fisiologia` é opcional de propósito. Orientação tradicional sem leitura
 *    biomédica honesta fica sem o bloco — inventar uma seria exatamente o que
 *    a regra proíbe.
 *
 * IMPORTANTE: precisa da revisão do Marcos antes de ir ao ar para alunos.
 */

export interface OrientacaoDeTeste {
  id: string;
  /** `vata`, `pitta`, `kapha` ou `geral` — os slugs do perfil (ONB-05). */
  dosha: string;
  titulo: string;
  resumo: string;
  tradicao: string;
  fisiologia?: string;
  acoes: string[];
}

export interface DicaDeTeste {
  id: string;
  dosha: string;
  texto: string;
  icone?: string;
}

export const ORIENTACOES_DE_TESTE: OrientacaoDeTeste[] = [
  // ----------------------------------------------------------------- Vāta
  {
    id: 'AYU-001',
    dosha: 'vata',
    titulo: 'Regularidade nos horários',
    resumo:
      'Hoje, experimente horários mais constantes para dormir, acordar e comer, com refeições simples.',
    tradicao:
      'A tradição ayurvédica descreve Vāta como o princípio do movimento: ar e espaço, leveza, mudança. Quando essa qualidade aparece aumentada, a leitura clássica sugere o oposto como contrapeso — peso, calor, constância. Horário fixo é a forma mais simples dessa constância.',
    fisiologia:
      'Pelo lado da fisiologia, horários estáveis de sono e de refeição são associados a um ritmo circadiano mais previsível. É o que a cronobiologia observa em grupos; o que acontece com cada pessoa varia.',
    acoes: [
      'Escolha um horário para dormir e outro para acordar, e repita amanhã.',
      'Faça as três refeições principais em horários parecidos com os de ontem.',
      'Prefira um prato quente e simples ao jantar, em vez de algo cru ou muito variado.',
    ],
  },
  {
    id: 'AYU-002',
    dosha: 'vata',
    titulo: 'Comida quente e úmida',
    resumo:
      'A leitura ayurvédica associa Vāta ao seco e ao frio. Hoje, dê preferência ao que é quente, cozido e com um pouco de gordura boa.',
    tradicao:
      'Seco, leve e frio são qualidades que a tradição atribui a Vāta. Alimentos cozidos, mornos e com azeite ou ghee carregam as qualidades contrárias, e por isso aparecem nos textos clássicos como escolha para períodos de Vāta aumentado.',
    acoes: [
      'Troque uma salada crua por legumes cozidos ou refogados.',
      'Acrescente um fio de azeite ou de ghee ao prato pronto.',
      'Beba água morna ao longo do dia, no lugar de água gelada.',
    ],
  },
  {
    id: 'AYU-003',
    dosha: 'vata',
    titulo: 'Movimento lento e apoiado',
    resumo:
      'Práticas mais lentas, com apoio e tempo de permanência, costumam acompanhar uma sensação de assentamento.',
    tradicao:
      'A tradição descreve o excesso de Vāta como instabilidade e dispersão, e indica para ele a prática firme, no chão, sem pressa de mudar de posição.',
    fisiologia:
      'Permanências longas e expirações alongadas costumam acompanhar sinais de maior quietude. A observação é de grupo; o que você sente hoje pode ser diferente.',
    acoes: [
      'Prefira uma prática com posições no chão e apoio de almofada ou bloco.',
      'Fique mais tempo em cada posição, em vez de encadear muitas.',
      'Termine deitado, em silêncio, por alguns minutos.',
    ],
  },
  {
    id: 'AYU-004',
    dosha: 'vata',
    titulo: 'Silêncio antes de dormir',
    resumo: 'Uma hora mais quieta antes da cama, com menos tela e menos assunto novo.',
    tradicao:
      'Os textos clássicos descrevem o fim do dia como período de Vāta, e sugerem recolhimento: pouca conversa, pouca novidade, luz baixa.',
    fisiologia:
      'Luz forte perto da hora de dormir está associada a um adormecer mais tardio. É uma associação observada em estudos de sono, não uma garantia para cada noite.',
    acoes: [
      'Desligue as telas um pouco antes do que desligaria hoje.',
      'Deixe a luz do ambiente mais baixa na última hora.',
      'Se algo ficou pendente, anote num papel em vez de resolver agora.',
    ],
  },

  // ---------------------------------------------------------------- Pitta
  {
    id: 'AYU-005',
    dosha: 'pitta',
    titulo: 'Fugir do sol do meio-dia',
    resumo:
      'A tradição liga Pitta ao calor e ao fogo. Hoje, procure sombra e um ritmo mais fresco no miolo do dia.',
    tradicao:
      'Fogo e água, calor e intensidade: é assim que os textos clássicos descrevem Pitta. O meio-dia é lido como o período em que essa qualidade está mais presente, e a recomendação tradicional é não somar calor ao calor.',
    acoes: [
      'Se puder escolher, deixe a atividade física para o começo da manhã ou o fim da tarde.',
      'Beba água em temperatura ambiente ao longo do dia.',
      'Procure uma pausa à sombra entre o meio-dia e as duas.',
    ],
  },
  {
    id: 'AYU-006',
    dosha: 'pitta',
    titulo: 'Sabores frescos no prato',
    resumo:
      'Doce suave, amargo e adstringente são os sabores que a tradição indica quando Pitta está em alta.',
    tradicao:
      'A leitura ayurvédica organiza os alimentos por sabor e por qualidade. Para Pitta, os textos apontam o que é refrescante — folhas verdes, pepino, coco, coentro — e pedem moderação com o muito picante, o muito salgado e o muito ácido.',
    acoes: [
      'Inclua folhas verdes ou pepino numa das refeições.',
      'Vá com calma na pimenta e nos alimentos bem salgados hoje.',
      'Termine o almoço com algo de sabor suave, em vez de algo bem ácido.',
    ],
  },
  {
    id: 'AYU-007',
    dosha: 'pitta',
    titulo: 'Prática sem competição',
    resumo:
      'Hoje, pratique sem medir desempenho — nem com os outros, nem com a sua versão de ontem.',
    tradicao:
      'A tradição descreve Pitta como foco e determinação, com tendência à intensidade. A orientação clássica não é desligar isso, e sim não acrescentar disputa a um momento em que a intensidade já está presente.',
    acoes: [
      'Escolha uma prática que você já conhece, em vez de uma mais difícil.',
      'Deixe de lado o cronômetro e a contagem de repetições.',
      'Pare antes do limite, e não nele.',
    ],
  },
  {
    id: 'AYU-008',
    dosha: 'pitta',
    titulo: 'Uma pausa antes de responder',
    resumo: 'Entre o que te incomodou e a sua resposta, hoje, caiba uma respiração inteira.',
    tradicao:
      'Irritação e pressa aparecem nos textos clássicos entre os sinais de Pitta aumentado. A sugestão tradicional é simples e antiga: esperar, respirar, e só então falar.',
    fisiologia:
      'Uma expiração mais longa que a inspiração costuma acompanhar um estado corporal mais calmo. É o que se observa; não é um botão.',
    acoes: [
      'Antes de responder a uma mensagem que te incomodou, respire uma vez por inteiro.',
      'Se der, escreva a resposta e só envie depois de reler.',
      'Repare se a vontade de responder rápido diminui com a pausa.',
    ],
  },

  // ---------------------------------------------------------------- Kapha
  {
    id: 'AYU-009',
    dosha: 'kapha',
    titulo: 'Começar o dia em movimento',
    resumo:
      'A tradição liga Kapha ao peso e à inércia, e indica movimento logo cedo como contrapeso.',
    tradicao:
      'Terra e água, estabilidade e resistência: é a descrição clássica de Kapha. A manhã é lida nos textos como o período dessa qualidade, e a orientação tradicional é não deixar o corpo parado nela.',
    fisiologia:
      'Movimento logo após acordar costuma acompanhar maior disposição ao longo da manhã, pelo que se observa em grupos.',
    acoes: [
      'Levante-se sem voltar a deitar, mesmo que o movimento seja curto.',
      'Faça alguns minutos de prática em pé antes do café.',
      'Se puder, caminhe um trecho do caminho de hoje.',
    ],
  },
  {
    id: 'AYU-010',
    dosha: 'kapha',
    titulo: 'Jantar mais leve',
    resumo: 'Uma refeição menor e mais cedo à noite, sem muito peso antes de dormir.',
    tradicao:
      'A tradição descreve o fim da noite como período de Kapha e associa a refeição pesada nesse horário a sensação de peso na manhã seguinte.',
    acoes: [
      'Jante um pouco mais cedo do que jantaria hoje.',
      'Deixe a porção maior para o almoço, em vez do jantar.',
      'Prefira sopa ou legumes a algo frito ou muito cremoso.',
    ],
  },
  {
    id: 'AYU-011',
    dosha: 'kapha',
    titulo: 'Variar a rotina',
    resumo: 'Hoje, troque uma coisa de lugar: o caminho, o horário, a ordem das tarefas.',
    tradicao:
      'Onde Vāta pede constância, Kapha pede o contrário: os textos clássicos associam o excesso de Kapha à acomodação, e indicam novidade e estímulo como contrapeso.',
    acoes: [
      'Faça um trajeto diferente do habitual.',
      'Mude a ordem de duas tarefas do dia.',
      'Experimente uma prática que você ainda não fez.',
    ],
  },
  {
    id: 'AYU-012',
    dosha: 'kapha',
    titulo: 'Sabores picantes e amargos',
    resumo:
      'Gengibre, pimenta-do-reino, folhas amargas: os sabores que a tradição indica para Kapha em alta.',
    tradicao:
      'A leitura ayurvédica aponta picante, amargo e adstringente como os sabores que contrabalançam o doce, o salgado e o ácido ligados a Kapha. Daí o gengibre aparecer tanto nos textos.',
    acoes: [
      'Acrescente gengibre fresco ou pimenta-do-reino a uma refeição.',
      'Inclua uma folha amarga, como rúcula ou agrião, no prato.',
      'Vá com calma no doce e no muito cremoso hoje.',
    ],
  },

  // ---------------------------------------------------------------- Geral
  {
    id: 'AYU-013',
    dosha: 'geral',
    titulo: 'Comer sem tela',
    resumo: 'Uma refeição de hoje sem celular, sem televisão e sem trabalho na frente.',
    tradicao:
      'Na tradição ayurvédica, a refeição é um momento inteiro, e não o pano de fundo de outra coisa. A atenção à comida aparece nos textos como parte da própria digestão.',
    fisiologia:
      'Comer distraído costuma acompanhar porções maiores e mastigação mais rápida, pelo que se observa em estudos de comportamento alimentar.',
    acoes: [
      'Escolha uma refeição do dia para fazer sem tela nenhuma.',
      'Sente-se para comer, em vez de comer em pé ou andando.',
      'Repare no sabor dos três primeiros bocados.',
    ],
  },
  {
    id: 'AYU-014',
    dosha: 'geral',
    titulo: 'Água morna ao acordar',
    resumo: 'Um copo de água morna antes do café, com calma.',
    tradicao:
      'É uma das rotinas matinais mais antigas descritas nos textos ayurvédicos, ligada à ideia de despertar o corpo antes de alimentá-lo.',
    acoes: [
      'Deixe a água esquentando enquanto você se levanta.',
      'Beba sentado, sem pressa, antes de qualquer outra coisa.',
      'Se gostar, acrescente algumas gotas de limão.',
    ],
  },
  {
    id: 'AYU-015',
    dosha: 'geral',
    titulo: 'A mesma hora de dormir',
    resumo: 'Hoje, deite no mesmo horário de ontem — mesmo que o dia tenha sido diferente.',
    tradicao:
      'A rotina diária, a dinacharyā, é um dos pilares práticos do Ayurveda, e o horário de dormir é o primeiro item dela nos textos clássicos.',
    fisiologia:
      'Horário de dormir constante está associado a menos sonolência durante o dia. É uma associação de grupo, não uma promessa para esta noite.',
    acoes: [
      'Defina o horário agora, enquanto o dia ainda está no começo.',
      'Comece a se preparar meia hora antes dele.',
      'Se passar do horário, não compense dormindo mais amanhã: volte ao mesmo horário.',
    ],
  },
  {
    id: 'AYU-016',
    dosha: 'geral',
    titulo: 'Mastigar devagar',
    resumo: 'Hoje, mastigue cada bocado um pouco mais do que mastigaria.',
    tradicao:
      'Os textos descrevem a boca como o primeiro passo da digestão, e a pressa ao comer como uma das causas mais comuns de desconforto depois.',
    fisiologia:
      'Comer mais devagar costuma acompanhar maior percepção de saciedade ao longo da refeição, pelo que se observa.',
    acoes: [
      'Apoie o garfo na mesa entre um bocado e outro.',
      'Beba água só depois de engolir, não junto.',
      'Repare quando a vontade de comer começa a diminuir.',
    ],
  },
  {
    id: 'AYU-017',
    dosha: 'geral',
    titulo: 'Um momento de silêncio',
    resumo: 'Cinco minutos sem som nenhum, em algum ponto do dia.',
    tradicao:
      'O recolhimento dos sentidos aparece na tradição do Yoga como prática por si só, e não como preparação para outra coisa.',
    acoes: [
      'Escolha um horário em que você costuma ficar sozinho.',
      'Sente-se e deixe o celular em outro cômodo.',
      'Não espere nada do silêncio; só fique nele.',
    ],
  },
  {
    id: 'AYU-018',
    dosha: 'geral',
    titulo: 'Observar antes de mudar',
    resumo:
      'Antes de mudar a rotina, passe um dia só reparando nela: o que você come, quando dorme, como acorda.',
    tradicao:
      'A avaliação vem antes da conduta nos textos clássicos. A orientação ayurvédica parte do que se observa na pessoa, e não de uma regra igual para todos.',
    acoes: [
      'Anote o que comeu hoje, sem julgar nada.',
      'Repare a que horas a disposição subiu e a que horas caiu.',
      'Amanhã, escolha uma única coisa para mudar.',
    ],
  },
];

export const DICAS_DE_TESTE: DicaDeTeste[] = [
  // Vāta
  {
    id: 'AYD-001',
    dosha: 'vata',
    texto: 'Uma refeição quente e tranquila ajuda a assentar o dia.',
    icone: 'restaurant-outline',
  },
  {
    id: 'AYD-002',
    dosha: 'vata',
    texto: 'Água morna no lugar da gelada é a troca mais simples de hoje.',
    icone: 'water-outline',
  },
  {
    id: 'AYD-003',
    dosha: 'vata',
    texto: 'A tradição liga Vāta ao seco: um fio de azeite no prato pronto é o contrapeso.',
    icone: 'nutrition-outline',
  },
  {
    id: 'AYD-004',
    dosha: 'vata',
    texto: 'Fique mais tempo em menos posições, em vez de encadear muitas.',
    icone: 'leaf-outline',
  },
  {
    id: 'AYD-005',
    dosha: 'vata',
    texto: 'Luz mais baixa na última hora do dia costuma acompanhar um adormecer mais fácil.',
    icone: 'moon-outline',
  },
  {
    id: 'AYD-006',
    dosha: 'vata',
    texto: 'Se o dia for ficar cheio, escolha agora o horário de parar.',
    icone: 'time-outline',
  },

  // Pitta
  {
    id: 'AYD-007',
    dosha: 'pitta',
    texto: 'Entre o que incomodou e a resposta, caiba uma respiração inteira.',
    icone: 'heart-outline',
  },
  {
    id: 'AYD-008',
    dosha: 'pitta',
    texto: 'A tradição liga Pitta ao calor: procure a sombra no miolo do dia.',
    icone: 'sunny-outline',
  },
  {
    id: 'AYD-009',
    dosha: 'pitta',
    texto: 'Folhas verdes e pepino são o que os textos clássicos indicam para o calor.',
    icone: 'leaf-outline',
  },
  {
    id: 'AYD-010',
    dosha: 'pitta',
    texto: 'Hoje, pratique sem cronômetro e sem contagem.',
    icone: 'flame-outline',
  },
  {
    id: 'AYD-011',
    dosha: 'pitta',
    texto: 'Vá com calma na pimenta quando o dia já estiver intenso.',
    icone: 'flame-outline',
  },
  {
    id: 'AYD-012',
    dosha: 'pitta',
    texto: 'Parar antes do limite também é prática.',
    icone: 'heart-outline',
  },

  // Kapha
  {
    id: 'AYD-013',
    dosha: 'kapha',
    texto: 'Movimento logo ao acordar costuma acompanhar mais disposição na manhã.',
    icone: 'sunny-outline',
  },
  {
    id: 'AYD-014',
    dosha: 'kapha',
    texto: 'A tradição liga Kapha ao peso: o gengibre aparece nos textos como contrapeso.',
    icone: 'flame-outline',
  },
  {
    id: 'AYD-015',
    dosha: 'kapha',
    texto: 'Deixe a porção maior para o almoço, e não para o jantar.',
    icone: 'restaurant-outline',
  },
  {
    id: 'AYD-016',
    dosha: 'kapha',
    texto: 'Trocar o caminho de sempre já é novidade suficiente para hoje.',
    icone: 'flower-outline',
  },
  {
    id: 'AYD-017',
    dosha: 'kapha',
    texto: 'Uma folha amarga no prato é o sabor que os clássicos indicam aqui.',
    icone: 'nutrition-outline',
  },
  {
    id: 'AYD-018',
    dosha: 'kapha',
    texto: 'Levantar sem voltar a deitar é a decisão mais difícil da manhã.',
    icone: 'bed-outline',
  },

  // Geral
  {
    id: 'AYD-019',
    dosha: 'geral',
    texto: 'Uma refeição sem tela muda mais o dia do que parece.',
    icone: 'restaurant-outline',
  },
  {
    id: 'AYD-020',
    dosha: 'geral',
    texto: 'Apoiar o garfo entre um bocado e outro é o jeito mais simples de comer devagar.',
    icone: 'time-outline',
  },
  {
    id: 'AYD-021',
    dosha: 'geral',
    texto: 'Um copo de água morna antes do café é uma das rotinas mais antigas dos textos.',
    icone: 'water-outline',
  },
  {
    id: 'AYD-022',
    dosha: 'geral',
    texto: 'Expirações mais longas que as inspirações costumam acompanhar mais quietude.',
    icone: 'leaf-outline',
  },
  {
    id: 'AYD-023',
    dosha: 'geral',
    texto: 'Dormir sempre no mesmo horário pesa mais do que dormir muito numa noite.',
    icone: 'moon-outline',
  },
  {
    id: 'AYD-024',
    dosha: 'geral',
    texto: 'Cinco minutos de silêncio não precisam ter finalidade nenhuma.',
    icone: 'heart-outline',
  },
  {
    id: 'AYD-025',
    dosha: 'geral',
    texto: 'Antes de mudar a rotina, passe um dia só reparando nela.',
    icone: 'time-outline',
  },
  {
    id: 'AYD-026',
    dosha: 'geral',
    texto: 'Sentar para comer, em vez de comer em pé, já é atenção à refeição.',
    icone: 'restaurant-outline',
  },
  {
    id: 'AYD-027',
    dosha: 'geral',
    texto:
      'O que você sente hoje pode não ser o que a leitura geral descreve. Vale mais o que você observa.',
    icone: 'flower-outline',
  },
  {
    id: 'AYD-028',
    dosha: 'geral',
    texto: 'Caminhar um trecho do caminho conta como prática do dia.',
    icone: 'walk-outline',
  },
];
