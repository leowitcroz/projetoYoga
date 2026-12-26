import { IsBoolean, IsIn, IsInt, IsOptional, Max, Min, Matches } from 'class-validator';
import { Type } from 'class-transformer';

/** F2.18 — o que a pessoa fez com a prática (PRA-06). */
export class EventoDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Dia deve ser AAAA-MM-DD' })
  dia!: string;

  @IsIn(['INICIADA', 'CONCLUIDA', 'INTERROMPIDA', 'REPETIDA', 'TROCADA'])
  tipo!: string;

  /**
   * A hora local de quem praticou, 0 a 23, pela mesma razão que `dia`: o
   * aparelho sabe o fuso da pessoa e o servidor não. Opcional porque uma
   * versão antiga do app instalada continua mandando evento sem ela.
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(23)
  hora?: number;

  /**
   * Quanto tempo a pessoa praticou antes de parar. Só faz sentido em
   * `INTERROMPIDA`, e por isso é opcional — nos outros tipos o tempo é o da
   * prática inteira, que já está no catálogo.
   *
   * O teto de 24 horas não é sobre yoga: é para um número estragado vindo do
   * aparelho não virar linha no banco.
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(86_400)
  segundosAssistidos?: number;
}

/**
 * Feedback de depois da prática (PRA-05).
 *
 * As três respostas são opcionais de propósito: o requisito diz "opcional", e
 * exigir qualquer uma transformava "pular" em erro de validação.
 */
export class FeedbackDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Dia deve ser AAAA-MM-DD' })
  dia!: string;

  @IsOptional()
  @IsBoolean()
  gostou?: boolean;

  /** Como o corpo sentiu, nas palavras de quem praticou. */
  @IsOptional()
  @IsIn(['leve-demais', 'na-medida', 'pesada-demais'])
  intensidadePercebida?: string;

  /** Como a pessoa se sente em relação a antes da prática. */
  @IsOptional()
  @IsIn(['melhor', 'igual', 'pior'])
  comparacao?: string;
}
