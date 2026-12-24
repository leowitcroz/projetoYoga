import { chamar } from './api.js';
import { diaDeHoje } from './aprender.js';

/** A aba Ayurveda pelo lado do aluno (AYV-03). */

export interface OrientacaoResumida {
  id: string;
  /** `vata`, `pitta`, `kapha` ou `geral`. */
  dosha: string;
  titulo: string;
  resumo: string;
  imagemUrl: string | null;
}

export interface Orientacao extends OrientacaoResumida {
  /** A leitura ayurvédica, sempre identificada como tal (seção 9 do plano). */
  tradicao: string;
  /** O que vem da fisiologia. Nulo quando não há leitura biomédica honesta. */
  fisiologia: string | null;
  acoes: string[];
}

export interface DicaDoDia {
  id: string;
  texto: string;
  icone: string | null;
}

export interface AyurvedaHoje {
  /** A constituição do perfil, ou nulo para quem pulou o passo 4 do cadastro. */
  dosha: string | null;
  orientacao: OrientacaoResumida | null;
  dica: DicaDoDia | null;
}

export function buscarAyurvedaHoje(dia = diaDeHoje()): Promise<AyurvedaHoje> {
  return chamar<AyurvedaHoje>(`/ayurveda/hoje?dia=${dia}`);
}

export function buscarOrientacao(id: string): Promise<Orientacao> {
  return chamar<Orientacao>(`/ayurveda/orientacoes/${encodeURIComponent(id)}`);
}

/** "Meu Ayurveda" (AYV-01): a constituição declarada e a tendência de hoje. */
export interface MeuAyurveda {
  prakriti: string | null;
  tendencia: { dosha: string; sinais: string[] } | null;
  respondidoNaSemana: boolean;
}

export function buscarMeuAyurveda(dia = diaDeHoje()): Promise<MeuAyurveda> {
  return chamar<MeuAyurveda>(`/ayurveda/meu?dia=${dia}`);
}

/** O check-in semanal (AYV-02). Sono e energia vêm do diário, e não daqui. */
export interface RespostasSemanais {
  apetite: string;
  intestino: string;
  sinais: string[];
}

export function enviarCheckinSemanal(
  respostas: RespostasSemanais,
  dia = diaDeHoje(),
): Promise<unknown> {
  return chamar('/ayurveda/checkin-semanal', {
    metodo: 'PUT',
    corpo: { dia, ...respostas },
  });
}

/**
 * Como o dosha aparece escrito na tela.
 *
 * Com as marcas longas do sânscrito: é assim que o nome é grafado, e o app já
 * usa essa grafia no passo do cadastro.
 */
export const NOME_DO_DOSHA: Record<string, string> = {
  vata: 'Vāta',
  pitta: 'Pitta',
  kapha: 'Kapha',
  geral: 'Geral',
};
