import { Controller, Delete, Get, HttpCode, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { PrivacidadeService } from './privacidade.service.js';

/**
 * Os direitos do titular, dentro do app (EU-05).
 *
 * Excluir a conta mora em `auth.controller` desde a Fase 2 (AUTH-07) e
 * continua lá: a tela chama as três, e mover a rota agora quebraria o app
 * que já está no ar sem ganhar nada.
 */
@Controller('privacidade')
@UseGuards(JwtGuard)
export class PrivacidadeController {
  constructor(private readonly privacidade: PrivacidadeService) {}

  /**
   * "Baixar meus dados" — JSON, como o EU-05 pede.
   *
   * Vai como anexo para o navegador salvar em arquivo em vez de desenhar na
   * tela: ninguém lê o próprio histórico numa aba.
   */
  @Get('meus-dados')
  async meusDados(@UsuarioId() usuarioId: string, @Res({ passthrough: true }) resposta: Response) {
    resposta.setHeader('Content-Disposition', 'attachment; filename="meus-dados-life.json"');
    return this.privacidade.exportar(usuarioId);
  }

  /** "Apagar meus dados de saúde" — revoga o consentimento e some com o dado. */
  @Delete('saude')
  @HttpCode(204)
  async apagarSaude(@UsuarioId() usuarioId: string): Promise<void> {
    await this.privacidade.apagarDadosDeSaude(usuarioId);
  }
}
