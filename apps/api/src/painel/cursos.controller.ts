import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { Papeis, PapeisGuard, PapelDoUsuario, type Papel } from '../auth/papeis.guard.js';
import { DevolverDto } from './dto/conteudo.dto.js';
import { CursoDto, OrdemDasAulasDto } from './dto/curso.dto.js';
import { CursosService } from './cursos.service.js';

/**
 * Cursos no painel (F5.1b).
 *
 * As mesmas sete formas do catálogo e das receitas, mais a ordem das aulas.
 * Nenhuma delas devolve dado de aluno (ADM-10, PRIV-02).
 */
@Controller('painel/cursos')
@UseGuards(JwtGuard, PapeisGuard)
@Papeis('PROFESSOR', 'MASTER', 'ADMIN')
export class CursosController {
  constructor(private readonly cursos: CursosService) {}

  @Get()
  listar(
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
    @Query('status') status?: string,
  ) {
    return this.cursos.listar(usuarioId, papel, status);
  }

  @Get('fila')
  @Papeis('MASTER', 'ADMIN')
  fila() {
    return this.cursos.fila();
  }

  @Get(':id')
  buscar(@Param('id') id: string, @UsuarioId() usuarioId: string, @PapelDoUsuario() papel: Papel) {
    return this.cursos.buscar(id, usuarioId, papel);
  }

  @Post()
  criar(@UsuarioId() usuarioId: string, @Body() dados: CursoDto) {
    return this.cursos.criar(usuarioId, dados);
  }

  @Put(':id')
  atualizar(
    @Param('id') id: string,
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
    @Body() dados: CursoDto,
  ) {
    return this.cursos.atualizar(id, usuarioId, papel, dados);
  }

  /** Só a ordem das aulas: arrastar não é editar (EDU-02). */
  @Put(':id/aulas')
  definirOrdem(
    @Param('id') id: string,
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
    @Body() dados: OrdemDasAulasDto,
  ) {
    return this.cursos.definirOrdem(id, usuarioId, papel, dados.ids);
  }

  @Post(':id/revisao')
  enviarParaRevisao(
    @Param('id') id: string,
    @UsuarioId() usuarioId: string,
    @PapelDoUsuario() papel: Papel,
  ) {
    return this.cursos.enviarParaRevisao(id, usuarioId, papel);
  }

  @Post(':id/aprovacao')
  @Papeis('MASTER', 'ADMIN')
  aprovar(@Param('id') id: string, @UsuarioId() usuarioId: string) {
    return this.cursos.aprovar(id, usuarioId);
  }

  @Post(':id/devolucao')
  @Papeis('MASTER', 'ADMIN')
  devolver(@Param('id') id: string, @UsuarioId() usuarioId: string, @Body() dados: DevolverDto) {
    return this.cursos.devolver(id, usuarioId, dados.comentario);
  }
}
