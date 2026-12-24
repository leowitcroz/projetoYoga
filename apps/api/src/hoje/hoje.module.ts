import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CheckinService } from '../checkin/checkin.service.js';
import { HojeController } from './hoje.controller.js';
import { HojeService } from './hoje.service.js';
import { EventosService } from './eventos.service.js';
import { ConfigDoMotorService } from '../comum/config-do-motor.service.js';
import { SemanalService } from '../ayurveda/semanal.service.js';

@Module({
  imports: [AuthModule],
  controllers: [HojeController],
  providers: [HojeService, CheckinService, EventosService, ConfigDoMotorService, SemanalService],
})
export class HojeModule {}
