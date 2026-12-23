import { ref } from 'vue';
import { listarCategorias, listarObjetivos, type TermoDaCozinha } from '@/servicos/cozinha';

/**
 * As categorias e os objetivos da Cozinha, vindos da API (COZ-04).
 *
 * Eram lista fixa no app. Agora a equipe cria e aposenta termos no painel, e
 * o app precisa perguntar. Para não perguntar de novo a cada tela, a resposta
 * fica guardada no módulo: a Cozinha, "Ver todas" e a receita compartilham a
 * mesma carga. Falhou a rede, os chips ficam vazios e a lista de receitas
 * continua funcionando — o filtro é um atalho, não a única porta.
 */
const categorias = ref<TermoDaCozinha[]>([]);
const objetivos = ref<TermoDaCozinha[]>([]);
let carregando: Promise<void> | null = null;

export function usarTaxonomiaDaCozinha() {
  /** Chamar quantas vezes quiser: só a primeira vai à rede. */
  function carregar() {
    if (!carregando) {
      carregando = Promise.all([listarCategorias(), listarObjetivos()])
        .then(([vindas, vindos]) => {
          categorias.value = vindas;
          objetivos.value = vindos;
        })
        .catch((erro) => {
          // Deixa tentar de novo na próxima tela em vez de ficar vazio para sempre.
          carregando = null;
          throw erro;
        });
    }
    return carregando;
  }

  function nomeDoObjetivo(slug: string) {
    return objetivos.value.find((item) => item.slug === slug)?.nome ?? slug;
  }

  function nomeDaCategoria(slug: string) {
    return categorias.value.find((item) => item.slug === slug)?.nome ?? slug;
  }

  return { categorias, objetivos, carregar, nomeDoObjetivo, nomeDaCategoria };
}
