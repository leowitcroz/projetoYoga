import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AyurvedaController } from './ayurveda.controller.js';
import { AyurvedaService } from './ayurveda.service.js';
import { SemanalService } from './semanal.service.js';
import { CheckinService } from '../checkin/checkin.service.js';
import { ConfigDoMotorService } from '../comum/config-do-motor.service.js';

@Module({
  imports: [AuthModule],
  controllers: [AyurvedaController],
  providers: [AyurvedaService, SemanalService, CheckinService, ConfigDoMotorService],
})
export class AyurvedaModule {}
