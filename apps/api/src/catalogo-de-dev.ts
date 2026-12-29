import type { Conteudo, Modalidade, PerfilDeEfeito } from '@life/shared';

/**
 * Práticas fictícias **só para o banco de desenvolvimento**.
 *
 * Separado do `CATALOGO_DE_TESTE` de propósito. Aquele é a base dos testes
 * unitários do motor: dezenas de asserções dependem de quantas práticas ele
 * tem, de quais durações existem e de qual delas vence num ranking. Acrescentar
 * conteúdo lá quebraria testes que não têm nada a ver com conteúdo novo, e
 * esconderia regressões de verdade no meio do barulho.
 *
 * Aqui o objetivo é outro: dar ao aparelho um catálogo largo o bastante para
 * exercitar à mão o que a bateria de 29/12/2026 mediu em memória — tempos de 10
 * a 60 minutos com opção de verdade em cada faixa, as nove modalidades, e
 * **cargas de segurança preenchidas**, que é o que faltava para os filtros de
 * dor (SEG-001, SEG-002, SEG-009, SEG-R05) terem o que filtrar: no catálogo de
 * teste só três das vinte e duas práticas declaram `cargaCervical`.
 *
 * As cargas seguem a escala 0 a 3 do Bloco 1 e foram preenchidas pelo que cada
 * prática pede do corpo, não por sorteio: invertida carrega cervical e ombros,
 * flexão profunda carrega lombar, ajoelhar carrega joelho, prancha carrega
 * punhos. Continua sendo conteúdo inventado — o catálogo de verdade é o que os
 * professores cadastram no painel.
 */

function efeito(parcial: Partial<PerfilDeEfeito>): PerfilDeEfeito {
  return {
    intensidade: 0,
    mobilidade: 0,
    respiracaoCalma: 0,
    yogaNidra: 0,
    relaxamento: 0,
    ativacao: 0,
    ...parcial,
  };
}

interface Atalho {
  id: string;
  titulo: string;
  modalidade: Modalidade;
  duracaoMin: number;
  nivelTecnico: 1 | 2 | 3 | 4 | 5;
  demandaFisica: 1 | 2 | 3 | 4 | 5;
  area: Conteudo['area'];
  objetivos: Conteudo['objetivos'];
  caracteristicas: Partial<PerfilDeEfeito>;
  extras?: Partial<Conteudo>;
}

function pratica(atalho: Atalho): Conteudo {
  const { caracteristicas, extras, ...resto } = atalho;
  return {
    tipo: 'pratica',
    aprovado: true,
    professor: 'Marcos Crozetta',
    caracteristicas: efeito(caracteristicas),
    ...resto,
    ...extras,
  };
}

/** Nomes das trilhas que só existem no banco de desenvolvimento. */
export const NOMES_DAS_TRILHAS_DE_DEV: Record<string, string> = {
  'TRILHA-HATHA-01': 'Hatha do começo ao fim',
};

export const CATALOGO_DE_DEV: Conteudo[] = [
  // --- Curtas: 10 a 20 minutos ---------------------------------------------
  pratica({
    id: 'DEV-001',
    titulo: 'Respiração quadrada para começar o dia',
    modalidade: 'pranayama',
    duracaoMin: 10,
    nivelTecnico: 1,
    demandaFisica: 1,
    area: 'pranayama',
    objetivos: { respiracao: 5, estresse: 3 },
    caracteristicas: { respiracaoCalma: 5, relaxamento: 3 },
    extras: { cargaCervical: 0, cargaLombar: 0, cargaJoelho: 0 },
  }),
  pratica({
    id: 'DEV-002',
    titulo: 'Pausa de dez minutos na cadeira',
    modalidade: 'mobilidade',
    duracaoMin: 10,
    nivelTecnico: 1,
    demandaFisica: 1,
    area: 'asanas',
    objetivos: { mobilidade: 4, estresse: 3 },
    caracteristicas: { mobilidade: 4, relaxamento: 2 },
    // Sentada e sem peso nos braços: não carrega nada.
    extras: { cargaCervical: 0, cargaLombar: 0, cargaJoelho: 0, cargaOmbros: 1 },
  }),
  pratica({
    id: 'DEV-003',
    titulo: 'Meditação de atenção à respiração',
    modalidade: 'meditacao',
    duracaoMin: 15,
    nivelTecnico: 1,
    demandaFisica: 1,
    area: 'meditacao',
    objetivos: { meditacao: 5, estresse: 4 },
    caracteristicas: { respiracaoCalma: 4, relaxamento: 4 },
    extras: { cargaCervical: 0, cargaLombar: 1, cargaJoelho: 2 },
  }),
  pratica({
    id: 'DEV-004',
    titulo: 'Desbloqueio de quadril em 20 minutos',
    modalidade: 'mobilidade',
    duracaoMin: 20,
    nivelTecnico: 1,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: { mobilidade: 5, flexibilidade: 4 },
    caracteristicas: { mobilidade: 5, intensidade: 2 },
    extras: { cargaCervical: 0, cargaLombar: 1, cargaJoelho: 2, cargaQuadril: 3 },
  }),
  pratica({
    id: 'DEV-005',
    titulo: 'Yoga Nidra de vinte minutos',
    modalidade: 'nidra',
    duracaoMin: 20,
    nivelTecnico: 1,
    demandaFisica: 1,
    area: 'nidra',
    objetivos: { sono: 5, estresse: 5 },
    caracteristicas: { yogaNidra: 5, relaxamento: 5 },
    extras: { cargaCervical: 0, cargaLombar: 0, cargaJoelho: 0 },
  }),

  // --- 30 minutos: nível 1 e 2 ---------------------------------------------
  pratica({
    id: 'DEV-010',
    titulo: 'Hatha suave de trinta minutos',
    modalidade: 'hatha',
    duracaoMin: 30,
    nivelTecnico: 1,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: { mobilidade: 4, estresse: 4, flexibilidade: 3 },
    caracteristicas: { mobilidade: 4, intensidade: 2, relaxamento: 3 },
    extras: { cargaCervical: 1, cargaLombar: 1, cargaJoelho: 1, cargaOmbros: 1 },
  }),
  pratica({
    id: 'DEV-011',
    titulo: 'Restaurativo com apoios — trinta minutos',
    modalidade: 'restaurativo',
    duracaoMin: 30,
    nivelTecnico: 1,
    demandaFisica: 1,
    area: 'asanas',
    objetivos: { estresse: 5, sono: 4 },
    caracteristicas: { relaxamento: 5, respiracaoCalma: 3 },
    extras: { cargaCervical: 0, cargaLombar: 0, cargaJoelho: 1 },
  }),
  pratica({
    id: 'DEV-012',
    titulo: 'Yin para a cadeia posterior',
    modalidade: 'yin',
    duracaoMin: 30,
    nivelTecnico: 2,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: { flexibilidade: 5, estresse: 4 },
    caracteristicas: { mobilidade: 4, relaxamento: 4 },
    // Flexão longa sentada: pede da lombar, e sem carga nos joelhos.
    extras: { cargaCervical: 0, cargaLombar: 2, cargaJoelho: 1, cargaQuadril: 2 },
  }),
  pratica({
    id: 'DEV-013',
    titulo: 'Força e estabilidade em trinta minutos',
    modalidade: 'hatha',
    duracaoMin: 30,
    nivelTecnico: 2,
    demandaFisica: 3,
    area: 'asanas',
    objetivos: { forca: 5, disposicao: 4 },
    caracteristicas: { intensidade: 4, ativacao: 4 },
    // Prancha e apoios: punhos e ombros entram na conta.
    extras: {
      cargaCervical: 1,
      cargaLombar: 2,
      cargaJoelho: 2,
      cargaOmbros: 3,
      cargaPunhos: 3,
      demandaCardiovascular: 2,
    },
  }),

  // --- 45 minutos: nível 1, 2 e 3 ------------------------------------------
  pratica({
    id: 'DEV-020',
    titulo: 'Hatha de quarenta e cinco minutos para iniciantes',
    modalidade: 'hatha',
    duracaoMin: 45,
    nivelTecnico: 1,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: { mobilidade: 4, flexibilidade: 4, estresse: 3 },
    caracteristicas: { mobilidade: 4, intensidade: 2, relaxamento: 3 },
    extras: { cargaCervical: 1, cargaLombar: 1, cargaJoelho: 2, cargaOmbros: 1 },
  }),
  pratica({
    id: 'DEV-021',
    titulo: 'Yin longo de quadris e lombar',
    modalidade: 'yin',
    duracaoMin: 45,
    nivelTecnico: 2,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: { flexibilidade: 5, mobilidade: 4, estresse: 4 },
    caracteristicas: { mobilidade: 5, relaxamento: 4 },
    extras: { cargaCervical: 0, cargaLombar: 3, cargaJoelho: 1, cargaQuadril: 3 },
  }),
  pratica({
    id: 'DEV-022',
    titulo: 'Restaurativo longo para noites difíceis',
    modalidade: 'restaurativo',
    duracaoMin: 45,
    nivelTecnico: 1,
    demandaFisica: 1,
    area: 'asanas',
    objetivos: { sono: 5, estresse: 5 },
    caracteristicas: { relaxamento: 5, respiracaoCalma: 4 },
    extras: { cargaCervical: 0, cargaLombar: 0, cargaJoelho: 1 },
  }),
  pratica({
    id: 'DEV-023',
    titulo: 'Vinyasa fluido de quarenta e cinco minutos',
    modalidade: 'vinyasa',
    duracaoMin: 45,
    nivelTecnico: 3,
    demandaFisica: 4,
    area: 'asanas',
    objetivos: { forca: 4, disposicao: 5, flexibilidade: 3 },
    caracteristicas: { intensidade: 4, ativacao: 5 },
    extras: {
      cargaCervical: 2,
      cargaLombar: 2,
      cargaJoelho: 2,
      cargaOmbros: 3,
      cargaPunhos: 3,
      demandaCardiovascular: 3,
      mudancaRapidaPosicao: 3,
      temVersaoAdaptada: true,
    },
  }),
  pratica({
    id: 'DEV-024',
    titulo: 'Mobilidade completa em quarenta e cinco minutos',
    modalidade: 'mobilidade',
    duracaoMin: 45,
    nivelTecnico: 2,
    demandaFisica: 3,
    area: 'asanas',
    objetivos: { mobilidade: 5, flexibilidade: 4, forca: 3 },
    caracteristicas: { mobilidade: 5, intensidade: 3, ativacao: 3 },
    extras: { cargaCervical: 1, cargaLombar: 2, cargaJoelho: 2, cargaQuadril: 2 },
  }),

  // --- 60 minutos: nível 1, 2 e 3 ------------------------------------------
  // O catálogo de teste tem duas práticas de 60 minutos, ambas de nível 4 e 5:
  // quem está no `básico` não alcança nenhuma, e por isso nunca recebia uma
  // prática do tamanho de uma hora reservada. Estas três resolvem isso no banco
  // de desenvolvimento.
  pratica({
    id: 'DEV-030',
    titulo: 'Hatha de uma hora, passo a passo',
    modalidade: 'hatha',
    duracaoMin: 60,
    nivelTecnico: 1,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: { mobilidade: 4, flexibilidade: 4, estresse: 4 },
    caracteristicas: { mobilidade: 4, intensidade: 2, relaxamento: 3 },
    extras: { cargaCervical: 1, cargaLombar: 1, cargaJoelho: 2, cargaOmbros: 1 },
  }),
  pratica({
    id: 'DEV-031',
    titulo: 'Yin de uma hora',
    modalidade: 'yin',
    duracaoMin: 60,
    nivelTecnico: 2,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: { flexibilidade: 5, estresse: 5, mobilidade: 4 },
    caracteristicas: { mobilidade: 5, relaxamento: 5 },
    extras: { cargaCervical: 0, cargaLombar: 2, cargaJoelho: 1, cargaQuadril: 3 },
  }),
  pratica({
    id: 'DEV-032',
    titulo: 'Vinyasa de uma hora com pausas',
    modalidade: 'vinyasa',
    duracaoMin: 60,
    nivelTecnico: 3,
    demandaFisica: 4,
    area: 'asanas',
    objetivos: { forca: 5, disposicao: 5, mobilidade: 3 },
    caracteristicas: { intensidade: 5, ativacao: 5 },
    extras: {
      cargaCervical: 2,
      cargaLombar: 3,
      cargaJoelho: 2,
      cargaOmbros: 3,
      cargaPunhos: 3,
      demandaCardiovascular: 3,
      mudancaRapidaPosicao: 2,
      sensivelAposRefeicao: true,
      temVersaoAdaptada: true,
    },
  }),
  pratica({
    id: 'DEV-033',
    titulo: 'Pranayama longo com retenções suaves',
    modalidade: 'pranayama',
    duracaoMin: 30,
    nivelTecnico: 2,
    demandaFisica: 1,
    area: 'pranayama',
    objetivos: { respiracao: 5, estresse: 4, meditacao: 3 },
    caracteristicas: { respiracaoCalma: 5, relaxamento: 4 },
    extras: { cargaCervical: 0, cargaLombar: 1, cargaJoelho: 2, retencaoRespiratoria: true },
  }),
  pratica({
    id: 'DEV-034',
    titulo: 'Meditação longa de corpo e respiração',
    modalidade: 'meditacao',
    duracaoMin: 45,
    nivelTecnico: 2,
    demandaFisica: 1,
    area: 'meditacao',
    objetivos: { meditacao: 5, estresse: 5 },
    caracteristicas: { respiracaoCalma: 5, relaxamento: 5 },
    extras: { cargaCervical: 0, cargaLombar: 1, cargaJoelho: 2 },
  }),

  // --- Carga cervical alta, para testar SEG-001 e SEG-002 no aparelho -------
  pratica({
    id: 'DEV-040',
    titulo: 'Ombros e cervical com carga',
    modalidade: 'hatha',
    duracaoMin: 30,
    nivelTecnico: 2,
    demandaFisica: 3,
    area: 'asanas',
    objetivos: { forca: 4, mobilidade: 3 },
    caracteristicas: { intensidade: 3, ativacao: 3, mobilidade: 3 },
    // Carga 3 na cervical: com dor cervical declarada, SEG-001 tira do ranking.
    extras: { cargaCervical: 3, cargaOmbros: 3, cargaLombar: 1, cargaJoelho: 1 },
  }),
  pratica({
    id: 'DEV-041',
    titulo: 'Preparação para invertidas',
    modalidade: 'hatha',
    duracaoMin: 45,
    nivelTecnico: 3,
    demandaFisica: 4,
    area: 'asanas',
    objetivos: { forca: 5, disposicao: 3 },
    caracteristicas: { intensidade: 4, ativacao: 4 },
    // Carga 2 com versão adaptada: aqui o SEG-002 adapta em vez de bloquear.
    extras: {
      cargaCervical: 2,
      cargaOmbros: 3,
      cargaPunhos: 2,
      cargaLombar: 1,
      cargaJoelho: 1,
      riscoQueda: 2,
      temVersaoAdaptada: true,
      sensivelAposRefeicao: true,
    },
  }),
  pratica({
    id: 'DEV-042',
    titulo: 'Agachamentos e guerreiros',
    modalidade: 'hatha',
    duracaoMin: 30,
    nivelTecnico: 2,
    demandaFisica: 3,
    area: 'asanas',
    objetivos: { forca: 5, mobilidade: 3 },
    caracteristicas: { intensidade: 4, ativacao: 4 },
    // Carga 3 no joelho: com dor no joelho, SEG-009 tira do ranking.
    extras: { cargaJoelho: 3, cargaQuadril: 2, cargaLombar: 2, cargaCervical: 0 },
  }),

  // --- Uma trilha de três aulas, para testar a ordem (PER-008) --------------
  pratica({
    id: 'DEV-050',
    titulo: 'Hatha do começo ao fim — aula 1',
    modalidade: 'hatha',
    duracaoMin: 30,
    nivelTecnico: 1,
    demandaFisica: 2,
    area: 'asanas',
    objetivos: { mobilidade: 4, flexibilidade: 3, estresse: 3 },
    caracteristicas: { mobilidade: 4, intensidade: 2 },
    extras: {
      trilhaId: 'TRILHA-HATHA-01',
      ordemTrilha: 1,
      cargaCervical: 1,
      cargaLombar: 1,
      cargaJoelho: 1,
    },
  }),
  pratica({
    id: 'DEV-051',
    titulo: 'Hatha do começo ao fim — aula 2',
    modalidade: 'hatha',
    duracaoMin: 40,
    nivelTecnico: 2,
    demandaFisica: 3,
    area: 'asanas',
    objetivos: { mobilidade: 4, forca: 4, flexibilidade: 3 },
    caracteristicas: { mobilidade: 4, intensidade: 3, ativacao: 3 },
    extras: {
      trilhaId: 'TRILHA-HATHA-01',
      ordemTrilha: 2,
      cargaCervical: 1,
      cargaLombar: 2,
      cargaJoelho: 2,
      cargaOmbros: 2,
    },
  }),
  pratica({
    id: 'DEV-052',
    titulo: 'Hatha do começo ao fim — aula 3',
    modalidade: 'hatha',
    duracaoMin: 50,
    nivelTecnico: 2,
    demandaFisica: 3,
    area: 'asanas',
    objetivos: { forca: 5, mobilidade: 4, disposicao: 4 },
    caracteristicas: { intensidade: 4, ativacao: 4, mobilidade: 4 },
    extras: {
      trilhaId: 'TRILHA-HATHA-01',
      ordemTrilha: 3,
      cargaCervical: 2,
      cargaLombar: 2,
      cargaJoelho: 2,
      cargaOmbros: 2,
      cargaPunhos: 2,
    },
  }),
];
