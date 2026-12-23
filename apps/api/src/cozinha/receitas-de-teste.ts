/**
 * Receitas e conteúdos fictícios da Cozinha (COZ-01, COZ-02).
 *
 * Mesma natureza do catálogo de práticas e dos cursos: material de
 * desenvolvimento, para a tela ter o que mostrar enquanto a nutricionista e os
 * professores não cadastram o conteúdo de verdade.
 *
 * Duas regras moldam os textos, e vêm da seção 9 do plano:
 *
 *  - **Os dois blocos não se misturam.** `nutricao` fala do que a ciência
 *    observa; `ayurveda` fala do que a tradição descreve. Cada um no seu
 *    campo, e o ayurvédico sempre identificado como leitura tradicional.
 *  - **Nada promete resultado.** "costuma acompanhar", "a tradição associa" —
 *    nunca "melhora a digestão" ou "fortalece a imunidade".
 *
 * IMPORTANTE: precisam de revisão profissional antes de ir para alunos.
 */

export interface ReceitaDeTeste {
  id: string;
  titulo: string;
  subtitulo: string;
  tempoMin: number;
  dificuldade: 'facil' | 'medio' | 'dificil';
  destaqueTag: string;
  categoria: string;
  objetivos: string[];
  ingredientes: string[];
  preparo: string[];
  nutricao: string;
  ayurveda: string;
  alergenos: string[];
  destaqueHoje: boolean;
}

export const RECEITAS_DE_TESTE: ReceitaDeTeste[] = [
  {
    id: 'REC-001',
    titulo: 'Bowl quente de aveia e especiarias',
    subtitulo: 'Aveia cozida com canela, cardamomo e maçã',
    tempoMin: 15,
    dificuldade: 'facil',
    destaqueTag: 'Equilíbrio e energia',
    categoria: 'cafe-da-manha',
    objetivos: ['energia', 'digestao'],
    ingredientes: [
      '1/2 xícara de aveia em flocos',
      '1 xícara de água ou bebida vegetal',
      '1 maçã pequena picada',
      '1 pitada de canela em pó',
      '2 sementes de cardamomo',
      '1 colher de chá de melado',
    ],
    preparo: [
      'Leve a água ao fogo com a canela e o cardamomo até levantar fervura.',
      'Acrescente a aveia e a maçã, e cozinhe em fogo baixo por 8 minutos, mexendo de vez em quando.',
      'Desligue, tampe e deixe descansar 3 minutos.',
      'Sirva morno, com o melado por cima.',
    ],
    nutricao:
      'A aveia traz fibra solúvel, que torna a absorção dos carboidratos mais lenta. É o que costuma acompanhar a sensação de saciedade mais longa depois do café da manhã.',
    ayurveda:
      'Na leitura ayurvédica, preparações quentes e úmidas pela manhã são associadas ao conforto de Vāta. A canela e o cardamomo entram na tradição como especiarias que aquecem.',
    alergenos: ['gluten'],
    destaqueHoje: true,
  },
  {
    id: 'REC-002',
    titulo: 'Arroz com legumes e ervas',
    subtitulo: 'Prato único de arroz integral, cenoura e abobrinha',
    tempoMin: 25,
    dificuldade: 'medio',
    destaqueTag: 'Digestão e leveza',
    categoria: 'refeicoes',
    objetivos: ['digestao', 'leveza'],
    ingredientes: [
      '1 xícara de arroz integral',
      '1 cenoura em cubos pequenos',
      '1 abobrinha em cubos',
      '1 colher de chá de cominho em grão',
      '1 colher de sopa de ghee ou azeite',
      'Sal e salsinha a gosto',
    ],
    preparo: [
      'Aqueça o ghee e deixe o cominho estalar por alguns segundos.',
      'Junte a cenoura e refogue por 2 minutos; acrescente a abobrinha.',
      'Adicione o arroz e duas xícaras de água quente, e cozinhe tampado por 20 minutos.',
      'Desligue, deixe descansar 5 minutos e finalize com salsinha.',
    ],
    nutricao:
      'Legumes bem cozidos têm a fibra amolecida pelo calor, o que costuma tornar a refeição mais fácil de digerir do que a mesma combinação crua.',
    ayurveda:
      'A tradição descreve o cominho como especiaria que acompanha o fogo digestivo. Legumes cozidos com gordura boa são a base do que ela chama de alimento de fácil assimilação.',
    alergenos: [],
    destaqueHoje: true,
  },
  {
    id: 'REC-003',
    titulo: 'Kitchari de mung e arroz',
    subtitulo: 'O prato de descanso da cozinha ayurvédica',
    tempoMin: 40,
    dificuldade: 'medio',
    destaqueTag: 'Digestão e leveza',
    categoria: 'refeicoes',
    objetivos: ['digestao', 'leveza', 'proteina'],
    ingredientes: [
      '1/2 xícara de feijão mung partido',
      '1/2 xícara de arroz branco',
      '1 colher de sopa de ghee',
      '1 colher de chá de cúrcuma',
      '1 colher de chá de cominho',
      '1 pedaço pequeno de gengibre ralado',
      'Sal a gosto',
    ],
    preparo: [
      'Lave o mung e o arroz até a água sair limpa.',
      'Aqueça o ghee, doure o cominho e o gengibre, e junte a cúrcuma.',
      'Acrescente o mung, o arroz e seis xícaras de água.',
      'Cozinhe em fogo baixo por 30 minutos, até ficar cremoso. Sirva quente.',
    ],
    nutricao:
      'Leguminosa e cereal juntos oferecem um conjunto de aminoácidos mais completo do que cada um sozinho. O cozimento longo deixa o amido mais disponível.',
    ayurveda:
      'É a preparação que a tradição ayurvédica indica para períodos de descanso digestivo. Ela a descreve como adequada às três constituições.',
    alergenos: [],
    destaqueHoje: true,
  },
  {
    id: 'REC-004',
    titulo: 'Chá de gengibre, limão e erva-doce',
    subtitulo: 'Infusão morna para depois das refeições',
    tempoMin: 8,
    dificuldade: 'facil',
    destaqueTag: 'Digestão e leveza',
    categoria: 'chas',
    objetivos: ['digestao'],
    ingredientes: [
      '2 rodelas finas de gengibre fresco',
      '1 colher de chá de sementes de erva-doce',
      '1 fatia de limão',
      '300 ml de água',
    ],
    preparo: [
      'Ferva a água com o gengibre e a erva-doce por 5 minutos.',
      'Desligue, tampe e deixe em infusão por mais 3 minutos.',
      'Coe e acrescente o limão antes de servir.',
    ],
    nutricao:
      'Bebidas mornas depois de comer são uma escolha confortável para muita gente. O que se observa é conforto relatado, não um efeito sobre a digestão em si.',
    ayurveda:
      'A tradição associa o gengibre e a erva-doce ao agni, o fogo digestivo, e recomenda a infusão morna em vez de gelada.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-005',
    titulo: 'Leite dourado de cúrcuma',
    subtitulo: 'Bebida quente de fim de dia',
    tempoMin: 10,
    dificuldade: 'facil',
    destaqueTag: 'Para desacelerar',
    categoria: 'bebidas',
    objetivos: ['sono', 'imunidade'],
    ingredientes: [
      '250 ml de bebida vegetal',
      '1 colher de chá de cúrcuma em pó',
      '1 pitada de pimenta-do-reino',
      '1 pau de canela',
      '1 colher de chá de mel ou melado',
    ],
    preparo: [
      'Aqueça a bebida vegetal com a canela, sem deixar ferver.',
      'Acrescente a cúrcuma e a pimenta, e mexa por 2 minutos.',
      'Retire a canela, adoce e beba ainda morno.',
    ],
    nutricao:
      'A pimenta-do-reino aparece na receita porque estudos observam que ela aumenta a absorção da curcumina. Uma bebida quente à noite é parte de muitos rituais de fim de dia.',
    ayurveda:
      'Na leitura tradicional, o leite morno com especiarias é uma preparação de fim de tarde, associada ao período de Kapha e ao repouso.',
    alergenos: ['mel'],
    destaqueHoje: false,
  },
  {
    id: 'REC-006',
    titulo: 'Mingau de painço com tâmaras',
    subtitulo: 'Café da manhã sem glúten',
    tempoMin: 20,
    dificuldade: 'facil',
    destaqueTag: 'Equilíbrio e energia',
    categoria: 'cafe-da-manha',
    objetivos: ['energia', 'digestao'],
    ingredientes: [
      '1/2 xícara de painço',
      '1 1/2 xícara de água',
      '3 tâmaras picadas',
      '1 pitada de noz-moscada',
      '1 colher de chá de ghee',
    ],
    preparo: [
      'Lave o painço e escorra.',
      'Cozinhe com a água e as tâmaras por 15 minutos, em fogo baixo.',
      'Finalize com a noz-moscada e o ghee.',
    ],
    nutricao:
      'O painço é um cereal sem glúten, o que o torna uma alternativa para quem evita trigo, aveia comum ou centeio.',
    ayurveda:
      'A tradição descreve o painço como cereal leve e seco; servi-lo com ghee e tâmaras é a forma que ela indica para equilibrar essa secura.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-007',
    titulo: 'Sopa de lentilha vermelha',
    subtitulo: 'Cremosa, pronta em meia hora',
    tempoMin: 30,
    dificuldade: 'facil',
    destaqueTag: 'Proteína do dia',
    categoria: 'refeicoes',
    objetivos: ['proteina', 'digestao'],
    ingredientes: [
      '1 xícara de lentilha vermelha',
      '1 cebola picada',
      '1 dente de alho',
      '1 colher de chá de cúrcuma',
      '1 colher de chá de cominho',
      '1 litro de água',
      'Sal e limão a gosto',
    ],
    preparo: [
      'Refogue a cebola e o alho até ficarem translúcidos.',
      'Junte as especiarias e a lentilha, e mexa por 1 minuto.',
      'Acrescente a água e cozinhe por 25 minutos, até desmanchar.',
      'Bata ou amasse levemente e finalize com limão.',
    ],
    nutricao:
      'A lentilha vermelha é descascada: cozinha mais rápido e costuma ser relatada como mais fácil de digerir do que as leguminosas com casca.',
    ayurveda:
      'Entre as leguminosas, a tradição ayurvédica aponta a lentilha vermelha e o mung como as mais leves.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-008',
    titulo: 'Homus de grão-de-bico',
    subtitulo: 'Para o lanche da tarde, com pão ou legumes',
    tempoMin: 15,
    dificuldade: 'facil',
    destaqueTag: 'Proteína do dia',
    categoria: 'lanches',
    objetivos: ['proteina', 'energia'],
    ingredientes: [
      '2 xícaras de grão-de-bico cozido',
      '2 colheres de sopa de tahine',
      'Suco de 1 limão',
      '1 dente de alho',
      '3 colheres de sopa de azeite',
      'Cominho e sal a gosto',
    ],
    preparo: [
      'Bata todos os ingredientes no processador até ficar liso.',
      'Ajuste a textura com água gelada, uma colher por vez.',
      'Sirva com azeite e cominho por cima.',
    ],
    nutricao:
      'Grão-de-bico com tahine combina leguminosa e semente, o que amplia o conjunto de aminoácidos em relação a cada um separado.',
    ayurveda:
      'A tradição considera o grão-de-bico mais pesado que o mung, e sugere o cominho e o limão como acompanhamento.',
    alergenos: ['oleaginosas'],
    destaqueHoje: false,
  },
  {
    id: 'REC-009',
    titulo: 'Chá de hortelã e erva-cidreira',
    subtitulo: 'Infusão leve para a noite',
    tempoMin: 6,
    dificuldade: 'facil',
    destaqueTag: 'Para desacelerar',
    categoria: 'chas',
    objetivos: ['sono', 'leveza'],
    ingredientes: [
      '1 punhado de folhas frescas de hortelã',
      '1 punhado de erva-cidreira',
      '300 ml de água quente',
    ],
    preparo: [
      'Aqueça a água sem deixar ferver.',
      'Despeje sobre as folhas e tampe.',
      'Deixe em infusão por 5 minutos e coe.',
    ],
    nutricao:
      'Infusões sem cafeína são uma escolha comum no fim do dia, quando bebidas estimulantes costumam atrapalhar quem tem sono sensível.',
    ayurveda:
      'A tradição descreve a hortelã como refrescante e a indica nos períodos de calor.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-010',
    titulo: 'Legumes assados com ervas',
    subtitulo: 'Acompanhamento que vira refeição',
    tempoMin: 45,
    dificuldade: 'facil',
    destaqueTag: 'Digestão e leveza',
    categoria: 'refeicoes',
    objetivos: ['leveza', 'digestao'],
    ingredientes: [
      '1 batata-doce em cubos',
      '1 abóbora pequena em cubos',
      '1 cenoura em rodelas',
      '2 colheres de sopa de azeite',
      'Alecrim, tomilho e sal',
    ],
    preparo: [
      'Aqueça o forno a 200 °C.',
      'Misture os legumes com o azeite e as ervas.',
      'Asse por 35 a 40 minutos, virando na metade do tempo.',
    ],
    nutricao:
      'Assar concentra o sabor e dispensa fritura. Os legumes alaranjados são fonte de carotenoides, que o corpo aproveita melhor na presença de gordura.',
    ayurveda:
      'A tradição associa os sabores doces e quentes da abóbora e da batata-doce ao aconchego, e os indica na estação fria.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-011',
    titulo: 'Bolinhas de tâmara e castanha',
    subtitulo: 'Doce sem açúcar adicionado',
    tempoMin: 15,
    dificuldade: 'facil',
    destaqueTag: 'Equilíbrio e energia',
    categoria: 'doces',
    objetivos: ['energia'],
    ingredientes: [
      '1 xícara de tâmaras sem caroço',
      '1/2 xícara de castanha-de-caju',
      '1 colher de sopa de cacau em pó',
      '1 pitada de sal',
      'Coco ralado para envolver',
    ],
    preparo: [
      'Bata as castanhas até virarem farofa grossa.',
      'Acrescente as tâmaras, o cacau e o sal, e bata até formar uma massa.',
      'Enrole em bolinhas e passe no coco ralado.',
      'Leve à geladeira por 30 minutos.',
    ],
    nutricao:
      'A doçura vem da fruta, que chega acompanhada de fibra — diferente do açúcar isolado.',
    ayurveda:
      'A tâmara aparece na tradição como alimento doce e nutritivo, indicado em pequenas porções.',
    alergenos: ['oleaginosas'],
    destaqueHoje: false,
  },
  {
    id: 'REC-012',
    titulo: 'Suco verde de pepino e hortelã',
    subtitulo: 'Bebida fresca para o meio da manhã',
    tempoMin: 7,
    dificuldade: 'facil',
    destaqueTag: 'Digestão e leveza',
    categoria: 'bebidas',
    objetivos: ['leveza', 'digestao'],
    ingredientes: [
      '1 pepino',
      '1 punhado de hortelã',
      '1 maçã verde',
      'Suco de 1/2 limão',
      '200 ml de água',
    ],
    preparo: [
      'Bata tudo no liquidificador.',
      'Coe se preferir mais leve.',
      'Beba em seguida, em temperatura ambiente.',
    ],
    nutricao:
      'Bebidas batidas na hora preservam mais fibra do que as coadas. A fibra é o que diferencia o suco integral do suco clarificado.',
    ayurveda:
      'Na leitura tradicional, o pepino é refrescante; ela sugere evitá-lo gelado para quem tem digestão sensível.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-013',
    titulo: 'Panqueca de banana e aveia',
    subtitulo: 'Café da manhã de três ingredientes',
    tempoMin: 12,
    dificuldade: 'facil',
    destaqueTag: 'Equilíbrio e energia',
    categoria: 'cafe-da-manha',
    objetivos: ['energia', 'proteina'],
    ingredientes: [
      '1 banana madura',
      '2 ovos',
      '4 colheres de sopa de aveia em flocos finos',
      '1 pitada de canela',
    ],
    preparo: [
      'Amasse a banana e misture com os ovos e a aveia.',
      'Deixe a massa descansar 5 minutos.',
      'Doure dos dois lados em frigideira antiaderente, em fogo baixo.',
    ],
    nutricao:
      'Ovo e aveia juntos trazem proteína e fibra ao café da manhã, combinação que costuma acompanhar maior saciedade pela manhã.',
    ayurveda:
      'A tradição classifica a banana madura como doce e pesada, e sugere a canela para acompanhar.',
    alergenos: ['ovo', 'gluten'],
    destaqueHoje: false,
  },
  {
    id: 'REC-014',
    titulo: 'Chá de canela e cravo',
    subtitulo: 'Infusão quente para dias frios',
    tempoMin: 10,
    dificuldade: 'facil',
    destaqueTag: 'Para aquecer',
    categoria: 'chas',
    objetivos: ['imunidade', 'digestao'],
    ingredientes: [
      '1 pau de canela',
      '3 cravos-da-índia',
      '2 rodelas de gengibre',
      '400 ml de água',
    ],
    preparo: [
      'Ferva tudo junto por 7 minutos.',
      'Tampe e descanse 3 minutos.',
      'Coe e sirva quente.',
    ],
    nutricao:
      'Beber líquidos quentes é uma forma simples de manter a hidratação nos dias frios, quando costuma dar menos vontade de beber água.',
    ayurveda:
      'Canela, cravo e gengibre aparecem na tradição como o trio que aquece, indicado para o inverno.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-015',
    titulo: 'Tapioca com pasta de amendoim',
    subtitulo: 'Lanche rápido antes da prática',
    tempoMin: 8,
    dificuldade: 'facil',
    destaqueTag: 'Equilíbrio e energia',
    categoria: 'lanches',
    objetivos: ['energia'],
    ingredientes: [
      '3 colheres de sopa de goma de tapioca',
      '1 colher de sopa de pasta de amendoim',
      '1/2 banana em rodelas',
      'Canela a gosto',
    ],
    preparo: [
      'Espalhe a goma na frigideira quente até firmar.',
      'Vire, recheie com a pasta e a banana.',
      'Dobre, polvilhe canela e sirva.',
    ],
    nutricao:
      'A tapioca é quase só amido. A pasta de amendoim acrescenta gordura e proteína, o que torna o lanche mais sustentado.',
    ayurveda:
      'A tradição descreve a tapioca como leve e de fácil assimilação, e sugere acompanhá-la de algo mais substancial.',
    alergenos: ['oleaginosas'],
    destaqueHoje: false,
  },
  {
    id: 'REC-016',
    titulo: 'Compota de maçã com cravo',
    subtitulo: 'Doce morno, de colher',
    tempoMin: 20,
    dificuldade: 'facil',
    destaqueTag: 'Digestão e leveza',
    categoria: 'doces',
    objetivos: ['digestao', 'sono'],
    ingredientes: [
      '3 maçãs em cubos',
      '2 cravos-da-índia',
      '1 pau de canela',
      '100 ml de água',
    ],
    preparo: [
      'Cozinhe tudo em fogo baixo por 15 minutos, tampado.',
      'Amasse levemente com o garfo.',
      'Retire as especiarias e sirva morno.',
    ],
    nutricao:
      'A fruta cozida tem a fibra amolecida, o que costuma ser relatado como mais confortável à noite do que a fruta crua.',
    ayurveda:
      'A maçã cozida com especiarias é, na tradição, uma das formas indicadas de comer fruta sem pesar.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-017',
    titulo: 'Caldo de abóbora com gengibre',
    subtitulo: 'Jantar leve e quente',
    tempoMin: 30,
    dificuldade: 'facil',
    destaqueTag: 'Para desacelerar',
    categoria: 'refeicoes',
    objetivos: ['sono', 'leveza', 'imunidade'],
    ingredientes: [
      '500 g de abóbora em cubos',
      '1 pedaço de gengibre',
      '1 cebola',
      '700 ml de água',
      '1 colher de sopa de azeite',
      'Sal e pimenta a gosto',
    ],
    preparo: [
      'Refogue a cebola e o gengibre no azeite.',
      'Junte a abóbora e a água, e cozinhe por 20 minutos.',
      'Bata até ficar cremoso e acerte o sal.',
    ],
    nutricao:
      'Refeições líquidas e quentes à noite são uma opção leve para quem janta tarde.',
    ayurveda:
      'A tradição indica caldos quentes no fim do dia e descreve a abóbora como alimento doce e aconchegante.',
    alergenos: [],
    destaqueHoje: false,
  },
  {
    id: 'REC-018',
    titulo: 'Iogurte com sementes e mel',
    subtitulo: 'Lanche da tarde em dois minutos',
    tempoMin: 5,
    dificuldade: 'facil',
    destaqueTag: 'Proteína do dia',
    categoria: 'lanches',
    objetivos: ['proteina', 'imunidade'],
    ingredientes: [
      '1 pote de iogurte natural',
      '1 colher de sopa de sementes de abóbora',
      '1 colher de chá de mel',
      '1 pitada de cardamomo',
    ],
    preparo: [
      'Coloque o iogurte numa tigela.',
      'Espalhe as sementes por cima.',
      'Finalize com o mel e o cardamomo.',
    ],
    nutricao:
      'Iogurte e sementes somam proteína e gordura ao lanche. Quem tem intolerância à lactose costuma tolerar melhor as versões fermentadas por mais tempo.',
    ayurveda:
      'A tradição considera o iogurte pesado à noite e o indica no meio do dia, com especiarias para acompanhar.',
    alergenos: ['lactose', 'mel'],
    destaqueHoje: false,
  },
];

export interface EnsinoDeTeste {
  id: string;
  titulo: string;
  resumo: string;
  conteudo: string;
  tempoLeituraMin: number;
  categoria: string;
}

export const ENSINOS_DE_TESTE: EnsinoDeTeste[] = [
  {
    id: 'ENS-001',
    titulo: 'Especiarias que transformam',
    resumo: 'Sabor, saúde e equilíbrio.',
    tempoLeituraMin: 5,
    categoria: 'ingredientes',
    conteudo: [
      'Especiaria não é só sabor. Na cozinha de tradição indiana, ela é o que ajusta uma preparação ao corpo de quem vai comer — e o que torna um prato simples interessante o bastante para ser repetido.',
      'Cinco que resolvem quase tudo: cominho, coentro em grão, cúrcuma, gengibre e canela. Com elas no armário, a maior parte das receitas desta aba já sai.',
      'O cominho vai no início, no óleo quente, até estalar. O coentro acompanha. A cúrcuma entra depois, porque queima rápido e amarga. O gengibre fresco vale mais que o em pó quando o prato é rápido.',
      'Uma observação sobre proporção: especiaria em excesso domina. Comece com uma colher de chá para quatro porções e ajuste da próxima vez. A tradição fala em acompanhar o alimento, não em cobri-lo.',
      'A canela fecha a lista porque atravessa o doce e o salgado. Num mingau de manhã, num caldo de abóbora, num chá à noite.',
    ].join('\n'),
  },
  {
    id: 'ENS-002',
    titulo: 'Agni e digestão',
    resumo: 'Como os alimentos podem apoiar seu fogo digestivo.',
    tempoLeituraMin: 6,
    categoria: 'ayurveda',
    conteudo: [
      'Agni é a palavra que o Ayurveda usa para o fogo digestivo. Vale dizer de saída o que ela é: um conceito da tradição, uma forma de descrever o que se observa na prática — não um órgão nem uma medida de laboratório.',
      'O que a tradição descreve: quando o agni está firme, a comida é bem aproveitada e a pessoa sente fome em horários regulares. Quando está fraco, aparecem o peso depois de comer, a falta de apetite e a sensação de que a refeição ficou parada.',
      'As recomendações que ela faz são bastante concretas. Comer quente, em porções que caibam nas duas mãos em concha. Respeitar o intervalo entre refeições. Preferir o cozido ao cru quando a digestão está sensível. Beber pouco líquido gelado junto da comida.',
      'A ciência nutricional não trabalha com o conceito de agni, mas várias dessas orientações têm paralelo: alimentos cozidos têm a fibra amolecida, e porções menores distribuídas costumam ser relatadas como mais confortáveis.',
      'Onde as duas leituras não se encontram, este app apresenta cada uma no seu lugar — e é por isso que toda receita aqui tem os dois blocos separados.',
    ].join('\n'),
  },
  {
    id: 'ENS-003',
    titulo: 'Os seis sabores',
    resumo: 'Doce, ácido, salgado, picante, amargo e adstringente.',
    tempoLeituraMin: 5,
    categoria: 'ayurveda',
    conteudo: [
      'A tradição ayurvédica descreve seis sabores e sugere que todos apareçam ao longo do dia, não necessariamente no mesmo prato.',
      'Doce: cereais, raízes, leite. Ácido: limão, fermentados. Salgado: o sal e as algas. Picante: gengibre, pimenta, mostarda. Amargo: folhas verdes escuras, cúrcuma. Adstringente: leguminosas, romã, chá.',
      'A ideia por trás disso, na leitura tradicional, é que cada sabor puxa o corpo para um lado, e a variedade evita que um domine.',
      'Na prática de cozinha, serve como uma lista de conferência: se o seu dia teve só doce e salgado — o que é comum —, uma salada amarga no almoço ou um chá adstringente à tarde já muda o conjunto.',
    ].join('\n'),
  },
  {
    id: 'ENS-004',
    titulo: 'Ghee: o que é e como fazer',
    resumo: 'Manteiga clarificada, passo a passo.',
    tempoLeituraMin: 4,
    categoria: 'tecnica',
    conteudo: [
      'Ghee é manteiga cozida até a água evaporar e os sólidos do leite se separarem. O que sobra é gordura quase pura, que aguenta temperatura alta sem queimar e dura meses fora da geladeira.',
      'Como fazer: derreta 500 g de manteiga sem sal em fogo baixo. Ela vai espumar, depois borbulhar. Em 20 a 25 minutos a espuma assenta e os sólidos no fundo ficam dourados, com cheiro de castanha.',
      'Desligue nesse ponto. Passados mais dois minutos, ele queima e amarga. Coe quente, com um pano fino, para um vidro seco.',
      'Quem tem intolerância à lactose costuma tolerar o ghee melhor que a manteiga, porque a maior parte dos sólidos do leite fica no coador — mas isso varia, e quem tem alergia à proteína do leite deve evitá-lo.',
    ].join('\n'),
  },
  {
    id: 'ENS-005',
    titulo: 'Como montar um prato equilibrado',
    resumo: 'Proporções simples, sem pesar nada.',
    tempoLeituraMin: 4,
    categoria: 'rotina',
    conteudo: [
      'Uma forma de montar o prato sem balança: metade de legumes e verduras, um quarto de cereal ou raiz, um quarto de leguminosa, ovo, peixe ou carne. Uma gordura boa por cima.',
      'Essa proporção não é regra fixa — é um ponto de partida que funciona para a maioria das refeições e dispensa cálculo.',
      'Quem pratica de manhã costuma preferir o café leve e o almoço mais substancial. Quem pratica à noite, o contrário. Vale observar como seu corpo responde em vez de seguir uma fórmula.',
      'O app não substitui orientação de nutricionista, e um plano alimentar individual é trabalho de profissional.',
    ].join('\n'),
  },
  {
    id: 'ENS-006',
    titulo: 'Deixar de molho: por quê',
    resumo: 'Grãos, leguminosas e oleaginosas.',
    tempoLeituraMin: 3,
    categoria: 'tecnica',
    conteudo: [
      'Deixar leguminosas e grãos de molho reduz o tempo de cozimento e é relatado como melhora no conforto digestivo por muita gente.',
      'Tempos que funcionam: feijões e grão-de-bico, 8 a 12 horas. Lentilha e mung, 4 horas. Arroz integral, 2 horas. Castanhas, 4 a 6 horas.',
      'Troque a água do molho antes de cozinhar, e não a aproveite.',
      'A tradição ayurvédica recomenda o molho pelo mesmo motivo prático: alimento mais fácil de assimilar.',
    ].join('\n'),
  },
  {
    id: 'ENS-007',
    titulo: 'A rotina da cozinha de domingo',
    resumo: 'Uma hora que rende a semana.',
    tempoLeituraMin: 4,
    categoria: 'rotina',
    conteudo: [
      'A maior barreira para comer bem durante a semana não é a receita — é o tempo no dia a dia. Uma hora no fim de semana resolve boa parte.',
      'O que vale deixar pronto: um cereal cozido, uma leguminosa cozida, legumes assados e um molho ou pasta. Com isso, montar uma refeição vira questão de minutos.',
      'Guarde em potes de vidro, separado e frio. Cereal e leguminosa duram de 3 a 4 dias na geladeira; legumes assados, 3 dias.',
      'Deixe de molho na noite de sábado o que vai cozinhar no domingo. É o passo que mais economiza tempo.',
    ].join('\n'),
  },
];
