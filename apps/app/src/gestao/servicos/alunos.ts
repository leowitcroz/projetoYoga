import { chamar } from '@/servicos/api';

/**
 * A lista de alunos do painel (ADM-10).
 *
 * Nasceu aqui na F6.5.3: no painel antigo o `chamar` ficava solto dentro da
 * tela, e por isso não havia como testar que esta lista não traz dado de
 * saúde sem montar a tela inteira.
 *
 * **Nada de saúde entra neste tipo.** Nem `constituicao`, nem `estadoAtual`,
 * nem condição alguma — são dados sensíveis, isolados por tabela e fora de
 * todo endpoint do painel (PRIV-02, ADM-10). O que a equipe vê é quem é a
 * pessoa e quanto ela praticou.
 */
export interface AlunoNaLista {
  id: string;
  nome: string;
  email: string;
  criadoEm: string;
  emailConfirmado: boolean;
  praticas: number;
}

export function listarAlunos(): Promise<AlunoNaLista[]> {
  return chamar<AlunoNaLista[]>('/painel/alunos');
}
