import { LocalNotifications } from '@capacitor/local-notifications';

/**
 * Os lembretes de prática (NOT-01).
 *
 * Um lembrete por dia marcado, no horário que a pessoa escolheu, repetindo
 * toda semana. Nada disso passa pelo servidor: o agendamento é local, e por
 * isso continua tocando com o aparelho sem rede.
 */
export interface Lembretes {
  ativo: boolean;
  /** "HH:MM", como vem do `input[type=time]`. */
  hora: string;
  /** Dias da semana, 1 = segunda a 7 = domingo. */
  dias: number[];
}

/**
 * O primeiro id dos nossos lembretes.
 *
 * Os ids são fixos — um por dia da semana — para que desligar ou trocar o
 * horário cancele exatamente o que agendamos antes, sem precisar perguntar ao
 * sistema o que ficou pendente (e sem desligar notificação de mais ninguém).
 */
const ID_BASE = 7100;
const DIAS_DA_SEMANA = [1, 2, 3, 4, 5, 6, 7];

/** O horário sugerido para cada turno do cadastro (ONB-06). */
const HORA_DO_TURNO: Record<string, string> = {
  manha: '07:00',
  tarde: '15:00',
  noite: '20:00',
};

/**
 * Os dias sugeridos para cada meta semanal.
 *
 * Espaçados de propósito: três vezes por semana vira segunda, quarta e sexta,
 * e não três dias seguidos seguidos de quatro sem nada.
 */
const DIAS_DA_META: Record<number, number[]> = {
  1: [3],
  2: [2, 5],
  3: [1, 3, 5],
  4: [1, 2, 4, 6],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
  7: DIAS_DA_SEMANA,
};

/**
 * O que a tela de Configurações mostra antes de a pessoa mexer em nada.
 *
 * Vem do que ela já contou no cadastro: o turno preferido vira a hora, e a
 * meta semanal vira os dias. Desligado, porque permissão de notificação é
 * coisa que se pede, não que se presume.
 */
export function lembretesSugeridos(perfil: {
  horarioPreferido?: string | null;
  frequenciaDesejada?: number | null;
}): Lembretes {
  return {
    ativo: false,
    hora: HORA_DO_TURNO[perfil.horarioPreferido ?? ''] ?? '07:00',
    dias: DIAS_DA_META[perfil.frequenciaDesejada ?? 3] ?? [1, 3, 5],
  };
}

/**
 * Põe o aparelho em dia com a escolha da pessoa.
 *
 * Cancela sempre antes de agendar: sem isso, trocar as 7h pelas 20h deixaria
 * as duas tocando, e quem pediu uma mudança teria ganhado um lembrete a mais.
 */
export async function agendarLembretes(config: Lembretes): Promise<'agendado' | 'sem-permissao'> {
  await cancelarLembretes();

  if (!config.ativo || config.dias.length === 0) return 'agendado';

  const permissao = await LocalNotifications.requestPermissions();
  if (permissao.display !== 'granted') return 'sem-permissao';

  await agendar(config);
  return 'agendado';
}

/** Marca um lembrete por dia escolhido. Quem cuida da permissão é quem chama. */
async function agendar(config: Lembretes): Promise<void> {
  const [hora, minuto] = config.hora.split(':').map(Number);

  await LocalNotifications.schedule({
    notifications: config.dias.map((dia) => ({
      id: ID_BASE + dia,
      // Seção 9: convite, nunca cobrança. Nada de "você faltou".
      title: 'Seu momento de prática',
      body: 'Quando quiser, o LIFE está aqui.',
      schedule: {
        on: { weekday: diaDoSistema(dia), hour: hora ?? 7, minute: minuto ?? 0 },
        allowWhileIdle: true,
      },
    })),
  });
}

/**
 * Põe este aparelho em dia com o que a pessoa já escolheu, sem perguntar nada.
 *
 * O lembrete é guardado no perfil, mas quem o dispara é o sistema do aparelho:
 * quem instala o app num celular novo abre Configurações com o interruptor
 * ligado e **nada** marcado no sistema — um aviso prometido que nunca chega.
 *
 * Diferente do `agendarLembretes`, esta função nunca pede permissão: um pedido
 * que aparece sozinho, sem a pessoa ter tocado em nada, é recusado quase
 * sempre, e a recusa é mais difícil de desfazer do que a pergunta. Sem
 * permissão, quem conta a verdade é a tela.
 */
export async function sincronizarLembretes(
  config: Lembretes,
): Promise<'agendado' | 'sem-permissao' | 'desligado'> {
  if (!config.ativo || config.dias.length === 0) {
    await cancelarLembretes();
    return 'desligado';
  }

  const permissao = await LocalNotifications.checkPermissions();
  if (permissao.display !== 'granted') return 'sem-permissao';

  await agendar(config);
  return 'agendado';
}

/** Desliga os sete, e não só os que estavam marcados na última vez. */
export async function cancelarLembretes(): Promise<void> {
  await LocalNotifications.cancel({
    notifications: DIAS_DA_SEMANA.map((dia) => ({ id: ID_BASE + dia })),
  });
}

/** O app conta de segunda (1) a domingo (7); o plugin conta de domingo (1). */
function diaDoSistema(dia: number): number {
  return (dia % 7) + 1;
}
