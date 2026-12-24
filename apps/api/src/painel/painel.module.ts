import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PapeisGuard } from '../auth/papeis.guard.js';
import { PainelController } from './painel.controller.js';
import { AlunosController } from './alunos.controller.js';
import { TrilhasController } from './trilhas.controller.js';
import { TaxonomiaDaCozinhaController } from './taxonomia-da-cozinha.controller.js';
import { ReceitasController } from './receitas.controller.js';
import { OrientacoesController } from './orientacoes.controller.js';
import { PainelService } from './painel.service.js';
import { AlunosService } from './alunos.service.js';
import { TrilhasService } from './trilhas.service.js';
import { TaxonomiaDaCozinhaService } from './taxonomia-da-cozinha.service.js';
import { ReceitasService } from './receitas.service.js';
import { OrientacoesService } from './orientacoes.service.js';

@Module({
  imports: [AuthModule],
  controllers: [
    PainelController,
    TrilhasController,
    AlunosController,
    TaxonomiaDaCozinhaController,
    ReceitasController,
    OrientacoesController,
  ],
  providers: [
    PainelService,
    TrilhasService,
    AlunosService,
    TaxonomiaDaCozinhaService,
    ReceitasService,
    OrientacoesService,
    PapeisGuard,
  ],
})
export class PainelModule {}
