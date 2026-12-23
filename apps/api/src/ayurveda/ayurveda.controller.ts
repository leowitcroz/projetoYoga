import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { AyurvedaService } from './ayurveda.service.js';
import { DiaDto } from '../aprender/dto/dia.dto.js';

/**
 * A aba Ayurveda, pelo lado do aluno (AYV-03).
 *
 * Exige login: a escolha do dia depende do dosha de quem está pedindo, e esse
 * é dado de saúde da pessoa.
 */
@Controller('ayurveda')
@UseGuards(JwtGuard)
export class AyurvedaController {
  constructor(private readonly ayurveda: AyurvedaService) {}

  @Get('hoje')
  hoje(@UsuarioId() usuarioId: string, @Query() dados: DiaDto) {
    return this.ayurveda.hoje(usuarioId, dados.dia);
  }

  @Get('orientacoes/:id')
  orientacao(@Param('id') id: string) {
    return this.ayurveda.orientacao(id);
  }
}
