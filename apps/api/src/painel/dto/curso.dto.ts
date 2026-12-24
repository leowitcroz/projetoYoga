import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { TEMAS, TIPOS_DE_AULA } from '../../aprender/dto/filtros-de-cursos.dto.js';
import { SemPromessaDeSaude } from './texto-sem-promessa.js';

/**
 * Uma aula dentro da ficha do curso (EDU-02).
 *
 * A aula não tem status próprio: vive e morre com o curso, como as práticas
 * dentro de uma trilha. Por isso ela chega aqui, na mesma ficha, e não por uma
 * rota de aulas com fluxo de aprovação próprio.
 *
 * O `id` só vem quando a aula já existe — é ele que diz ao serviço o que é
 * edição e o que é aula nova.
 */
export class AulaDoCursoDto {
  @IsOptional()
  @IsString()
  @Length(1, 40)
  id?: string;

  @IsString()
  @Length(3, 120)
  @SemPromessaDeSaude()
  titulo!: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  @SemPromessaDeSaude()
  descricao?: string;

  @IsIn(TIPOS_DE_AULA)
  tipo!: string;

  @IsInt()
  @Min(1)
  @Max(300)
  duracaoMin!: number;

  @IsOptional()
  @IsIn(['youtube', 'direto'])
  videoProvedor?: string;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  videoId?: string;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  capaUrl?: string;

  @IsOptional()
  @IsString()
  @Length(0, 20000)
  @SemPromessaDeSaude()
  texto?: string;
}

/** Criar ou editar um curso pelo painel (F5.1b). */
export class CursoDto {
  @IsString()
  @Length(3, 120)
  @SemPromessaDeSaude()
  titulo!: string;

  @IsOptional()
  @IsString()
  @Length(0, 1000)
  @SemPromessaDeSaude()
  descricao?: string;

  @IsIn(TEMAS)
  tema!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  nivel!: number;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  capaUrl?: string;

  @IsOptional()
  @IsString()
  @Length(0, 120)
  professor?: string;

  /**
   * A lista inteira de aulas, na ordem em que o curso as apresenta.
   *
   * Chega sempre completa: o serviço reconcilia — cria as novas, atualiza as
   * que têm id, apaga as que sumiram e renumera de 1 em diante. Mandar só as
   * mudanças exigiria que o painel soubesse o que mudou, e é justamente isso
   * que ele não sabe depois de a pessoa arrastar aulas pela tela.
   */
  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => AulaDoCursoDto)
  aulas!: AulaDoCursoDto[];
}

/** Reordenar as aulas sem reenviar o conteúdo delas. */
export class OrdemDasAulasDto {
  @IsArray()
  @ArrayMaxSize(60)
  @IsString({ each: true })
  ids!: string[];
}
