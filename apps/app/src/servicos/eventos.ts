import { chamar } from './api.js';

/**
 * Eventos de uso e feedback pós-prática (PRA-05, PRA-06).
 *
 * O que a pessoa fez com a prática é o que alimenta o histórico do motor
 * (MOT-07): sem o evento de conclusão, a Home de amanhã não sabe que houve
 * prática hoje, e o feedback não tem a que se prender.
 */

export type TipoDeEvento = 'INICIADA' | 'CONCLUIDA' | 'INTERROMPIDA' | 'REPETIDA' | 'TROCADA';

export interface Feedback {
  /** Como o corpo sentiu. `undefined` = a pessoa pulou. */
  intensidadePercebida?: 'leve-demais' | 'na-medida' | 'pesada-demais';
  gostou?: boolean;
  comparacao?: 'melhor' | 'igual' | 'pior';
}

/**
 * Registra um evento de uso.
 *
 * `segundosAssistidos` só vale para `INTERROMPIDA`: nos outros tipos a prática
 * foi inteira, e a duração já está no catálogo.
 */
export async function registrarEvento(
  conteudoId: string,
  tipo: TipoDeEvento,
  dia: string,
  segundosAssistidos?: number,
): Promise<void> {
  await chamar(`/praticas/${encodeURIComponent(conteudoId)}/eventos`, {
    metodo: 'POST',
    corpo: {
      dia,
      // A hora local, pela mesma razão que `dia` vem daqui (CHK-02): só o
      // aparelho sabe o fuso de quem praticou.
      hora: new Date().getHours(),
      tipo,
      ...(tipo === 'INTERROMPIDA' && segundosAssistidos !== undefined
        ? { segundosAssistidos: Math.round(segundosAssistidos) }
        : {}),
    },
  });
}

/**
 * Manda o feedback de depois da prática.
 *
 * As três respostas são opcionais (PRA-05): mandar o corpo com só o dia é
 * dizer "pulei", e a API aceita — é uma resposta, não um formulário
 * incompleto. Campo em branco apaga a resposta anterior, se houve uma.
 */
export async function enviarFeedback(
  conteudoId: string,
  dia: string,
  dados: Feedback,
): Promise<void> {
  await chamar(`/praticas/${encodeURIComponent(conteudoId)}/feedback`, {
    metodo: 'POST',
    corpo: { dia, ...dados },
  });
}
