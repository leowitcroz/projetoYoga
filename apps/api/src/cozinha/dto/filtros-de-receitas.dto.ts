import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Length, Matches } from 'class-validator';

/** Formato de um slug: o que a equipe cadastra vira sempre isto (COZ-04). */
const SLUG = /^[a-z0-9-]+$/;

export class FiltrosDeReceitasDto {
  /**
   * Categoria e objetivo deixaram de ser lista fixa aqui: hoje são tabela, e a
   * equipe cria novos pelo painel. O DTO confere só o formato; quem confere se
   * o termo existe é o serviço, contra o banco — senão criar "Pré-treino"
   * exigiria um deploy para o filtro passar a valer.
   */
  @IsOptional()
  @Matches(SLUG, { message: 'categoria inválida' })
  @Length(1, 40)
  categoria?: string;

  @IsOptional()
  @Matches(SLUG, { message: 'objetivo inválido' })
  @Length(1, 40)
  objetivo?: string;

  @IsOptional()
  @IsString()
  @Length(1, 60)
  busca?: string;

  /** `?destaque=1` traz só as de "Para você hoje". */
  @IsOptional()
  @Transform(({ value }) => value === '1' || value === 'true' || value === true)
  @IsBoolean()
  destaque?: boolean;

  /**
   * `?comAlergenos=1` mostra também o que a pessoa não pode comer.
   *
   * O padrão é esconder (COZ-01). Isto é a pessoa dizendo que quer ver mesmo
   * assim — as receitas voltam com o aviso, nunca caladas.
   */
  @IsOptional()
  @Transform(({ value }) => value === '1' || value === 'true' || value === true)
  @IsBoolean()
  comAlergenos?: boolean;
}
