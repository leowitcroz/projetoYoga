import { Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { CozinhaService } from './cozinha.service.js';
import { FiltrosDeReceitasDto } from './dto/filtros-de-receitas.dto.js';

/**
 * A Cozinha, pelo lado do aluno (COZ-01, COZ-02).
 *
 * Tudo exige login, inclusive a lista: o filtro de alérgeno depende de saber
 * quem está pedindo, e uma rota aberta devolveria receitas que a pessoa não
 * pode comer.
 */
@Controller('cozinha')
@UseGuards(JwtGuard)
export class CozinhaController {
  constructor(private readonly cozinha: CozinhaService) {}

  /** Alimentam os chips do app. Antes eram lista fixa no código. */
  @Get('categorias')
  categorias() {
    return this.cozinha.categorias();
  }

  @Get('objetivos')
  objetivos() {
    return this.cozinha.objetivos();
  }

  @Get('receitas')
  listarReceitas(@UsuarioId() usuarioId: string, @Query() filtros: FiltrosDeReceitasDto) {
    return this.cozinha.listarReceitas(usuarioId, filtros);
  }

  /** Minhas Receitas (COZ-03). Antes de `:id`, senão vira um id. */
  @Get('receitas-salvas')
  receitasSalvas(@UsuarioId() usuarioId: string) {
    return this.cozinha.receitasSalvas(usuarioId);
  }

  @Get('receitas/:id')
  detalharReceita(@Param('id') id: string, @UsuarioId() usuarioId: string) {
    return this.cozinha.detalharReceita(id, usuarioId);
  }

  /** COZ-03: alterna guardar e desguardar. */
  @Post('receitas/:id/salvar')
  @HttpCode(200)
  alternarSalva(@Param('id') id: string, @UsuarioId() usuarioId: string) {
    return this.cozinha.alternarSalva(id, usuarioId);
  }

  @Get('ensinos')
  listarEnsinos() {
    return this.cozinha.listarEnsinos();
  }

  @Get('ensinos/:id')
  detalharEnsino(@Param('id') id: string) {
    return this.cozinha.detalharEnsino(id);
  }
}
