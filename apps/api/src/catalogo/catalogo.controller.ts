import { Body, Controller, Get, HttpCode, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { ProgressoDeVideoDto } from '../video/dto/progresso.dto.js';
import { CatalogoService } from './catalogo.service.js';
import { FiltrosDoCatalogoDto } from './dto/filtros.dto.js';

@Controller('catalogo')
@UseGuards(JwtGuard)
export class CatalogoController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get()
  listar(@Query() filtros: FiltrosDoCatalogoDto) {
    return this.catalogo.listar(filtros);
  }

  /** Alimenta os filtros da tela, para não inventarmos modalidades vazias. */
  @Get('modalidades')
  modalidades() {
    return this.catalogo.modalidades();
  }

  /** Áreas e objetivos que existem no catálogo, com a contagem (PRA-01). */
  @Get('biblioteca')
  biblioteca() {
    return this.catalogo.biblioteca();
  }

  /** Práticas que atendem o objetivo declarado no cadastro (PRA-01). */
  @Get('para-voce')
  paraVoce(@UsuarioId() usuarioId: string) {
    return this.catalogo.paraVoce(usuarioId);
  }

  @Get(':id')
  detalhar(@Param('id') id: string, @UsuarioId() usuarioId: string) {
    return this.catalogo.detalhar(id, usuarioId);
  }

  /** Onde a pessoa parou no vídeo da prática (PRA-03). */
  @Patch(':id/progresso')
  @HttpCode(200)
  salvarProgresso(
    @Param('id') id: string,
    @UsuarioId() usuarioId: string,
    @Body() dados: ProgressoDeVideoDto,
  ) {
    return this.catalogo.registrarProgresso(id, usuarioId, dados);
  }
}
