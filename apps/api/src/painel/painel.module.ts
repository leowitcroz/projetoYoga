import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PapeisGuard } from '../auth/papeis.guard.js';
import { PainelController } from './painel.controller.js';
import { AlunosController } from './alunos.controller.js';
import { MetricasController } from './metricas.controller.js';
import { MetricasService } from './metricas.service.js';
import { TrilhasController } from './trilhas.controller.js';
import { TaxonomiaDaCozinhaController } from './taxonomia-da-cozinha.controller.js';
import { ReceitasController } from './receitas.controller.js';
import { CursosController } from './cursos.controller.js';
import { OrientacoesController } from './orientacoes.controller.js';
import { FilaController } from './fila.controller.js';
import { MotorController } from './motor.controller.js';
import { PainelService } from './painel.service.js';
import { AlunosService } from './alunos.service.js';
import { TrilhasService } from './trilhas.service.js';
import { TaxonomiaDaCozinhaService } from './taxonomia-da-cozinha.service.js';
import { ReceitasService } from './receitas.service.js';
import { CursosService } from './cursos.service.js';
import { OrientacoesService } from './orientacoes.service.js';
import { FilaService } from './fila.service.js';
import { MotorService } from './motor.service.js';

@Module({
  imports: [AuthModule],
  controllers: [
    PainelController,
    TrilhasController,
    AlunosController,
    MetricasController,
    TaxonomiaDaCozinhaController,
    ReceitasController,
    CursosController,
    OrientacoesController,
    FilaController,
    MotorController,
  ],
  providers: [
    PainelService,
    MetricasService,
    TrilhasService,
    AlunosService,
    TaxonomiaDaCozinhaService,
    ReceitasService,
    CursosService,
    OrientacoesService,
    FilaService,
    MotorService,
    PapeisGuard,
  ],
})
export class PainelModule {}
