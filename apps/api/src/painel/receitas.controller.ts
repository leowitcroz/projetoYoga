import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { Papeis, PapeisGuard, PapelDoUsuario, type Papel } from '../auth/papeis.guard.js';
import { DevolverDto } from './dto/conteudo.dto.js';
import { ReceitaDto } from './dto/receita.dto.js';
import { ReceitasService } from './receitas.service.js';

/**
 * Receitas no painel (ADM-07).
 *
 * Mesmas sete formas do catálogo, porque é o mesmo fluxo de aprovação. Nenhuma
 * delas devolve dado de aluno (PRIV-02).
 */
@Controller('painel/receitas')
@UseGuards(JwtGuard, PapeisGuard)
@Papeis('PROFESSOR', 'MASTER', 'ADMIN')
export class ReceitasController {
  constructor(private readonly receitas: ReceitasService) {}

  @Get()
  listar(
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
    @Query('status') status?: string,
  ) {
    return this.receitas.listar(usuarioId, papel, status);
  }

  @Get('fila')
  @Papeis('MASTER', 'ADMIN')
  fila() {
    return this.receitas.fila();
  }

  @Get(':id')
  buscar(@Param('id') id: string, @UsuarioId() usuarioId: string, @PapelDoUsuario() papel: Papel) {
    return this.receitas.buscar(id, usuarioId, papel);
  }

  @Post()
  criar(@UsuarioId() usuarioId: string, @Body() dados: ReceitaDto) {
    return this.receitas.criar(usuarioId, dados);
  }

  @Put(':id')
  atualizar(
    @Param('id') id: string,
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
    @Body() dados: ReceitaDto,
  ) {
    return this.receitas.atualizar(id, usuarioId, papel, dados);
  }

  @Post(':id/revisao')
  enviarParaRevisao(
    @Param('id') id: string,
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
  ) {
    return this.receitas.enviarParaRevisao(id, usuarioId, papel);
  }

  @Post(':id/aprovacao')
  @Papeis('MASTER', 'ADMIN')
  aprovar(@Param('id') id: string, @UsuarioId() usuarioId: string) {
    return this.receitas.aprovar(id, usuarioId);
  }

  @Post(':id/devolucao')
  @Papeis('MASTER', 'ADMIN')
  devolver(@Param('id') id: string, @UsuarioId() usuarioId: string, @Body() dados: DevolverDto) {
    return this.receitas.devolver(id, usuarioId, dados.comentario);
  }
}
