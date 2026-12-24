import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtGuard, UsuarioId } from '../auth/jwt.guard.js';
import { RespostasOnboardingDto, RespostasSaudeDto } from '../auth/dto/registro.dto.js';
import { OnboardingService } from './onboarding.service.js';
import { AlergiasDto } from './dto/alergias.dto.js';

@Controller('onboarding')
@UseGuards(JwtGuard)
export class OnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Get()
  buscar(@UsuarioId() usuarioId: string) {
    return this.onboarding.buscar(usuarioId);
  }

  @Put()
  salvar(@UsuarioId() usuarioId: string, @Body() respostas: RespostasOnboardingDto) {
    return this.onboarding.salvar(usuarioId, respostas);
  }

  /** EU-04: a tela de "Editar perfil" precisa saber o que já está marcado. */
  @Get('saude')
  buscarSaude(@UsuarioId() usuarioId: string) {
    return this.onboarding.buscarSaude(usuarioId);
  }

  @Put('saude')
  salvarSaude(@UsuarioId() usuarioId: string, @Body() respostas: RespostasSaudeDto) {
    return this.onboarding.salvarSaude(usuarioId, respostas);
  }

  /**
   * Alergias (ONB-06). Serve ao cadastro e ao "Editar perfil": a pessoa pode
   * preencher depois, ou mudar quando quiser.
   */
  @Put('alergias')
  salvarAlergias(@UsuarioId() usuarioId: string, @Body() dados: AlergiasDto) {
    return this.onboarding.salvarAlergias(usuarioId, dados.alergias);
  }
}
