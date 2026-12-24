import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard.js';
import { Papeis, PapeisGuard } from '../auth/papeis.guard.js';
import { FilaService } from './fila.service.js';

/**
 * A fila de revisão do master (F3.9), com os três tipos que passam pelo fluxo
 * de aprovação (ADM-06, ADM-07).
 */
@Controller('painel/fila')
@UseGuards(JwtGuard, PapeisGuard)
@Papeis('MASTER', 'ADMIN')
export class FilaController {
  constructor(private readonly fila: FilaService) {}

  @Get()
  listar() {
    return this.fila.listar();
  }
}
