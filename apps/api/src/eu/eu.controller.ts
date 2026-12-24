import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { DiaDto } from '../aprender/dto/dia.dto.js';
import { EuService } from './eu.service.js';

/**
 * A área "Eu" pelo lado do aluno (EU-01).
 *
 * Exige login, e tudo o que devolve é da própria pessoa.
 */
@Controller('eu')
@UseGuards(JwtGuard)
export class EuController {
  constructor(private readonly eu: EuService) {}

  /** O dia vem do aparelho (CHK-02): a ofensiva é contada do dia de quem pratica. */
  @Get('progresso')
  progresso(@UsuarioId() usuarioId: string, @Query() dados: DiaDto) {
    return this.eu.progresso(usuarioId, dados.dia);
  }
}
