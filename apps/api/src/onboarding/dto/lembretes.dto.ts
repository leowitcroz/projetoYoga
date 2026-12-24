import { ArrayMaxSize, IsArray, IsBoolean, IsInt, Matches, Max, Min } from 'class-validator';

/**
 * Lembretes de prática (NOT-01, EU-06).
 *
 * Quem dispara é o aparelho; o servidor só guarda a escolha, para ela
 * sobreviver à troca de celular. Por isso a validação é de formato: hora
 * impossível ou dia fora da semana não chegam a virar alarme nenhum, e um
 * campo torto gravado hoje volta errado no aparelho novo.
 */
export class LembretesDto {
  @IsBoolean()
  ativo!: boolean;

  /** "HH:MM" de 24 horas, como vem do `input[type=time]`. */
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'hora deve estar no formato HH:MM' })
  hora!: string;

  /** Dias da semana, 1 = segunda a 7 = domingo. Lista vazia = nenhum dia. */
  @IsArray()
  @ArrayMaxSize(7)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  dias!: number[];
}
