import { IsBoolean, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

/**
 * Criar ou editar uma categoria/objetivo de receita (COZ-04).
 *
 * O slug não é pedido: ele é derivado do nome pela API. Deixar o painel
 * digitar os dois abriria espaço para "Café da manhã" com slug `bebidas`, e
 * o slug é o que o app usa no filtro.
 */
export class TermoDaCozinhaDto {
  @IsString()
  @Length(2, 40)
  nome!: string;

  /** Nome de um ícone do Ionicons, como `leaf-outline`. */
  @IsOptional()
  @IsString()
  @Length(0, 60)
  icone?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999)
  ordem?: number;

  /** `false` aposenta o termo sem apagar: as receitas continuam de pé. */
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}

/** Edição: todo campo é opcional, manda-se só o que mudou. */
export class EdicaoDeTermoDaCozinhaDto {
  @IsOptional()
  @IsString()
  @Length(2, 40)
  nome?: string;

  @IsOptional()
  @IsString()
  @Length(0, 60)
  icone?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999)
  ordem?: number;

  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
