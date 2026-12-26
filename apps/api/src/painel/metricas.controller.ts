import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { Papeis, PapeisGuard, PapelDoUsuario, type Papel } from '../auth/papeis.guard.js';
import { MetricasService } from './metricas.service.js';

/**
 * ADM-09 — as oito métricas da seção 1, agregadas.
 *
 * O professor entra, e enxerga só o que vem dos próprios conteúdos. O recorte
 * é feito no serviço, a partir do papel: deixá-lo a cargo de quem chama seria
 * confiar a privacidade de alunos a um parâmetro de query.
 */
@Controller('painel')
@UseGuards(JwtGuard, PapeisGuard)
@Papeis('PROFESSOR', 'MASTER', 'ADMIN')
export class MetricasController {
  constructor(private readonly metricas: MetricasService) {}

  @Get('metricas')
  resumo(@UsuarioId() usuarioId: string, @PapelDoUsuario() papel: Papel) {
    return this.metricas.resumo(usuarioId, papel);
  }
}
