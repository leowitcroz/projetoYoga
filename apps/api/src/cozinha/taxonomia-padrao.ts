/**
 * A taxonomia que o app já mostrava quando categoria e objetivo eram lista
 * fixa no código. Hoje elas vivem no banco e o master pode criar outras; isto
 * aqui é só o ponto de partida, repetido pela migration e pelo seed.
 */
export const CATEGORIAS_PADRAO = [
  {
    id: 'cat-cafe-da-manha',
    nome: 'Café da manhã',
    slug: 'cafe-da-manha',
    icone: 'cafe-outline',
    ordem: 1,
  },
  {
    id: 'cat-refeicoes',
    nome: 'Refeições',
    slug: 'refeicoes',
    icone: 'restaurant-outline',
    ordem: 2,
  },
  { id: 'cat-lanches', nome: 'Lanches', slug: 'lanches', icone: 'nutrition-outline', ordem: 3 },
  { id: 'cat-bebidas', nome: 'Bebidas', slug: 'bebidas', icone: 'water-outline', ordem: 4 },
  { id: 'cat-chas', nome: 'Chás', slug: 'chas', icone: 'leaf-outline', ordem: 5 },
  { id: 'cat-doces', nome: 'Doces saudáveis', slug: 'doces', icone: 'ice-cream-outline', ordem: 6 },
] as const;

export const OBJETIVOS_PADRAO = [
  { id: 'obj-digestao', nome: 'Digestão', slug: 'digestao', icone: 'leaf-outline', ordem: 1 },
  { id: 'obj-energia', nome: 'Energia', slug: 'energia', icone: 'flash-outline', ordem: 2 },
  { id: 'obj-sono', nome: 'Sono', slug: 'sono', icone: 'bed-outline', ordem: 3 },
  { id: 'obj-proteina', nome: 'Proteína', slug: 'proteina', icone: 'barbell-outline', ordem: 4 },
  { id: 'obj-leveza', nome: 'Leveza', slug: 'leveza', icone: 'nutrition-outline', ordem: 5 },
  {
    id: 'obj-imunidade',
    nome: 'Imunidade',
    slug: 'imunidade',
    icone: 'shield-checkmark-outline',
    ordem: 6,
  },
] as const;
