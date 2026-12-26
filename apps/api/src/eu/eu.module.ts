import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ConfigDoMotorService } from '../comum/config-do-motor.service.js';
import { EuController } from './eu.controller.js';
import { EuService } from './eu.service.js';
import { AnotacoesService } from './anotacoes.service.js';
import { JornadaService } from './jornada.js';

@Module({
  imports: [AuthModule],
  controllers: [EuController],
  providers: [EuService, AnotacoesService, JornadaService, ConfigDoMotorService],
})
export class EuModule {}
