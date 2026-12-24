/**
 * As etapas do onboarding e os nomes das respostas (ONB-01 a ONB-08).
 *
 * Fica aqui, e não dentro de cada tela, por causa do resumo (ONB-07): ele
 * mostra em uma página o que foi respondido em seis, e um nome escrito duas
 * vezes é um nome que vai divergir. A tela mantém o ícone, que é dela.
 */

export interface EtapaDoOnboarding {
  /** O número que `passoConcluido` grava. */
  passo: number;
  rota: string;
  nome: string;
}

export const ETAPAS: EtapaDoOnboarding[] = [
  { passo: 1, rota: '/onboarding', nome: 'Seus objetivos' },
  { passo: 2, rota: '/onboarding/relacao', nome: 'Sua experiência' },
  // ONB-03: a etapa começa pelo consentimento, em tela própria. Quem recusa
  // nunca chega à lista de condições.
  { passo: 3, rota: '/onboarding/consentimento-saude', nome: 'Sua saúde' },
  { passo: 4, rota: '/onboarding/ayurveda', nome: 'Seu Ayurveda' },
  { passo: 5, rota: '/onboarding/preferencias', nome: 'Suas preferências' },
  { passo: 6, rota: '/onboarding/alergias', nome: 'Suas alergias' },
];

export const ULTIMO_PASSO = ETAPAS[ETAPAS.length - 1]!.passo;

export const NOME_DO_OBJETIVO: Record<string, string> = {
  mobilidade: 'Melhorar mobilidade',
  flexibilidade: 'Flexibilidade',
  forca: 'Força',
  // Seção 9: o app não promete resultado. "Reduzir estresse" é como a pessoa
  // nomeou o próprio objetivo, não uma promessa nossa — por isso fica na
  // primeira pessoa dela, e não em "a prática reduz o estresse".
  estresse: 'Reduzir estresse',
  sono: 'Dormir melhor',
  respiracao: 'Respirar melhor',
  meditacao: 'Meditar',
  disposicao: 'Melhorar disposição',
  ayurveda: 'Conhecer Ayurveda',
  filosofia: 'Estudar filosofia do Yoga',
  pratica: 'Aprofundar minha prática',
  formacao: 'Formação profissional',
};

export const NOME_DA_CONSTITUICAO: Record<string, string> = {
  vata: 'Vata',
  pitta: 'Pitta',
  kapha: 'Kapha',
};

export const NOME_DO_ESTADO: Record<string, string> = {
  equilibrio: 'Equilíbrio',
  leve: 'Leve desequilíbrio',
  evidente: 'Desequilíbrio evidente',
};

export const NOME_DO_HORARIO: Record<string, string> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
};

export const NOME_DO_NIVEL: Record<string, string> = {
  nunca: 'Nunca pratiquei',
  basico: 'Básico',
  regular: 'Regular',
  experiente: 'Experiente',
  comecando: 'Começando',
};

export const NOME_DA_AREA: Record<string, string> = {
  asanas: 'Ásanas',
  pranayama: 'Pranáyama',
  meditacao: 'Meditação',
  nidra: 'Yoga Nidra',
  kriyas: 'Kriyas',
  filosofia: 'Filosofia',
  ayurveda: 'Ayurveda',
};

/**
 * As listas de opção, para quem precisar delas fora do cadastro.
 *
 * Nasceram repetidas em cada tela do onboarding, com os ícones junto. O "Editar
 * perfil" (EU-04) seria o **terceiro** lugar a escrever "Hatha, Ashtanga,
 * Vinyasa..." à mão, e três cópias de uma lista são três lugares para ela
 * divergir. Os ícones continuam em cada tela, porque são dela.
 */

/** Os doze objetivos do ONB-01, na ordem da tela. */
export const OBJETIVOS = Object.keys(NOME_DO_OBJETIVO);

/** As sete áreas do ONB-02, nesta ordem. */
export const AREAS = [
  'asanas',
  'pranayama',
  'meditacao',
  'nidra',
  'kriyas',
  'filosofia',
  'ayurveda',
];

/** A escala do ONB-02. `comecando` não entra: é valor antigo, só de leitura. */
export const NIVEIS = ['nunca', 'basico', 'regular', 'experiente'];

export const CONSTITUICOES = Object.keys(NOME_DA_CONSTITUICAO);

export const ESTADOS = Object.keys(NOME_DO_ESTADO);

export const HORARIOS = Object.keys(NOME_DO_HORARIO);

/** Passo 5 (ONB-06). Guardados com a grafia da tela: é o que vai para o banco. */
export const ESTILOS = [
  'Hatha',
  'Ashtanga',
  'Vinyasa',
  'Restaurativo',
  'Yin Yoga',
  'Práticas suaves',
  'Práticas vigorosas',
];

export const TEMAS = [
  'Pranáyama',
  'Meditação',
  'Yoga Nidra',
  'Filosofia',
  'Fisiologia',
  'Alimentação saudável',
];

/**
 * A meta semanal oferecida em Eu (JOR-002, EU-01).
 *
 * Começa em 1: uma prática por semana é uma meta legítima, e o app que só
 * aceita três está dizendo a quem tem uma hora por semana que ele não serve.
 */
export const METAS_SEMANAIS = [1, 2, 3, 4, 5, 6, 7];
