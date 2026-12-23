import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard.js';
import { Papeis, PapeisGuard } from '../auth/papeis.guard.js';
import {
  EdicaoDeTermoDaCozinhaDto,
  TermoDaCozinhaDto,
} from './dto/taxonomia-da-cozinha.dto.js';
import { TaxonomiaDaCozinhaService } from './taxonomia-da-cozinha.service.js';

/**
 * Categorias e objetivos das receitas (COZ-04).
 *
 * Só master e admin: mudar um termo daqui muda o filtro de todo mundo no app,
 * diferente de cadastrar uma aula.
 */
@Controller('painel/cozinha')
@UseGuards(JwtGuard, PapeisGuard)
@Papeis('MASTER', 'ADMIN')
export class TaxonomiaDaCozinhaController {
  constructor(private readonly taxonomia: TaxonomiaDaCozinhaService) {}

  @Get('categorias')
  listarCategorias() {
    return this.taxonomia.listarCategorias();
  }

  @Post('categorias')
  criarCategoria(@Body() dados: TermoDaCozinhaDto) {
    return this.taxonomia.criarCategoria(dados);
  }

  @Patch('categorias/:id')
  editarCategoria(@Param('id') id: string, @Body() dados: EdicaoDeTermoDaCozinhaDto) {
    return this.taxonomia.editarCategoria(id, dados);
  }

  @Delete('categorias/:id')
  apagarCategoria(@Param('id') id: string) {
    return this.taxonomia.apagarCategoria(id);
  }

  @Get('objetivos')
  listarObjetivos() {
    return this.taxonomia.listarObjetivos();
  }

  @Post('objetivos')
  criarObjetivo(@Body() dados: TermoDaCozinhaDto) {
    return this.taxonomia.criarObjetivo(dados);
  }

  @Patch('objetivos/:id')
  editarObjetivo(@Param('id') id: string, @Body() dados: EdicaoDeTermoDaCozinhaDto) {
    return this.taxonomia.editarObjetivo(id, dados);
  }

  @Delete('objetivos/:id')
  apagarObjetivo(@Param('id') id: string) {
    return this.taxonomia.apagarObjetivo(id);
  }
}
