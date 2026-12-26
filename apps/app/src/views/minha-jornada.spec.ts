import type { ObservacaoDaJornada } from '@life/shared';
import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import MinhaJornadaPage from './MinhaJornadaPage.vue';

/**
 * "Minha jornada" (EU-02).
 *
 * O motor observa e esta tela escreve. Por isso é aqui que a seção 9 vale
 * como teste: **nunca afirmar causa** ("você relatou menos estresse", e não
 * "esta prática reduziu seu estresse"), nunca cobrar, e nenhuma porcentagem.
 */

const observacoes = vi.hoisted(() => ({ atual: [] as ObservacaoDaJornada[] }));

vi.mock('@/servicos/eu', () => ({
  buscarJornada: vi.fn(() => Promise.resolve({ observacoes: observacoes.atual })),
}));

vi.mock('vue-router', () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));

const TODAS: ObservacaoDaJornada[] = [
  { id: 'OBS-duracao', valor: '20-30', ocorrencias: 9 },
  { id: 'OBS-horario', valor: 'noite', ocorrencias: 7 },
  { id: 'OBS-modalidade', valor: 'yin', ocorrencias: 6 },
  { id: 'OBS-constancia', valor: '9', ocorrencias: 11 },
  { id: 'OBS-retomada', valor: '10', ocorrencias: 11 },
];

async function abrir() {
  const tela = mount(MinhaJornadaPage, {
    global: {
      stubs: {
        IonPage: { template: '<div><slot /></div>' },
        IonContent: { template: '<div><slot /></div>' },
        IonIcon: { template: '<i />' },
      },
    },
  });
  await flushPromises();
  return tela;
}

describe('EU-02 — Minha jornada', () => {
  beforeEach(() => {
    observacoes.atual = [...TODAS];
  });

  it('EU-02: escreve uma frase para cada observação', async () => {
    const tela = await abrir();

    expect(tela.findAll('[data-observacao]')).toHaveLength(TODAS.length);
  });

  it('EU-02: as frases nunca afirmam causa', async () => {
    const tela = await abrir();

    expect(tela.text()).not.toMatch(
      /reduziu|melhorou|curou|aliviou|tratou|preveniu|porque|gra[çc]as a|por causa/i,
    );
  });

  it('EU-02: nenhuma frase traz porcentagem', async () => {
    const tela = await abrir();

    expect(tela.text()).not.toMatch(/%|por cento/i);
  });

  it('EU-02: nenhuma frase cobra o que faltou', async () => {
    const tela = await abrir();

    expect(tela.text()).not.toMatch(/faltou|voc[êe] deixou|deveria|precisa praticar|perdeu/i);
  });

  it('EU-02: a retomada dá as boas-vindas e não cobra a pausa', async () => {
    observacoes.atual = [{ id: 'OBS-retomada', valor: '10', ocorrencias: 6 }];

    const tela = await abrir();
    const frase = tela.find('[data-observacao="OBS-retomada"]').text();

    expect(frase).not.toMatch(/\b10\b/);
    expect(frase.length).toBeGreaterThan(0);
  });

  it('EU-02: sem observações, a tela convida em vez de ficar vazia', async () => {
    observacoes.atual = [];

    const tela = await abrir();

    expect(tela.findAll('[data-observacao]')).toHaveLength(0);
    expect(tela.find('[data-vazio]').exists()).toBe(true);
    expect(tela.text()).not.toMatch(/0 observa|nenhum dado|sem dados/i);
  });

  it('EU-02: uma observação desconhecida não vira frase pela metade', async () => {
    // O motor pode ganhar uma observação nova antes de o app saber escrevê-la.
    // Melhor não mostrar do que mostrar uma frase com um buraco no meio.
    observacoes.atual = [
      { id: 'OBS-inventada' as ObservacaoDaJornada['id'], valor: 'x', ocorrencias: 9 },
    ];

    const tela = await abrir();

    expect(tela.findAll('[data-observacao]')).toHaveLength(0);
  });

  it('EU-02: a modalidade aparece com o nome que a pessoa lê, não com o código', async () => {
    // O motor devolve o código do banco (`nidra`, `meditacao`). A tela escreve
    // para gente: "Yoga Nidra", "Meditação" — o mesmo mapa que o resto do app
    // já usa. A seção 9 não aceita o app falando em sigla.
    observacoes.atual = [{ id: 'OBS-modalidade', valor: 'nidra', ocorrencias: 9 }];

    const tela = await abrir();

    expect(tela.text()).toContain('Yoga Nidra');
    expect(tela.text()).not.toMatch(/\bnidra\b/);
  });

  it('EU-02: modalidade que a tela não sabe nomear não vira frase', async () => {
    observacoes.atual = [{ id: 'OBS-modalidade', valor: 'acrobatica', ocorrencias: 9 }];

    const tela = await abrir();

    expect(tela.find('[data-observacao="OBS-modalidade"]').exists()).toBe(false);
  });
});
