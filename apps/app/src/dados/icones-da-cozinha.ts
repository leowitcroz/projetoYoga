import {
  barbellOutline,
  bedOutline,
  cafeOutline,
  flameOutline,
  flashOutline,
  flowerOutline,
  heartOutline,
  iceCreamOutline,
  leafOutline,
  moonOutline,
  nutritionOutline,
  restaurantOutline,
  shieldCheckmarkOutline,
  sunnyOutline,
  timeOutline,
  waterOutline,
} from 'ionicons/icons';

/**
 * Os ícones que uma categoria ou objetivo de receita pode usar (COZ-04).
 *
 * O banco guarda o nome do ícone, não o desenho: o painel escolhe por nome e
 * aqui ele vira o SVG. A lista é fechada de propósito — o app importa só o
 * que usa, e nome solto no banco não deve virar ícone quebrado na tela.
 */
export const ICONES_DA_COZINHA: Record<string, string> = {
  'barbell-outline': barbellOutline,
  'bed-outline': bedOutline,
  'cafe-outline': cafeOutline,
  'flame-outline': flameOutline,
  'flash-outline': flashOutline,
  'flower-outline': flowerOutline,
  'heart-outline': heartOutline,
  'ice-cream-outline': iceCreamOutline,
  'leaf-outline': leafOutline,
  'moon-outline': moonOutline,
  'nutrition-outline': nutritionOutline,
  'restaurant-outline': restaurantOutline,
  'shield-checkmark-outline': shieldCheckmarkOutline,
  'sunny-outline': sunnyOutline,
  'time-outline': timeOutline,
  'water-outline': waterOutline,
};

/** Categoria sem ícone, ou com um nome que o app não conhece, ganha a folha. */
export function iconeDaCozinha(nome: string | null | undefined) {
  return (nome && ICONES_DA_COZINHA[nome]) || leafOutline;
}

/** Os nomes que o painel pode oferecer numa lista. */
export const NOMES_DE_ICONES = Object.keys(ICONES_DA_COZINHA);
