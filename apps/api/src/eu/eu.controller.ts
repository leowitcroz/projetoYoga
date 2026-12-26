import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { DiaDto } from '../aprender/dto/dia.dto.js';
import { EuService } from './eu.service.js';
import { RevisaoDeObjetivoDto } from './dto/revisao-de-objetivo.dto.js';
import { AnotacoesService } from './anotacoes.service.js';
import { JornadaService } from './jornada.js';
import { AnotacaoDto, FiltroDeAnotacoesDto } from './dto/anotacao.dto.js';

/**
 * A área "Eu" pelo lado do aluno (EU-01).
 *
 * Exige login, e tudo o que devolve é da própria pessoa.
 */
@Controller('eu')
@UseGuards(JwtGuard)
export class EuController {
  constructor(
    private readonly eu: EuService,
    private readonly anotacoes: AnotacoesService,
    private readonly jornada: JornadaService,
  ) {}

  /** O dia vem do aparelho (CHK-02): a ofensiva é contada do dia de quem pratica. */
  @Get('progresso')
  progresso(@UsuarioId() usuarioId: string, @Query() dados: DiaDto) {
    return this.eu.progresso(usuarioId, dados.dia);
  }

  /** EU-02 — o que o uso recente mostra. O dia vem do aparelho (CHK-02). */
  @Get('jornada')
  minhaJornada(@UsuarioId() usuarioId: string, @Query() dados: DiaDto) {
    return this.jornada.observar(usuarioId, dados.dia);
  }

  /**
   * EU-03 — a pessoa respondeu à pergunta do objetivo.
   *
   * Manter e ajustar registram a mesma coisa: que a pergunta foi respondida
   * hoje. A diferença é para onde a tela vai depois — o objetivo em si muda
   * em "Editar perfil", e não aqui.
   */
  @Post('objetivo/revisao')
  registrarRevisao(@UsuarioId() usuarioId: string, @Body() dados: RevisaoDeObjetivoDto) {
    return this.eu.registrarRevisao(usuarioId, dados.manter);
  }

  /**
   * "Minhas anotações" (P-06).
   *
   * Um `PUT` só escreve e reescreve: com `id` no corpo a pessoa está editando
   * o que escreveu, sem `id` é nota nova. A tela não precisa escolher rota.
   */
  @Get('anotacoes')
  listarAnotacoes(@UsuarioId() usuarioId: string, @Query() filtro: FiltroDeAnotacoesDto) {
    return this.anotacoes.listar(usuarioId, filtro.conteudoId);
  }

  @Put('anotacoes')
  salvarAnotacao(@UsuarioId() usuarioId: string, @Body() dados: AnotacaoDto) {
    return this.anotacoes.salvar(usuarioId, dados);
  }

  @Delete('anotacoes/:id')
  apagarAnotacao(@UsuarioId() usuarioId: string, @Param('id') id: string) {
    return this.anotacoes.apagar(usuarioId, id);
  }
}
