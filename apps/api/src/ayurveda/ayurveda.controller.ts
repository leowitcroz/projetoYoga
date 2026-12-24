import { Body, Controller, Get, Param, Put, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { AyurvedaService } from './ayurveda.service.js';
import { DiaDto } from '../aprender/dto/dia.dto.js';
import { SemanalService } from './semanal.service.js';
import { CheckinSemanalDto } from './dto/checkin-semanal.dto.js';

/**
 * A aba Ayurveda, pelo lado do aluno (AYV-03).
 *
 * Exige login: a escolha do dia depende do dosha de quem está pedindo, e esse
 * é dado de saúde da pessoa.
 */
@Controller('ayurveda')
@UseGuards(JwtGuard)
export class AyurvedaController {
  constructor(
    private readonly ayurveda: AyurvedaService,
    private readonly semanal: SemanalService,
  ) {}

  @Get('hoje')
  hoje(@UsuarioId() usuarioId: string, @Query() dados: DiaDto) {
    return this.ayurveda.hoje(usuarioId, dados.dia);
  }

  /**
   * AYV-02 — o check-in semanal.
   *
   * `PUT` porque responder duas vezes na mesma semana corrige a resposta, não
   * cria uma segunda: a chave é (pessoa, semana), e a operação é idempotente.
   */
  @Put('checkin-semanal')
  salvarSemanal(@UsuarioId() usuarioId: string, @Body() dados: CheckinSemanalDto) {
    return this.semanal.salvar(usuarioId, dados);
  }

  /** O que a tela precisa saber antes de perguntar: já respondeu esta semana? */
  @Get('checkin-semanal')
  buscarSemanal(@UsuarioId() usuarioId: string, @Query() dados: DiaDto) {
    return this.semanal.buscar(usuarioId, dados.dia);
  }

  /** AYV-01 — "Meu Ayurveda": a constituição declarada e a tendência de hoje. */
  @Get('meu')
  meu(@UsuarioId() usuarioId: string, @Query() dados: DiaDto) {
    return this.ayurveda.meu(usuarioId, dados.dia);
  }

  @Get('orientacoes/:id')
  orientacao(@Param('id') id: string) {
    return this.ayurveda.orientacao(id);
  }
}
