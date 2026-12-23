import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarGuardaDeProgresso, type AvisoDeProgresso } from './guarda-de-progresso';

/** Relógio de mentira: o teste anda no tempo sem esperar por ele. */
function relogio(inicio = 0) {
  let valor = inicio;
  return {
    agora: () => valor,
    andar(ms: number) {
      valor += ms;
    },
  };
}

describe('guarda de progresso (EDU-07)', () => {
  let enviados: AvisoDeProgresso[];
  let salvar: (aviso: AvisoDeProgresso) => Promise<void>;

  beforeEach(() => {
    enviados = [];
    salvar = (aviso) => {
      enviados.push(aviso);
      return Promise.resolve();
    };
  });

  /**
   * O defeito que esta trava existe para impedir: um `<video>` avisa tempo
   * zero enquanto carrega, e sem ela abrir uma aula já começada gravaria zero
   * por cima do progresso salvo.
   */
  it('não salva nada antes de o vídeo tocar', async () => {
    const guarda = criarGuardaDeProgresso({ salvar, agora: relogio().agora });

    await guarda.aoProgredir({ segundos: 0, duracao: 600 });
    await guarda.aoParar({ segundos: 0, duracao: 600 });

    expect(enviados).toEqual([]);
  });

  it('salva de tempos em tempos enquanto toca, não a cada aviso', async () => {
    const tempo = relogio();
    const guarda = criarGuardaDeProgresso({ salvar, agora: tempo.agora, intervaloMs: 12_000 });
    guarda.comecouATocar();

    // Logo no começo não há envio: o intervalo conta a partir do nascimento
    // do player, senão toda abertura de aula pagaria uma ida ao servidor.
    await guarda.aoProgredir({ segundos: 1, duracao: 600 });
    expect(enviados).toEqual([]);

    tempo.andar(13_000);
    await guarda.aoProgredir({ segundos: 13, duracao: 600 });
    expect(enviados).toHaveLength(1);

    tempo.andar(3_000);
    await guarda.aoProgredir({ segundos: 16, duracao: 600 });
    expect(enviados).toHaveLength(1);

    tempo.andar(10_000);
    await guarda.aoProgredir({ segundos: 26, duracao: 600 });
    expect(enviados.map((e) => e.segundos)).toEqual([13, 26]);
  });

  it('ao pausar salva na hora, sem esperar o intervalo', async () => {
    const tempo = relogio();
    const guarda = criarGuardaDeProgresso({ salvar, agora: tempo.agora, intervaloMs: 12_000 });
    guarda.comecouATocar();

    // Nada foi salvo ainda: faltam onze segundos para o próximo periódico.
    await guarda.aoProgredir({ segundos: 5, duracao: 600 });
    tempo.andar(1_000);
    expect(enviados).toEqual([]);

    await guarda.aoParar({ segundos: 7, duracao: 600 });

    expect(enviados.map((e) => e.segundos)).toEqual([7]);
  });

  it('parar duas vezes no mesmo ponto não manda duas vezes', async () => {
    const guarda = criarGuardaDeProgresso({ salvar, agora: relogio().agora });
    guarda.comecouATocar();

    await guarda.aoParar({ segundos: 42, duracao: 600 });
    await guarda.aoParar({ segundos: 42, duracao: 600 });

    expect(enviados).toHaveLength(1);
  });

  it('salva de novo depois de voltar no vídeo', async () => {
    const guarda = criarGuardaDeProgresso({ salvar, agora: relogio().agora });
    guarda.comecouATocar();

    await guarda.aoParar({ segundos: 300, duracao: 600 });
    await guarda.aoParar({ segundos: 120, duracao: 600 });

    expect(enviados.map((e) => e.segundos)).toEqual([300, 120]);
  });

  /** Progresso é conforto; rede caída não pode parar quem está assistindo. */
  it('engole a falha de rede sem estourar', async () => {
    const quebrado = vi.fn().mockRejectedValue(new Error('sem rede'));
    const guarda = criarGuardaDeProgresso({ salvar: quebrado, agora: relogio().agora });
    guarda.comecouATocar();

    await expect(guarda.aoParar({ segundos: 10, duracao: 600 })).resolves.toBe(true);
    expect(quebrado).toHaveBeenCalledOnce();
  });

  it('depois de uma falha, o envio seguinte acontece do mesmo jeito', async () => {
    const tempo = relogio();
    const instavel = vi
      .fn()
      .mockRejectedValueOnce(new Error('sem rede'))
      .mockResolvedValue(undefined);
    const guarda = criarGuardaDeProgresso({
      salvar: instavel,
      agora: tempo.agora,
      intervaloMs: 12_000,
    });
    guarda.comecouATocar();

    tempo.andar(13_000);
    await guarda.aoProgredir({ segundos: 13, duracao: 600 });
    tempo.andar(13_000);
    await guarda.aoProgredir({ segundos: 30, duracao: 600 });

    expect(instavel).toHaveBeenCalledTimes(2);
  });
});
