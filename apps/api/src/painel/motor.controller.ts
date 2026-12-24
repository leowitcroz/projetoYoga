import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { Papeis, PapeisGuard } from '../auth/papeis.guard.js';
import { PesosDoMotorDto } from './dto/pesos.dto.js';
import { MotorService } from './motor.service.js';

/**
 * Pesos e parâmetros do motor (ADM-08).
 *
 * Só admin: mudar um peso muda a recomendação de todo mundo, diferente de
 * cadastrar uma aula.
 */
@Controller('painel/motor/config')
@UseGuards(JwtGuard, PapeisGuard)
@Papeis('ADMIN')
export class MotorController {
  constructor(private readonly motor: MotorService) {}

  @Get()
  vigente() {
    return this.motor.vigente();
  }

  @Get('versoes')
  versoes() {
    return this.motor.versoes();
  }

  @Post()
  salvar(@UsuarioId() usuarioId: string, @Body() mudancas: PesosDoMotorDto) {
    return this.motor.salvar(usuarioId, mudancas);
  }

  @Post(':versao/reverter')
  reverter(@UsuarioId() usuarioId: string, @Param('versao') versao: string) {
    return this.motor.reverter(usuarioId, versao);
  }
}
