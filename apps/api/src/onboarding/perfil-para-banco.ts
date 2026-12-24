import type { Prisma } from '../generated/prisma/client.js';
import type { RespostasOnboardingDto } from '../auth/dto/registro.dto.js';

/**
 * As respostas do onboarding como o banco as quer.
 *
 * Quase tudo é coluna e passa direto; `lembretes` é JSON, e o Prisma não
 * aceita a instância do DTO como valor JSON. Converter em um lugar só evita
 * que o cadastro e o "Editar perfil" façam isso de dois jeitos diferentes.
 */
export function perfilParaBanco(
  respostas: RespostasOnboardingDto,
): Omit<RespostasOnboardingDto, 'lembretes'> & { lembretes?: Prisma.InputJsonValue } {
  const { lembretes, ...resto } = respostas;
  if (!lembretes) return resto;

  return { ...resto, lembretes: { ...lembretes } };
}
