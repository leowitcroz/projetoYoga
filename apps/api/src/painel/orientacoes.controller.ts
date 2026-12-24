import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { Papeis, PapeisGuard, PapelDoUsuario, type Papel } from '../auth/papeis.guard.js';
import { DevolverDto } from './dto/conteudo.dto.js';
import { OrientacaoDto } from './dto/orientacao.dto.js';
import { OrientacoesService } from './orientacoes.service.js';

/** Orientações ayurvédicas no painel (ADM-07). */
@Controller('painel/orientacoes')
@UseGuards(JwtGuard, PapeisGuard)
@Papeis('PROFESSOR', 'MASTER', 'ADMIN')
export class OrientacoesController {
  constructor(private readonly orientacoes: OrientacoesService) {}

  @Get()
  listar(
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
    @Query('status') status?: string,
  ) {
    return this.orientacoes.listar(usuarioId, papel, status);
  }

  @Get('fila')
  @Papeis('MASTER', 'ADMIN')
  fila() {
    return this.orientacoes.fila();
  }

  @Get(':id')
  buscar(@Param('id') id: string, @UsuarioId() usuarioId: string, @PapelDoUsuario() papel: Papel) {
    return this.orientacoes.buscar(id, usuarioId, papel);
  }

  @Post()
  criar(@UsuarioId() usuarioId: string, @Body() dados: OrientacaoDto) {
    return this.orientacoes.criar(usuarioId, dados);
  }

  @Put(':id')
  atualizar(
    @Param('id') id: string,
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
    @Body() dados: OrientacaoDto,
  ) {
    return this.orientacoes.atualizar(id, usuarioId, papel, dados);
  }

  @Post(':id/revisao')
  enviarParaRevisao(
    @Param('id') id: string,
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
  ) {
    return this.orientacoes.enviarParaRevisao(id, usuarioId, papel);
  }

  @Post(':id/aprovacao')
  @Papeis('MASTER', 'ADMIN')
  aprovar(@Param('id') id: string, @UsuarioId() usuarioId: string) {
    return this.orientacoes.aprovar(id, usuarioId);
  }

  @Post(':id/devolucao')
  @Papeis('MASTER', 'ADMIN')
  devolver(@Param('id') id: string, @UsuarioId() usuarioId: string, @Body() dados: DevolverDto) {
    return this.orientacoes.devolver(id, usuarioId, dados.comentario);
  }
}
