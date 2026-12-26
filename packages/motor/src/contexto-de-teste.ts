import type {
  Checkin,
  CheckinSemanalAyurveda,
  ContextoUsuario,
  PerfilUsuario,
  SaudeUsuario,
} from '@life/shared';

/** Atalhos para montar contextos nos testes sem repetir o objeto inteiro. */

export const CHECKIN_NEUTRO: Checkin = {
  sono: 'razoavel',
  energia: 'media',
  corpo: 'normal',
  dor: 'nenhuma',
  estresse: 'tranquilo',
  digestao: 'normal',
  humor: 'equilibrado',
  tempo: 30,
};

export function contextoDeTeste(
  ajustes: {
    perfil?: Partial<PerfilUsuario>;
    saude?: Partial<SaudeUsuario>;
    checkin?: Partial<Checkin>;
    historico?: ContextoUsuario['historico'];
    diasSeguidosComDor?: number;
    ayurvedaSemanal?: CheckinSemanalAyurveda;
  } = {},
): ContextoUsuario {
  return {
    perfil: {
      objetivosSecundarios: [],
      experiencia: {},
      modalidadesPreferidas: [],
      ...ajustes.perfil,
    },
    saude: {
      consentida: true,
      condicoes: [],
      alergias: [],
      ...ajustes.saude,
    },
    checkin: { ...CHECKIN_NEUTRO, ...ajustes.checkin },
    historico: ajustes.historico ?? [],
    diasSeguidosComDor: ajustes.diasSeguidosComDor,
    ayurvedaSemanal: ajustes.ayurvedaSemanal,
  };
}

/**
 * Ana, 47, básica — o caso T01 da aba 13 da Matriz.
 *
 * Estresse alto, sono e energia baixos, 20 minutos à noite. É o cenário de
 * aceite do motor e o do storytelling, e por isso vale a pena ter um lugar só
 * onde ele é montado: o teste de aceite (F1.19) e a simulação de três
 * semanas (F6.6) precisam da **mesma** Ana para que uma fale da outra.
 */
export const ANA_T01: ContextoUsuario = contextoDeTeste({
  perfil: {
    objetivoPrincipal: 'estresse',
    objetivosSecundarios: ['sono'],
    experiencia: { asanas: 'basico', pranayama: 'basico', nidra: 'basico' },
    modalidadesPreferidas: ['hatha'],
  },
  checkin: {
    sono: 'ruim',
    energia: 'baixa',
    corpo: 'cansado',
    estresse: 'alto',
    dor: 'nenhuma',
    digestao: 'normal',
    humor: 'oscilando',
    tempo: 20,
  },
});
