import { IsOptional, IsString, Length, Matches } from 'class-validator';

/**
 * Uma anotação de "Minhas anotações" (P-06).
 *
 * O mesmo DTO escreve e reescreve: com `id`, a pessoa está editando o que já
 * tinha escrito; sem `id`, é nota nova. Duas rotas para a mesma coisa só
 * fariam a tela decidir qual chamar.
 */
export class AnotacaoDto {
  @IsOptional()
  @IsString()
  id?: string;

  /** Dia do aparelho (AAAA-MM-DD), como no resto do app. */
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Dia deve estar no formato AAAA-MM-DD' })
  dia!: string;

  /** A qual prática, aula ou receita a nota se refere. Ausente = nota solta. */
  @IsOptional()
  @IsString()
  conteudoId?: string;

  /**
   * O texto.
   *
   * Vazio não é anotação — é a nota apagada pela metade, e para apagar existe
   * o `DELETE`. O teto de 4000 é o de um texto longo de verdade, e existe para
   * a coluna não virar depósito.
   */
  @IsString()
  @Length(1, 4000)
  texto!: string;
}

/** O filtro da lista: só as notas presas a uma prática. */
export class FiltroDeAnotacoesDto {
  @IsOptional()
  @IsString()
  conteudoId?: string;
}
