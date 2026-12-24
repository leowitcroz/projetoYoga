import type { Checkin, RegiaoDaDor } from '@life/shared';
import {
  bandageOutline,
  flowerOutline,
  happyOutline,
  heartOutline,
  nutritionOutline,
  sunnyOutline,
  walkOutline,
} from 'ionicons/icons';

/**
 * As seis perguntas do check-in diário (CHK-01), com três respostas cada.
 *
 * A ordem aqui é a ordem em que a pessoa responde no carrossel da aba Hoje.
 * O `valor` é o que o motor vai ler; o `rotulo` é o que aparece na tela.
 *
 * `ChaveCheckin` e os valores saem de `@life/shared` (F4.2), que é o que a
 * API valida e o motor lê. Escritos à mão aqui, um `'leve'` no lugar de
 * `'disposto'` só aparecia como 400 em tempo de execução; agora é erro de
 * compilação.
 */
export type ChaveCheckin = Exclude<keyof Checkin, 'tempo' | 'regiaoDaDor' | 'refeicaoRecente'>;

/** As respostas aceitas para cada pergunta, direto do contrato do motor. */
export type ValorDaPergunta<C extends ChaveCheckin> = Checkin[C];

export interface OpcaoCheckin<C extends ChaveCheckin = ChaveCheckin> {
  valor: ValorDaPergunta<C>;
  rotulo: string;
}

export interface PerguntaCheckin<C extends ChaveCheckin = ChaveCheckin> {
  id: C;
  /** Nome curto, usado no resumo em grade. */
  nome: string;
  /** Pergunta inteira, usada no carrossel. */
  pergunta: string;
  icone: string;
  opcoes: [OpcaoCheckin<C>, OpcaoCheckin<C>, OpcaoCheckin<C>];
}

/** Uma pergunta de qualquer chave, para a lista poder guardar todas juntas. */
export type QualquerPergunta = { [C in ChaveCheckin]: PerguntaCheckin<C> }[ChaveCheckin];

export const perguntas: QualquerPergunta[] = [
  {
    id: 'sono',
    nome: 'Sono',
    pergunta: 'Como foi o seu sono?',
    icone: happyOutline,
    opcoes: [
      { valor: 'ruim', rotulo: 'Ruim' },
      { valor: 'razoavel', rotulo: 'Razoável' },
      { valor: 'bom', rotulo: 'Bom' },
    ],
  },
  {
    id: 'energia',
    nome: 'Energia',
    pergunta: 'Como está a sua energia?',
    icone: sunnyOutline,
    opcoes: [
      { valor: 'baixa', rotulo: 'Baixa' },
      { valor: 'media', rotulo: 'Média' },
      { valor: 'alta', rotulo: 'Alta' },
    ],
  },
  {
    id: 'corpo',
    nome: 'Corpo',
    pergunta: 'Como o seu corpo está hoje?',
    icone: walkOutline,
    opcoes: [
      { valor: 'cansado', rotulo: 'Cansado' },
      { valor: 'normal', rotulo: 'Normal' },
      { valor: 'disposto', rotulo: 'Disposto' },
    ],
  },
  {
    id: 'dor',
    nome: 'Dor',
    pergunta: 'Está sentindo dor hoje?',
    icone: bandageOutline,
    opcoes: [
      { valor: 'nenhuma', rotulo: 'Nenhuma' },
      { valor: 'leve', rotulo: 'Leve' },
      { valor: 'forte', rotulo: 'Forte' },
    ],
  },
  {
    id: 'estresse',
    nome: 'Estresse',
    pergunta: 'Como está o seu nível de estresse?',
    icone: flowerOutline,
    opcoes: [
      { valor: 'tranquilo', rotulo: 'Tranquilo' },
      { valor: 'um-pouco-alto', rotulo: 'Um pouco alto' },
      { valor: 'alto', rotulo: 'Alto' },
    ],
  },
  {
    id: 'digestao',
    nome: 'Digestão',
    pergunta: 'Como está a sua digestão?',
    icone: nutritionOutline,
    opcoes: [
      { valor: 'pesada', rotulo: 'Pesada' },
      { valor: 'normal', rotulo: 'Normal' },
      { valor: 'leve', rotulo: 'Leve' },
    ],
  },
  {
    id: 'humor',
    nome: 'Humor',
    pergunta: 'Como está o seu humor?',
    icone: heartOutline,
    opcoes: [
      { valor: 'abatido', rotulo: 'Abatido' },
      { valor: 'oscilando', rotulo: 'Oscilando' },
      { valor: 'equilibrado', rotulo: 'Equilibrado' },
    ],
  },
];

/**
 * Onde dói (CHK-03). Só é perguntado quando há dor, porque o motor precisa da
 * região para reaplicar as regras de segurança do Bloco 1 (`SEG-R05`).
 *
 * A lista ainda depende de confirmação do cliente (pendência P-02).
 */
export const regioesDaDor: { valor: RegiaoDaDor; rotulo: string }[] = [
  { valor: 'lombar', rotulo: 'Lombar' },
  { valor: 'cervical', rotulo: 'Pescoço' },
  { valor: 'ombros', rotulo: 'Ombros' },
  { valor: 'joelhos', rotulo: 'Joelhos' },
  { valor: 'quadril', rotulo: 'Quadril' },
  { valor: 'punhos', rotulo: 'Punhos' },
  { valor: 'cabeca', rotulo: 'Cabeça' },
  { valor: 'outra', rotulo: 'Outra' },
];

export function rotuloDaRegiao(valor: string | undefined): string | undefined {
  // `valor` entra como string porque vem do check-in guardado no aparelho,
  // que pode ter sido escrito por uma versão anterior do app.
  return regioesDaDor.find((regiao) => regiao.valor === valor)?.rotulo;
}

/** Quanto tempo a pessoa tem hoje, em minutos (CHK-01). */
export const temposDisponiveis = [10, 20, 30, 45, 60] as const;

export function rotuloDoTempo(minutos: number): string {
  return minutos === 60 ? '60+' : String(minutos);
}

export function rotuloDaResposta(id: ChaveCheckin, valor: string | undefined): string | undefined {
  const pergunta = perguntas.find((item) => item.id === id);
  return pergunta?.opcoes.find((opcao) => opcao.valor === valor)?.rotulo;
}
