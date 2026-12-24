import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { DiaDto } from '../aprender/dto/dia.dto.js';
import { EuService } from './eu.service.js';
import { RevisaoDeObjetivoDto } from './dto/revisao-de-objetivo.dto.js';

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

  /**
   * EU-03 — a pessoa respondeu à pergunta do objetivo.
   *
   * Manter e ajustar registram a mesma coisa: que a pergunta foi respondida
   * hoje. A diferença é para onde a tela vai depois — o objetivo em si muda
   * em "Editar perfil", e não aqui.
   */
  @Post('objetivo/revisao')
  registrarRevisao(@UsuarioId() usuarioId: string, @Body() dados: RevisaoDeObjetivoDto) {
    return this.eu.registrarRevisao(usuarioId, dados.manter);
  }
}
