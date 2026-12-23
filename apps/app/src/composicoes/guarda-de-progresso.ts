/**
 * Quando mandar o progresso do vídeo para o servidor (EDU-07).
 *
 * Isto não toca no DOM nem no `<video>` de propósito. A política de
 * salvamento é a parte que tem casos de borda — e todos eles são sobre tempo
 * e ordem de eventos, que dá para exercitar com um relógio de mentira muito
 * melhor do que com um player de verdade.
 */

export interface AvisoDeProgresso {
  segundos: number;
  duracao: number;
}

export interface OpcoesDaGuarda {
  /** Quem leva o progresso ao servidor. Pode falhar à vontade. */
  salvar: (aviso: AvisoDeProgresso) => Promise<unknown>;
  /** De quanto em quanto tempo salvar enquanto o vídeo roda. */
  intervaloMs?: number;
  /** Relógio injetável, para o teste não precisar esperar de verdade. */
  agora?: () => number;
}

/** Doze segundos: perde-se pouco num fechamento abrupto, sem conversar demais. */
const INTERVALO_PADRAO_MS = 12_000;

/**
 * Diferença mínima para valer um envio.
 *
 * Sem isto, um vídeo pausado que ainda dispara eventos de tempo mandaria o
 * mesmo número para o servidor repetidamente.
 */
const MINIMO_DE_AVANCO_SEG = 1;

export function criarGuardaDeProgresso(opcoes: OpcoesDaGuarda) {
  const intervaloMs = opcoes.intervaloMs ?? INTERVALO_PADRAO_MS;
  const agora = opcoes.agora ?? (() => Date.now());

  /**
   * Começa valendo o instante de agora, e não zero.
   *
   * Com zero, a conta `agora() - ultimoEnvioEm` daria um número enorme na
   * primeira chamada — porque `Date.now()` é enorme — e o primeiro aviso de
   * tempo salvaria na hora, uma ida ao servidor a cada abertura de aula. O
   * primeiro salvamento periódico acontece um intervalo depois de o player
   * nascer, igual aos seguintes.
   */
  let ultimoEnvioEm = agora();
  let ultimoSegundoEnviado = -1;
  /**
   * Antes do primeiro quadro tocado, nada é enviado.
   *
   * Um `<video>` dispara eventos de tempo em zero enquanto carrega e enquanto
   * procura a posição salva. Sem esta trava, abrir uma aula já começada
   * gravaria zero por cima do progresso e a retomada seria destruída pelo
   * próprio ato de abrir a tela — o pior defeito possível nesta função.
   */
  let comecou = false;

  async function enviar(aviso: AvisoDeProgresso) {
    ultimoEnvioEm = agora();
    ultimoSegundoEnviado = Math.floor(aviso.segundos);
    try {
      await opcoes.salvar(aviso);
    } catch {
      // Progresso é conforto, não conteúdo: uma falha de rede aqui não pode
      // interromper quem está assistindo. O próximo envio corrige o número.
    }
  }

  function avancouOBastante(segundos: number) {
    return Math.abs(Math.floor(segundos) - ultimoSegundoEnviado) >= MINIMO_DE_AVANCO_SEG;
  }

  return {
    /** O vídeo tocou pela primeira vez: a partir daqui o tempo é real. */
    comecouATocar() {
      comecou = true;
    },

    /** Chamado a cada atualização de tempo do player. */
    async aoProgredir(aviso: AvisoDeProgresso) {
      if (!comecou) return false;
      if (agora() - ultimoEnvioEm < intervaloMs) return false;
      if (!avancouOBastante(aviso.segundos)) return false;

      await enviar(aviso);
      return true;
    },

    /**
     * Pausou, acabou, ou a pessoa saiu da tela.
     *
     * Ignora o intervalo: estes são justamente os momentos em que vale pagar
     * uma ida ao servidor, porque pode não haver outra.
     */
    async aoParar(aviso: AvisoDeProgresso) {
      if (!comecou) return false;
      if (!avancouOBastante(aviso.segundos)) return false;

      await enviar(aviso);
      return true;
    },

    /** Só para o teste enxergar o estado sem mexer nele. */
    get jaComecou() {
      return comecou;
    },
  };
}
