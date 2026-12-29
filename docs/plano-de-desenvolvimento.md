# LIFE 1.0 — Plano de Desenvolvimento (SDD)

**Versão do documento:** 3.7 · **Data:** 23/12/2026
**Fontes:** Documento Mestre Motor LIFE 1.0 · Matriz Técnica 1.1 · Storytelling (Ana e Júlia) · telas de referência · [decisoes.md](decisoes.md)

---

## 0. Regras deste documento

Este é o documento-base do desenvolvimento. Ele define **o que entra** no LIFE 1.0 e **o que não entra**.

1. **O que não está aqui está fora do escopo.** Ideia nova vai para a seção 12 (Pedidos de mudança) e só entra depois de aprovada e escrita neste documento.
2. **Primeiro a especificação, depois o código.** Para mudar um comportamento, primeiro atualize este documento (nova versão no Changelog) e só então programe.
3. **Todo requisito tem um ID** (ex.: `CHK-03`), e toda tarefa de fase também (ex.: `F2.5`). Commits e PRs citam o ID: `feat(CHK-03): reabrir segurança quando houver dor`.
4. **Cada requisito tem critérios de aceite.** Ele só está pronto quando todos os critérios passam (seção 10, Definição de pronto).
5. **As regras da Matriz Técnica mantêm seus IDs** (`SEG-001`, `EST-005`, `APR-007`…) no código, nos testes e nos dados.

---

## 1. Objetivo do LIFE 1.0

Validar o valor da personalização: mostrar que recomendar a prática certa para a pessoa, no dia certo, aumenta a adesão e a continuidade. Tudo isso **sem usar IA generativa** em decisões de segurança ou saúde.

**Como vamos medir** (Documento Mestre, seção 13):

| Métrica | Pergunta |
|---|---|
| Taxa de conclusão | As recomendações cabem na rotina? |
| Troca de recomendação | O motor está entendendo estado e preferência? |
| Conclusão por duração | Qual duração funciona para cada perfil? |
| Retorno semanal | O LIFE cria continuidade? |
| Avanço em trilhas | O aprendizado mantém progressão? |
| Feedback de intensidade | A demanda das práticas está adequada? |
| Uso por horário | A rotina real difere da declarada? |
| Consumo cruzado | Prática leva a Aprender, Ayurveda e Cozinha? |

---

## 2. Escopo

### 2.1 Dentro do LIFE 1.0

- Cadastro e login com e-mail e senha.
- Onboarding estruturado (6 blocos) com consentimento separado para dados de saúde.
- Check-in diário rápido ("como você está hoje?"), a porta de entrada de todo dia.
- **Motor LIFE** por regras e pesos configuráveis: segurança, filtros, ranking, modificadores, explicação.
- Motor de Jornada básico: objetivo estratégico, meta semanal, progressão por trilha, dia de recuperação, descoberta.
- Perguntas adaptativas simples (CTX-001 a CTX-005) e Home dinâmica.
- As 6 áreas permanentes do app: **Hoje, Praticar, Aprender, Ayurveda, Cozinha, Eu** (Documento Mestre, seção 2).
- Player de vídeo e áudio, com **áudio tocando com a tela bloqueada**.
- Feedback pós-prática e histórico de uso.
- Aprendizado gradual do sistema (APR-001 a APR-008).
- Painel de professores: catálogo, fichas, tags, trilhas, receitas e **aprovação pelo professor master**.
- Área de gestão, dentro do app: pesos e regras do motor (versionados), papéis e métricas agregadas.
- Lembretes locais de prática.
- Privacidade (LGPD): consentimentos, exportar dados, apagar dados de saúde, excluir conta.
- Plataformas: **web** (navegador), **Android** e **iOS**, a partir do mesmo código.
- Idioma: **somente português**.

### 2.2 Fora do LIFE 1.0

| Item | Motivo / origem |
|---|---|
| Mensalidade e pagamento | Decisão de 10/09: ainda não vamos cobrar |
| Login com Google ou Facebook | Decisão: fica para depois |
| Uso offline e download de aulas | Decisão: não precisa por enquanto |
| Certificados | Decisão: fora do MVP |
| Outros idiomas | Decisão: só português |
| Questionários adaptativos sofisticados | Documento Mestre, seção 12 |
| Integração com wearables e sensores | Documento Mestre, seção 12 |
| Modelos preditivos e de propensão | Documento Mestre, seção 12 |
| Classificação automática de conteúdo | Documento Mestre, seção 12 |
| Montagem dinâmica de sequências | Documento Mestre, seção 12 |
| Tutor conversacional / chat com IA | Documento Mestre, seção 12 |
| Personalização ayurvédica longitudinal avançada | Documento Mestre, seção 12 |
| Planejamento alimentar e integrações externas | Documento Mestre, seção 12 |
| Comunidade, desafios sociais | Documento Mestre, seção 12 |
| Notificações push enviadas pelo servidor | Só lembretes locais no 1.0 |

---

## 3. Papéis

| Papel | Onde | O que pode |
|---|---|---|
| **Aluno** | App | Usar o app. Único que vê os próprios dados de saúde |
| **Professor** | App, área de gestão | Criar e catalogar os próprios conteúdos, definir trilhas, enviar para revisão, ver métricas agregadas dos próprios conteúdos |
| **Professor master** | App, área de gestão | Tudo do professor + aprovar ou devolver conteúdos de qualquer professor. Hoje: Marcos Crozetta |
| **Admin** | App, área de gestão | Gerenciar usuários e papéis, pesos e regras do motor, métricas gerais |

**Regra de privacidade:** nenhum papel da equipe vê dados de saúde individuais de alunos.

---

## 4. Arquitetura

### 4.1 Estrutura do repositório (monorepo com npm workspaces)

```
projetoYoga/
├── apps/
│   ├── app/        Vue 3 + Ionic + Capacitor → web, Android, iOS (alunos e equipe)
│   └── api/        NestJS + Prisma + PostgreSQL
├── packages/
│   ├── motor/      Motor LIFE em TypeScript puro, sem dependências de framework
│   └── shared/     Tipos, enums e DTOs usados por todos
├── docs/           Especificações e decisões
└── CLAUDE.md       Regras para sessões do Claude
```

### 4.2 Tecnologias

| Camada | Escolha | Observação |
|---|---|---|
| Linguagem | TypeScript 6.0 em tudo | O typescript-eslint ainda não suporta o TypeScript 7 |
| App | Vue 3 (`<script setup>`), Ionic Vue, Capacitor, Pinia, Vue Router | Atende aluno e equipe: a gestão vive em `/gestao`, fora das abas, com os mesmos componentes e a paleta `--life-*` (Fase 6.5) |
| API | NestJS 12 (ESM), Prisma 7, PostgreSQL 16 | Prisma gera o cliente em `apps/api/src/generated/prisma`; API na porta 3100 |
| Autenticação | JWT (access curto + refresh), senha com argon2 | |
| Motor | `packages/motor`, função pura | Recebe dados + configuração e devolve o resultado |
| Testes | Vitest em todos os projetos | O Nest 12 já vem com Vitest |
| Áudio em segundo plano | Plugin Capacitor (a escolher na Fase 4) | |
| Lembretes | `@capacitor/local-notifications` | |
| Vídeo/áudio (hospedagem) | Serviço de streaming, a escolher na Fase 3 | Bunny, Mux ou Cloudflare Stream |
| Banco local | PostgreSQL 16 via Docker (`docker-compose.yml`), porta 5433 | Decidido na Fase 0 |
| CI | GitHub Actions: lint + testes a cada push | |

### 4.3 Princípios de arquitetura

- **O motor não conhece banco nem HTTP.** A API carrega dados e configuração, chama o motor e salva o resultado.
- **Mesma entrada, mesma saída.** O motor é determinístico: horário e sorteio de descoberta entram como parâmetros.
- **Configuração versionada.** Pesos e regras ficam no banco com número de versão. Cada recomendação guarda a versão usada.
- **Toda recomendação é auditável.** Salvamos candidatos, filtros aplicados, pontuação por critério, modificadores e a explicação.
- **Dados de saúde isolados.** Ficam em tabelas próprias, nunca aparecem em logs e não são expostos a nenhum endpoint do painel.

---

## 5. Modelo de dados (visão geral)

| Entidade | Conteúdo principal |
|---|---|
| `User` | nome completo, e-mail, telefone, hash da senha, papel, status (data de nascimento depende de P-01) |
| `Consent` | tipo (política, saúde, marketing), versão da política, aceito em, revogado em |
| `Profile` | objetivo principal, até 2 secundários, experiência por área, preferências de prática e estudo, formato, disponibilidade, frequência desejada, horário habitual, alergias e restrições alimentares |
| `HealthProfile` 🔒 | condições (cardiovascular, respiratória, ocular, vertigem, gestação e fase, neurológica, articular, outra), orientações profissionais prévias |
| `DailyCheckin` 🔒 | sono, energia, estresse (1–5), corpo, dor (0–10 + local), digestão, tempo disponível, horário |
| `AyurvedaAssessment` 🔒 | tipo (inicial ou semanal), respostas, Prakṛti estimada, sinais atuais |
| `ContextAnswer` 🔒 | respostas de perguntas adaptativas (ex.: refeição recente) |
| `Content` | ID (`PRAT-00142`), tipo, modalidade, título, professor, duração, nível técnico (1–5), demanda física (1–5), mídia, status de revisão |
| `ContentScores` | aderência a objetivos, adequação a estados do dia, tags ayurvédicas |
| `ContentSafety` | cargas regionais 0–3 (cervical, ombro, punho, coluna/lombar, quadril, joelho), invertida, semi-invertida, retenção respiratória, respiração rápida, bandha, risco de queda, demanda cardiovascular/respiratória, mudança rápida de posição, revisado para gestação |
| `Trail`, `TrailItem` | trilha, professor responsável, número de aulas, ordem, pré-requisitos |
| `Recipe` | ingredientes, alérgenos, tempo, dificuldade, bloco "Nutrição & Fisiologia", bloco "Visão Ayurvédica", tags |
| `AyurvedaGuidance` | orientação curta, condições de exibição, texto "Entenda por quê" |
| `ContentReview` | conteúdo, enviado por, revisado por (master), decisão, comentário, data |
| `EngineConfig` | versão, pesos, regras SEG/EST/PER/AYU/APR/JOR/CTX, ativa desde |
| `Recommendation` | usuário, data, tipo de saída, principal, alternativa, candidatos e pontuações, versão da configuração, explicação |
| `UsageEvent` | iniciou, concluiu, interrompeu, repetiu, pulou, trocou, com duração e horário |
| `PracticeFeedback` | intensidade percebida, gostou, estado depois |
| `SavedRecipe`, `TrailProgress` | progresso e salvos do aluno |
| `AccessLog` | IP e data/hora, guardados por 6 meses |

🔒 = dado sensível (LGPD). Tabela isolada, com acesso restrito.

**Dados iniciais (seed):** todas as regras das abas 01 a 06, 11 e 12 da Matriz Técnica 1.1 viram a `EngineConfig` versão 1.

---

## 6. Requisitos por módulo

### AUTH — Conta

| ID | Requisito | Critérios de aceite |
|---|---|---|
| AUTH-01 | Cadastro com **nome completo, e-mail, telefone e senha** | Acontece **no fim do onboarding** (depois das perguntas), na tela "Seu perfil está pronto!"; senha com mínimo de 8 caracteres; e-mail único; senha salva apenas como hash argon2; telefone com DDD; aceite da política registrado em `Consent`. Data de nascimento depende de P-01 |
| AUTH-02 | Verificação de e-mail | Link com validade de 24 h; conta não verificada não acessa o app. **O cadastro não abre sessão**: devolve `precisaVerificarEmail`. Pode ser desligado com `EXIGIR_EMAIL_VERIFICADO=0` em ambientes sem provedor de e-mail |
| AUTH-03 | Login e sessão | Token de acesso de 15 min + refresh de 30 dias; logout invalida o refresh |
| AUTH-04 | Recuperação de senha | Link por e-mail com validade de 1 h; resposta igual para e-mail existente ou não |
| AUTH-05 | Idade mínima | Bloqueia cadastro abaixo da idade mínima (**valor pendente**, P-01); menores de 18 seguem o fluxo AUTH-06 |
| AUTH-06 | Consentimento do responsável (menores de 18) | **Pendente de P-01 e revisão jurídica** |
| AUTH-07 | Excluir conta dentro do app | Apaga ou anonimiza os dados em até 30 dias; mantém só `AccessLog` pelo prazo legal |

### ONB — Onboarding

| ID | Requisito | Critérios de aceite |
|---|---|---|
| ONB-01 | Objetivos | 1 principal obrigatório + até 2 secundários, entre: reduzir estresse, melhorar sono, mobilidade/flexibilidade, força, meditação/concentração, filosofia/Ayurveda/fisiologia, formação profissional |
| ONB-02 | Experiência por área | Āsanas, Prāṇāyāma, Meditação, Yoga Nidra, Kriyās, Filosofia, Ayurveda; escala Nunca/Básico/Regular/Experiente |
| ONB-03 | Consentimento de saúde | Tela própria antes das perguntas; caixa desmarcada; opção "Pular"; ao pular, o usuário entra no **modo conservador** (MOT-12) |
| ONB-04 | Saúde e segurança | Lista de condições da seção 5 (`HealthProfile`), com gestação e fase gestacional; aviso de que não substitui avaliação médica |
| ONB-05 | Ayurveda | Questionário curto de Prakṛti; resultado mostrado como estimativa, sem porcentagens |
| ONB-06 | Preferências | Modalidades, temas de estudo, formato, duração habitual, frequência semanal, horário habitual, alergias e restrições alimentares |
| ONB-07 | Perfil pronto | Resumo editável antes de entrar; tudo pode ser alterado depois em Eu |
| ONB-08 | Retomar onboarding | Se o app fechar no meio, retoma do passo em que parou |

### CHK — Check-in diário

| ID | Requisito | Critérios de aceite |
|---|---|---|
| CHK-01 | Check-in | Sono, energia e estresse (1–5); corpo (leve, bem, cansado, rígido, muito cansado); dor (sim/não); digestão (boa, normal, pesada, desconfortável, azia/queimação); tempo (10, 20, 30, 45, 60+ min) |
| CHK-02 | Horário automático | Capturado do dispositivo, no fuso do usuário |
| CHK-03 | Dor reabre a segurança | Dor = sim → pergunta local e intensidade (0–10) → motor reaplica o Bloco 1 (`SEG-R05`, `CTX-002`) |
| CHK-04 | Editar o check-in | Pode refazer no mesmo dia; a recomendação é recalculada |
| CHK-05 | Rapidez | Check-in completo sem dor em até 7 toques |
| CHK-06 | O que é diário e o que não é | O onboarding (objetivos, relação com o Yoga, saúde, Ayurveda, preferências) acontece **só na criação da conta**. Todo dia o app pergunta **apenas** o check-in: "como você está hoje?" e "quanto tempo você tem?" |
| CHK-07 | Pular o check-in | "Pular" leva à biblioteca (aba Praticar), onde a pessoa escolhe a própria aula. Sem check-in, a Home não recomenda |

### MOT — Motor LIFE (`packages/motor`)

Pipeline conforme a aba 08 da Matriz.

| ID | Requisito | Critérios de aceite |
|---|---|---|
| MOT-01 | Filtro de segurança | Aplica SEG-001 a SEG-010 e SEG-R01 a SEG-R05; status Livre/Atenção/Adaptar/Bloquear; bloqueado nunca volta pelo score; experiência não neutraliza segurança (SEG-R01) |
| MOT-02 | Conteúdo não aprovado | Só conteúdo com status "aprovado" é candidato à recomendação automática |
| MOT-03 | Tempo disponível | **Teto rígido:** nada mais longo que o tempo escolhido (não oferecer 32 min para 30). Abaixo do teto é **preferência, não exigência**: a prática que usa menos tempo do que o disponível perde pontos no ranking (até 15, menos que o peso 30 do estado), de modo que **a prática certa para hoje ainda vence uma do tamanho certo que não serve**. Quando a escolhida é mais curta, a tela avisa. O degrau 60+ não tem teto |
| MOT-04 | Filtro de nível e pré-requisitos | Por área de experiência (PER-003) |
| MOT-05 | Estado funcional | Classifica em recuperação, tensão, ativação, disponibilidade ou desaceleração (Documento Mestre, seção 5) |
| MOT-06 | Score base 0–100 | Pesos: estado 30, objetivo principal 25, secundários 10, perfil 10, Ayurveda 10, preferências 10, histórico 5 (lidos da `EngineConfig`). O objetivo vem do **perfil** (definido no cadastro, revisto a cada 30–45 dias); o que muda todo dia é o estado (CHK-01) |
| MOT-07 | Modificadores | Continuidade +10; repetição ontem −15; últimos 3 dias −8; descoberta em 10–15% das sugestões secundárias; horário (EST-010/011) |
| MOT-08 | Saída Prática Hoje | Principal + alternativa de natureza diferente |
| MOT-09 | Explicação | Texto gerado por template a partir dos critérios de maior peso; linguagem da seção 9 |
| MOT-10 | Auditoria | Devolve candidatos, filtros, pontuação por critério, modificadores e versão da configuração |
| MOT-11 | Casos de aceite | **T01 (Ana), T02 (Ricardo) e T03 (Helena)** da aba 13 viram testes automatizados e passam |
| MOT-12 | Modo conservador | Sem dados de saúde: exclui conteúdos com invertidas, retenções e demanda alta (≥ 3) da recomendação automática |
| MOT-13 | Sinais de alerta | Mecanismo SEG-R04 pronto (interrompe o fluxo e orienta avaliação); **lista pendente, P-02** |
| MOT-14 | Persistência de sintoma | SEG-R03 com limite configurável por tipo de sintoma; **valores pendentes, P-02** |
| MOT-15 | Aprenda Hoje | Etapa 7: próxima aula da trilha atual ou conteúdo relacionado à prática do dia |
| MOT-16 | Ayurveda Hoje | Etapa 8: uma orientação; não exibe se a confiança for baixa |
| MOT-17 | Cozinha Hoje | Etapa 9: alergia e restrição são filtros obrigatórios; ranking por objetivo, digestão, Ayurveda e horário |
| MOT-18 | Pergunta adaptativa | CTX-001: pergunta refeição recente só quando a resposta muda a decisão |
| MOT-19 | Jornada | JOR-001 a JOR-006: objetivo estratégico mantido em dia de recuperação; meta semanal sem punição; progressão por critérios |
| MOT-20 | Aprendizado do sistema | APR-001 a APR-008: preferência observada a partir do histórico, respeitando ocorrências mínimas, recência, efeito máximo e regras de proteção; um evento isolado nunca muda o perfil |

### HOME — Hoje

| ID | Requisito | Critérios de aceite |
|---|---|---|
| HOME-01 | Check-in primeiro | Sem check-in no dia, a Home pede o check-in antes de recomendar |
| HOME-02 | Prática Hoje em destaque | Principal com botão "Iniciar prática" + alternativa abaixo |
| HOME-03 | "Por que esta prática?" | Mostra a explicação de MOT-09 |
| HOME-04 | Cards secundários | Aprenda Hoje, Ayurveda Hoje e Cozinha Hoje, menores que a prática |
| HOME-05 | Home dinâmica | Após prática concluída, muda o destaque (CTX-004); à noite com objetivo sono, favorece Nidra e relaxamento (CTX-005) |
| HOME-06 | Explore algo novo | Exibe a sugestão de descoberta quando o motor a gerar |

### PRA — Praticar

| ID | Requisito | Critérios de aceite |
|---|---|---|
| PRA-01 | Biblioteca | Āsanas, Prāṇāyāma, Meditação, Yoga Nidra, Relaxamento, Kriyās; filtros por modalidade, duração, nível e professor |
| PRA-02 | Acesso livre | Conteúdo fora da recomendação automática continua acessível; mostra aviso educativo, sem dizer que é proibido (SEG-R02) |
| PRA-03 | Player de vídeo | Streaming do provedor escolhido; pausa e retomada |
| PRA-04 | Player de áudio em segundo plano | Continua com a tela bloqueada; controles na tela de bloqueio (título, play/pause); Android com serviço em primeiro plano. **Bloqueado enquanto o vídeo for YouTube** (P-03): os Termos deles não permitem |
| PRA-07 | Tela da prática | Antes de começar: capa com o play, título, professor, modalidade e nível, a estrutura em blocos com os minutos de cada um, e o porquê da indicação quando a prática for a recomendada do dia |
| PRA-05 | Feedback pós-prática | Muito leve / Na medida / Intensa; Gostei; Melhor / Igual / Pior; opcional |
| PRA-06 | Eventos de uso | Registra iniciou, concluiu, interrompeu (com tempo), repetiu, trocou |

### EDU — Aprender

| ID | Requisito | Critérios de aceite |
|---|---|---|
| EDU-01 | Trilhas | Lista de trilhas por tema (Fisiologia, Filosofia, Yoga, Ayurveda, Clássicos) com progresso |
| EDU-02 | Aula | Vídeo, áudio ou texto; marca como concluída |
| EDU-03 | Continue estudando | Mostra a próxima aula da trilha em andamento |
| EDU-04 | Formações | Tratadas como trilhas longas, sem certificado |
| EDU-05 | Aprenda hoje | Uma aula escolhida para o dia, igual para a pessoa durante todo o dia |
| EDU-06 | Dica rápida | Uma dica curta que troca a cada dia, seguindo as regras de linguagem (seção 9) |
| EDU-07 | Progresso do vídeo | Retoma de onde parou; salva sozinho enquanto assiste e ao sair; conclui a aula ao chegar a 90%; "Continuar assistindo" lista o que ficou pela metade, do mais recente para o mais antigo |

### AYV — Ayurveda

| ID | Requisito | Critérios de aceite |
|---|---|---|
| AYV-01 | Meu Ayurveda | Prakṛti estimada e tendência atual, sem precisão numérica falsa |
| AYV-02 | Check-in semanal | Apetite, intestino, sono, energia, sinais predominantes; no máximo 1 vez por semana |
| AYV-03 | Ayurveda Hoje | Uma orientação + "Entenda por quê", separando tradição de evidência biomédica |
| AYV-04 | Refazer questionário | Permite refazer a avaliação de Prakṛti |

### COZ — Cozinha

| ID | Requisito | Critérios de aceite |
|---|---|---|
| COZ-01 | Receitas | Lista com filtros; receitas com alérgeno do usuário **nunca** aparecem |
| COZ-02 | Receita | Ingredientes, preparo, tempo, dificuldade, blocos separados "Nutrição & Fisiologia" e "Visão Ayurvédica" |
| COZ-03 | Salvar receita | Salva e lista em Eu |
| COZ-04 | Categorias e objetivos | Vivem no banco, não no código; o painel cria, renomeia, reordena e desativa; o app carrega da API; apagar o que está em uso é recusado |

### EU — Eu

| ID | Requisito | Critérios de aceite |
|---|---|---|
| EU-01 | Meu progresso | Práticas, dias seguidos, tempo total, conteúdos estudados, receitas salvas, regularidade semanal × meta |
| EU-02 | Minha jornada | Frases de observação com linguagem da seção 9 |
| EU-03 | Revisão de objetivo | Entre 30 e 45 dias: "Seu objetivo principal continua sendo…? Sim / Quero ajustar" |
| EU-04 | Perfil e preferências | Editar tudo do onboarding |
| EU-05 | Privacidade | Baixar meus dados (JSON), apagar dados de saúde (revoga consentimento), excluir conta |
| EU-06 | Configurações | Lembretes (liga/desliga, horário), sair |

### NOT — Lembretes

| ID | Requisito | Critérios de aceite |
|---|---|---|
| NOT-01 | Lembrete de prática | Notificação local no horário habitual, nos dias da meta; pede permissão só quando o usuário ativa |

### ADM — Painel

| ID | Requisito | Critérios de aceite |
|---|---|---|
| ADM-01 | Entrada na área de gestão | Somente professor, master e admin. Mesma tela de login do aluno; o destino é que muda (Fase 6.5) |
| ADM-02 | Cadastro de conteúdo | Ficha completa da aba 07 da Matriz, com campos obrigatórios validados. Inclui a **estrutura da prática**: os blocos em ordem (preparação, āsanas, prāṇāyāma, meditação, yoga nidra, relaxamento, kriyās) com os minutos de cada um, somando a duração total |
| ADM-03 | Tags de segurança | Todos os campos de `ContentSafety`; conteúdo com invertida, retenção, demanda alta ou gestação exige marcação explícita |
| ADM-04 | Upload de mídia | Envio para o provedor de streaming; duração preenchida automaticamente |
| ADM-05 | Trilhas | Professor cria trilha, define número de aulas, ordem e pré-requisitos |
| ADM-06 | Fluxo de aprovação | Rascunho → Em revisão → Aprovado ou Devolvido (com comentário); **só master aprova**; editar um conteúdo aprovado gera nova revisão |
| ADM-07 | Receitas e orientações ayurvédicas | CRUD com o mesmo fluxo de aprovação |
| ADM-08 | Pesos e regras | Só admin; toda alteração cria nova versão da `EngineConfig`; permite voltar à versão anterior |
| ADM-09 | Métricas | Métricas da seção 1, agregadas; professor vê só as dos próprios conteúdos |
| ADM-10 | Usuários e papéis | Admin atribui papéis; nenhum papel vê dados de saúde individuais |

### PRIV — Privacidade e LGPD

| ID | Requisito | Critérios de aceite |
|---|---|---|
| PRIV-01 | Registro de consentimentos | Versão da política, data e hora de aceite e de revogação |
| PRIV-02 | Dados sensíveis isolados | Tabelas 🔒 sem acesso por nenhuma tela nem rota da gestão; nunca aparecem em logs |
| PRIV-03 | Logs de acesso | IP e data/hora guardados por 6 meses e apagados depois |
| PRIV-04 | Política no app | Link visível no cadastro e em Eu |
| PRIV-05 | Criptografia | HTTPS em tudo; senhas com hash |

---

## 7. Fases de entrega

### 7.1 Regras das fases

- **Trabalhe só na fase atual.** Não adiante tarefas de fases futuras, mesmo que pareçam rápidas.
- Uma fase termina quando **todos** os critérios de saída passam. Só então a próxima começa (exceto onde a coluna "Pode rodar junto com" permite).
- Cada tarefa tem um ID (`F2.5`). Commits citam o ID da tarefa ou do requisito: `feat(F2.5): ...` ou `feat(CHK-03): ...`.
- Marque `[x]` na tarefa quando ela estiver pronta pela Definição de pronto (seção 10).
- Atualize o **Status** da fase ao começar e ao terminar.

### 7.2 Visão geral

| Fase | Entrega principal | Depende de | Pode rodar junto com | Status |
|---|---|---|---|---|
| **0 · Fundação** | Monorepo, ferramentas, CI, apps vazios rodando | — | — | Em andamento |
| **1 · Motor** | Motor LIFE completo e testado, sem telas | 0 | — | Não iniciada |
| **2 · API base** | Conta, perfil, check-in, recomendação e eventos via API | 1 | — | Não iniciada |
| **3 · Painel** | Professores catalogam, master aprova, admin ajusta pesos | 2 | 4 | Não iniciada |
| **4 · App núcleo** | Cadastro, onboarding, check-in, Hoje, Praticar e players | 2 | 3 | Não iniciada |
| **5 · App completo** | Aprender, Ayurveda, Cozinha, Eu, lembretes, privacidade, web desktop | 3 e 4 | — | Não iniciada |
| **6 · Aprendizado e métricas** | O sistema aprende com o uso; métricas no painel | 4 | 5 | Não iniciada |
| **6.5 · Unificação da Gestão no App** | O painel passa para dentro do app, mobile-first; `apps/admin` deixa de existir | 6 | — | **Concluída** |
| **7 · Beta fechado** | Produção, lojas em teste fechado, usuários reais | 5, 6 e 6.5 | — | Não iniciada |

---

### Fase 0 · Fundação

**Status:** Concluída em 23/12/2026

**Objetivo:** deixar o repositório pronto para desenvolver, com todas as partes criadas, rodando e verificadas automaticamente a cada push.

**Tarefas**

- [x] **F0.1** Monorepo com npm workspaces: `package.json` raiz, `apps/*`, `packages/*`, `.nvmrc` com Node 24.
- [x] **F0.2** TypeScript base (`tsconfig.base.json`) compartilhado por todos os projetos.
- [x] **F0.3** ESLint + Prettier + EditorConfig com a mesma configuração para todos.
- [x] **F0.4** Scripts na raiz: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run dev:api`, `npm run dev:app`, `npm run dev:admin`.
- [x] **F0.5** `packages/shared` vazio, exportando um tipo de exemplo e com Vitest configurado.
- [x] **F0.6** `packages/motor` vazio, importando de `shared`, com Vitest configurado.
- [x] **F0.7** `apps/api` criado com Nest CLI + Prisma, com rota `GET /health` respondendo `{ status: "ok" }`.
- [x] **F0.8** `apps/app` criado com o starter de abas do Ionic Vue: 6 abas vazias (Hoje, Praticar, Aprender, Ayurveda, Cozinha, Eu).
- [x] **F0.9** `apps/admin` criado com Vite + Vue 3 + PrimeVue, com uma tela vazia.
- [x] **F0.10** Banco de dados: decidir entre Docker e Neon; criar `docker-compose.yml` (se Docker) e `.env.example` em cada app.
- [x] **F0.11** GitHub Actions: instalar, lint, typecheck, testes e build a cada push e PR. O `ci.yml` já existia completo desde o começo; o que faltava era o repositório passar nele. Três consertos fecharam a fase: o `PATCH` de termo da cozinha aceitando ficha parcial, o Prettier em 49 arquivos, e a suíte de progresso de vídeo semeando o próprio catálogo em vez de depender de outra suíte tê-lo semeado em paralelo — esta última só aparecia em banco limpo, por isso passava no PC.
- [x] **F0.12** Fluxo de trabalho: a partir da Fase 1, cada tarefa em uma branch (`feat/F1.3-filtro-seguranca`) com PR para `main`; `main` sempre verde.
- [x] **F0.13** README atualizado com "como rodar" no Windows.

**Entregáveis:** repositório com as 5 partes criadas; CI verde; README com instruções.

**Critérios de saída**

- `npm install && npm run lint && npm run typecheck && npm test && npm run build` passam no PC e no GitHub Actions.
- `GET /health` da API responde; o app abre no navegador com as 5 abas; o painel abre no navegador.

**Fora desta fase:** qualquer tela real, regra de negócio, tabela do banco além do necessário para o Prisma iniciar.

---

### Fase 1 · Motor

**Status:** Concluída em 23/12/2026

**Objetivo:** construir o Motor LIFE completo em `packages/motor`, como função pura, provado pelos casos T01, T02 e T03, sem banco, API ou telas.

**Requisitos:** MOT-01 a MOT-19 (MOT-13 e MOT-14 só o mecanismo; as listas vêm na Fase 7).

**Tarefas**

*Tipos e configuração*
- [x] **F1.1** Em `shared`: enums de objetivos, áreas de experiência, modalidades, tipos de conteúdo, corpo, digestão, tempo disponível, status de segurança (Livre, Atenção, Adaptar, Bloquear) e estados funcionais.
- [x] **F1.2** Em `shared`: tipo `Conteudo` com a ficha completa da aba 07 (incluindo características usadas pelo estado do dia: intensidade, mobilidade, respiração calma, Yoga Nidra, relaxamento, ativação).
- [x] **F1.3** Em `shared`: tipos `ContextoUsuario` (perfil, saúde, check-in, Ayurveda, histórico recente) e `ResultadoDia`.
- [x] **F1.4** `EngineConfig` versão 1 em JSON, transcrita da Matriz 1.1: pesos (aba 05), SEG (01), EST (02), PER (03), AYU (04), APR (06), JOR (11), CTX (12) e modificadores. Cada regra mantém seu ID.
- [x] **F1.5** Catálogo de teste (fixtures): cerca de 40 práticas fictícias cobrindo modalidades, durações, níveis, cargas, invertidas e retenções; 10 receitas com alérgenos; 10 orientações ayurvédicas; 2 trilhas.

*Pipeline (etapas da aba 08)*
- [x] **F1.6** Segurança: MOT-01, MOT-02, MOT-12 (modo conservador), MOT-13 e MOT-14 (mecanismo com lista vazia).
- [x] **F1.7** Filtros de tempo, nível e pré-requisitos: MOT-03, MOT-04.
- [x] **F1.8** Estado funcional: MOT-05.
- [x] **F1.9** Score base 0–100: MOT-06.
- [x] **F1.10** Modificadores (continuidade, repetição, descoberta, horário): MOT-07. A descoberta usa uma semente recebida por parâmetro.
- [x] **F1.11** Seleção de principal + alternativa: MOT-08.
- [x] **F1.12** Explicação por templates, seguindo a seção 9: MOT-09.
- [x] **F1.13** Objeto de auditoria completo: MOT-10.
- [x] **F1.14** Aprenda Hoje, Ayurveda Hoje e Cozinha Hoje: MOT-15, MOT-16, MOT-17. **Pendência de dado no MOT-16:** cinco sinais do Bloco 4 (AYU-003 ressecamento, AYU-004 calor, AYU-005 azia, AYU-007 fome irregular, AYU-008 fome intensa) não são perguntados em lugar nenhum — o check-in diário tem sono, energia, corpo, dor, estresse, digestão e humor. Sobram AYU-002 (vata), AYU-006 e AYU-009 (kapha), então **pitta é hoje inalcançável**. A fonte prevista é o check-in semanal de Ayurveda (F5.2). O mecanismo está pronto e a lacuna presa por teste. **Pendência de dado no MOT-15:** a etapa 7 compara `trilhaId` com o histórico de práticas (`Content.trilhaId` → `Track`), mas no banco a aula pertence a `Course` (`cursoId`, `ordem`) e `Course` não pertence a nenhuma `Track`; e não existe ligação `Lesson → Content` para `praticaRelacionadaId`. Enquanto a API não resolver essas duas traduções ao montar o acervo, **JOR-005 e APR-007 não disparam em produção** e a etapa cai sempre na regra de tema. Documentado em `AulaDoAcervo`. O acervo de aulas também precisa chegar **já filtrado pelas não concluídas**: o motor não tem como saber o que foi assistido, porque o histórico que ele recebe são práticas, não aulas.
- [x] **F1.15** Pergunta adaptativa: MOT-18. O motor devolve "pergunta pendente" quando a resposta muda a decisão.
- [x] **F1.16** Jornada (objetivo estratégico, meta semanal, progressão, recuperação, diversidade): MOT-19. **JOR-003 (progressão) fica pendente do F4.13:** a regra pede "pré-requisitos + adesão + feedback", e o feedback pós-prática é o PRA-05, da Fase 4. Só os pré-requisitos dariam uma progressão que avança sem saber se a pessoa deu conta da sessão anterior. Há teste afirmando a ausência, para a dependência não ser esquecida.
- [x] **F1.17** Função pública única: `recomendarDia(contexto, catalogo, config, { agora, semente })`.

*Testes*
- [x] **F1.18** Um teste por regra da Matriz (SEG, EST, AYU, CTX, JOR), com o ID da regra no nome do teste.
- [x] **F1.19** Testes de cenário T01 (Ana), T02 (Ricardo) e T03 (Helena), conforme a seção 8.
- [x] **F1.20** Testes de garantia: conteúdo bloqueado nunca aparece em nenhuma saída; receita com alérgeno nunca aparece; mesma entrada gera sempre a mesma saída.
- [x] **F1.21** Desempenho: catálogo de 1.200 conteúdos processado em menos de 100 ms.

**Entregáveis:** pacote `motor` publicado no workspace; `EngineConfig` v1; catálogo de teste.

**Critérios de saída**

- T01, T02 e T03 passam.
- Todas as regras SEG da Matriz têm teste.
- Cobertura de testes do `motor` ≥ 90%.
- O `motor` não importa nada de fora de `shared`.

**Fora desta fase:** banco de dados, HTTP, telas, aprendizado a partir de eventos reais (MOT-20, Fase 6), conteúdo real.

---

### Fase 2 · API base

**Status:** Concluída em 01/10/2026

**Objetivo:** expor pela API tudo o que o app precisa para a jornada principal, com dados reais no banco e o motor ligado.

**Requisitos:** AUTH-01 a AUTH-04, AUTH-07, CHK-01 a CHK-05, PRIV-01, PRIV-02, PRIV-03, PRIV-05.

**Tarefas**

*Banco*
- [x] **F2.1** Schema Prisma com todas as entidades da seção 5 (inclusive as do painel, para estabilizar o modelo) e migrations.
- [x] **F2.2** Seed: `EngineConfig` v1 e catálogo de teste da Fase 1 (somente em desenvolvimento).

*Base da API*
- [x] **F2.3** Configuração por variáveis de ambiente, validação de entrada (DTOs), formato padrão de erro, CORS.
- [x] **F2.4** Documentação automática da API (Swagger) em `/docs`, só em desenvolvimento.
- [x] **F2.5** Logger que remove campos de saúde antes de gravar (PRIV-02), com teste.
- [x] **F2.6** Registro de acesso (IP e data/hora) e rotina que apaga registros com mais de 6 meses (PRIV-03).
- [x] **F2.7** Limite de tentativas nas rotas de login, cadastro e recuperação de senha. A recusa fala português e diz quanto falta para tentar de novo (seção 9).

*Conta*
- [x] **F2.8** Cadastro, verificação de e-mail, login, refresh, logout, recuperação de senha: AUTH-01 a AUTH-04.
- [x] **F2.9** Envio de e-mail em desenvolvimento com Mailpit (caixa de e-mail local); provedor real fica para a Fase 7.
- [x] **F2.10** Excluir conta: AUTH-07.
- [x] **F2.11** Registro de consentimentos: PRIV-01.

*Aluno*
- [x] **F2.12** Perfil e onboarding: endpoints para salvar cada bloco (objetivos, experiência, preferências, Ayurveda) e retomar de onde parou.
- [x] **F2.13** Saúde em módulo separado; só aceita dados se houver consentimento de saúde ativo.
- [x] **F2.14** Check-in diário: CHK-01 a CHK-04.
- [x] **F2.15** Catálogo para o app: listar e detalhar conteúdos aprovados, com filtros.
- [x] **F2.16** `GET /hoje`: carrega contexto, chama o motor, salva a `Recommendation` com auditoria e devolve o resultado.
- [x] **F2.17** Resposta de pergunta adaptativa, que recalcula a recomendação.
- [x] **F2.18** Eventos de uso e feedback pós-prática.

*Testes*
- [x] **F2.19** Teste ponta a ponta: cadastro → verificação → onboarding → check-in → `/hoje` → evento de conclusão → feedback.
- [x] **F2.20** Teste: check-in com dor reaplica a segurança (CHK-03).
- [x] **F2.21** Teste: nenhum dado de saúde aparece nos logs.

**Entregáveis:** API rodando localmente com Swagger; banco com seed.

**Critérios de saída**

- O teste ponta a ponta F2.19 passa.
- Toda recomendação salva tem auditoria e versão da configuração.
- Os testes F2.20 e F2.21 passam.

**Fora desta fase:** rotas do painel (Fase 3), idade mínima e menores (Fase 7), exportar dados e apagar saúde (Fase 5), login social.

---

### Fase 3 · Painel

**Status:** Concluída em 23/12/2026 — F3.1 a F3.15.

**Objetivo:** permitir que os professores cataloguem conteúdo real, que o master aprove e que o admin ajuste o motor. **Ao final desta fase, os professores já podem começar a catalogar** enquanto o app é terminado.

**Requisitos:** ADM-01 a ADM-08, ADM-10.

**Antes de começar:** decidir o provedor de vídeo e áudio (P-03). *Decisão de 29/09: o painel começa sem upload de vídeo, catalogando práticas fictícias, para que a ficha que alimenta o motor já possa ser preenchida e testada.*

**Tarefas**

*Base*
- [x] **F3.1** Login do painel e controle de acesso por papel, no painel e na API: ADM-01.
- [x] **F3.2** Layout do painel: menu lateral, lista, formulário, estados vazio e de erro.

*Catálogo*
- [x] **F3.3** Cadastro de conteúdo com a ficha completa e validação: ADM-02. Inclui a estrutura da prática em blocos, que precisa somar a duração.
- [x] **F3.4** Tags de segurança com marcação obrigatória para casos sensíveis: ADM-03.
- [x] **F3.5** Upload de mídia para o provedor escolhido, com duração preenchida automaticamente: ADM-04. *Enquanto for YouTube (P-03), o professor cola o link e digita a duração; a duração automática volta a valer com o Mux.*
- [x] **F3.6** Trilhas: criar, definir número de aulas, ordem e pré-requisitos: ADM-05. A ordem é a lista da tela da trilha, não um número digitado em cada ficha.
- [x] **F3.7** Receitas e orientações ayurvédicas: ADM-07. Fecha a pendência P-08. **Além do texto previsto:** receita e orientação ganharam `status`, autor e comentário de revisão (não tinham — toda receita da tabela já estava no ar), as rotas do app passaram a filtrar `APROVADO`, e a fila "Aguardando revisão" passou a somar os três tipos, porque só enxergava prática.

*Aprovação*
- [x] **F3.8** Fluxo Rascunho → Em revisão → Aprovado ou Devolvido, com comentário: ADM-06.
- [x] **F3.9** Fila "Aguardando revisão" para o master.
- [x] **F3.10** Editar conteúdo aprovado gera nova revisão; a versão aprovada continua no ar até a nova ser aprovada. *Estava marcado pronto e não era: a edição gravava por cima da versão publicada e tirava a prática do ar. **Corrigido em 23/12/2026**, com teste (seção 12).*

*Admin*
- [x] **F3.11** Editor de pesos (soma obrigatória = 100) e de regras, com histórico de versões e botão de voltar versão: ADM-08. **Só os parâmetros numéricos** — a API recusa com 400 qualquer tentativa de alterar as regras `SEG-` e `EST-`. **Além do texto previsto:** a tabela de versões do `EngineConfig` não existia, e o motor nunca lia configuração do banco (ver o F2.2 na seção 12).
- [x] **F3.12** Usuários e papéis: ADM-10. Criar as contas do Marcos (master) e dos professores.

*Testes*
- [x] **F3.13** Teste: professor não consegue aprovar; professor não vê conteúdo de rascunho de outro professor.
- [x] **F3.14** Teste: nenhuma rota do painel devolve dados de saúde de alunos.
- [x] **F3.15** Teste: conteúdo só aparece no `/hoje` depois de aprovado.

**Entregáveis:** painel funcionando; contas dos professores criadas; guia rápido de catalogação para os professores (1 página).

**Critérios de saída**

- Um professor cadastra um conteúdo real com mídia, o master aprova e o conteúdo aparece no `/hoje`.
- Mudar um peso cria uma nova versão, e as recomendações seguintes registram essa versão.
- Os testes F3.13 a F3.15 passam.
- Professores catalogando conteúdo real.

**Fora desta fase:** métricas (ADM-09, Fase 6), notificação por e-mail de aprovação, edição em massa.

---

### Fase 4 · App núcleo

**Status:** Concluída em 24/12/2026, menos o que depende de aparelho (F4.4, F4.15) e do provedor de vídeo (F4.11, F4.12)

**Objetivo:** entregar a jornada principal do aluno no app, do cadastro à prática com feedback, funcionando no navegador e em um Android de verdade.

**Requisitos:** ONB-01 a ONB-08, CHK-01 a CHK-05, HOME-01 a HOME-06, PRA-01 a PRA-06, PRIV-04.

**Tarefas**

*Base do app*
- [x] **F4.1** Tema visual das telas de referência: cores (azul-marinho, verde), fontes, botões, cards, barra de abas. *Já estava pronto quando a fase começou, feito junto das telas antecipadas das Fases 4 e 5.*
- [x] **F4.2** Cliente da API com os tipos de `shared`; tratamento de erro e de sessão expirada. *O cliente e o tratamento de erro existiam desde a Fase 0; o que faltava era o app importar de `@life/shared` em vez de reescrever 39 tipos à mão. Os dados do check-in passam a ser tipados contra `Checkin`, o que já pegou três valores de enum errados num teste.*
- [x] **F4.3** Guardar tokens com armazenamento seguro no celular (plugin de secure storage), e não em armazenamento comum. *`@aparajita/capacitor-secure-storage` na linha 8 (a 9 exige Capacitor 9). Só o token vai para o cofre; nome, e-mail e papel ficam em `Preferences`, que não são segredo. A revisão final achou a transição: quem já tinha sessão salva ficava com sessão sem token, logado e com tudo voltando 401 — o token antigo passou a ser migrado para o cofre na primeira abertura (seção 12).*
- [ ] **F4.4** Projeto Android do Capacitor gerado e rodando em um celular pelo Android Studio. *O projeto está gerado e o build web passa; **falta rodar no aparelho**, o que só o Leonardo pode fazer. Roteiro em [teste-manual-android.md](teste-manual-android.md).*

*Entrada*
- [x] **F4.5** Tela de boas-vindas, cadastro, verificação, login, recuperação de senha e link da política: PRIV-04. *As seis telas já existiam; a de boas-vindas ganhou a retomada do ONB-08.*
- [x] **F4.6** Onboarding em passos, com barra de progresso, retomada e consentimento de saúde em tela própria: ONB-01 a ONB-08. *Três telas estavam fora do requisito e foram corrigidas (seção 12): o **ONB-03 não existia** — o consentimento era deduzido de a pessoa ter marcado alguma condição; o **ONB-02** dava um nível só, replicado nas áreas, em escala própria de cinco degraus; o **ONB-01** nascia com três objetivos marcados, herdados do protótipo. O ONB-07 (resumo editável) e o ONB-08 (retomada) nasceram nesta fase.*

*Dia a dia*
- [x] **F4.7** Check-in com pergunta de dor (local e intensidade): CHK-01 a CHK-05. *Já estava pronto na Home; esta fase acrescentou os testes de componente (F4.16) e a virada do dia (CHK-02), que mostrava a recomendação de ontem quando o app ficava aberto depois da meia-noite. **A virada só passou a acontecer na passada de conserto da revisão** (seção 12): ela morava no `onMounted`, e a Home é página de aba que o Ionic mantém montada — o `onMounted` roda uma vez por sessão de app.*
- [x] **F4.8** Hoje: prática em destaque, alternativa, "Por que esta prática?", cards secundários, Explore algo novo e Home dinâmica: HOME-01 a HOME-06. *As etapas 7, 8 e 9 e a camada de jornada do motor **estavam marcadas prontas desde a Fase 1 e não tinham um só chamador** (seção 12): o `/hoje` chamava `recomendarDia` sem acervo. Agora o `/hoje` monta o acervo do banco e as quatro camadas respondem. O HOME-06 ganhou campo próprio no `ResultadoDia` (`descoberta`), e o HOME-05 o `jaPraticouHoje`. **A revisão final mostrou que a Home não reavaliava** depois de praticar ou de responder a pergunta de contexto, e que a semente do HOME-06 nunca chegava ao motor em produção — as duas coisas consertadas na passada seguinte (seção 12). **O card "Aprenda hoje" só aparece para quem escolheu `ayurveda` ou `filosofia` como objetivo**: a etapa 7 casa o tema do curso com o objetivo do cadastro, e é só aí que os dois vocabulários coincidem.*
- [x] **F4.9** Pergunta adaptativa (ex.: refeição recente) quando o `/hoje` pedir. *O motor devolvia `perguntaPendente` e a API tinha o `PUT /checkin/contexto` desde a Fase 2; faltava a tela. A pergunta fica acima da prática, porque a resposta troca a prática.*

*Praticar*
- [x] **F4.10** Biblioteca com filtros e aviso educativo para conteúdos fora das sugestões: PRA-01, PRA-02. *Antecipada da Fase 4 (seção 12).* A aba abre na biblioteca — busca, as seis áreas, "Para você" e os objetivos — e vira lista quando um filtro é escolhido.
- [ ] **F4.11** Player de vídeo: PRA-03. *Parcialmente feito no F5.1c: o player e a retomada existem; falta o streaming do provedor definitivo (P-03) e a ficha do painel que preenche o vídeo (F5.1b). O que muda e o que não muda quando o Mux entrar está em [audio-em-segundo-plano.md](audio-em-segundo-plano.md).*
- [x] **F4.14** Tela da prática antes de começar, com a estrutura em blocos: PRA-07. *Antecipada da Fase 4 (seção 12).*
- [ ] **F4.12** Escolher, instalar e configurar o plugin de áudio em segundo plano; controles na tela de bloqueio: PRA-04. **Bloqueada pelo P-03.** *Decisão de Leonardo em 24/12: não instalar plugin agora — instalar um que não pode funcionar, porque o vídeo é do YouTube, é dívida com aparência de entrega. A justificativa, o plugin a usar e o roteiro de verificação estão em [audio-em-segundo-plano.md](audio-em-segundo-plano.md).*
- [x] **F4.13** Feedback pós-prática e envio de eventos: PRA-05, PRA-06. *As duas rotas existiam desde a Fase 2, mas não cumpriam o requisito: o `gostou` era obrigatório contra o "opcional" do PRA-05, a terceira pergunta ("Melhor / Igual / Pior") não existia, e o enum de eventos tinha três dos cinco tipos que o PRA-06 lista. A tela de feedback e os eventos da ficha da prática nasceram aqui.*

*Testes*
- [x] **F4.16** Testes de componente nas telas de onboarding e check-in. *Era o segundo `F4.14` do plano, duplicando o número da tela da prática. Foram estes testes que acharam o ONB-03 inexistente e a escala errada do ONB-02.*
- [ ] **F4.15** Roteiro de teste manual no Android: jornada da Ana (T01) do começo ao fim. *O roteiro está escrito em [teste-manual-android.md](teste-manual-android.md); **falta o Leonardo rodar no aparelho**.*

**Entregáveis:** app rodando no navegador e instalado num Android de teste.

**Critérios de saída**

- Jornada do T01 completa no navegador e no Android: cadastro → onboarding → check-in → recomendação → prática → feedback → Home muda. *No navegador: coberta por testes automatizados de ponta a ponta. **No Android: pendente** — o projeto está gerado, falta rodar no aparelho ([teste-manual-android.md](teste-manual-android.md)).*
- Yoga Nidra continua tocando por 20 minutos com a tela bloqueada no Android, com controles na tela de bloqueio. ***Impossível enquanto o vídeo for YouTube*** (P-03): os Termos deles reservam isso ao Premium. Ver [audio-em-segundo-plano.md](audio-em-segundo-plano.md).

**Fora desta fase:** abas Aprender, Ayurveda e Eu completas (Fase 5); build de iOS (Fase 7); layout de desktop (Fase 5).

---

### Fase 5 · App completo

**Status:** Não iniciada

**Objetivo:** completar todas as áreas do app e a versão web para computador.

**Requisitos:** EDU-01 a EDU-04, AYV-01 a AYV-04, COZ-01 a COZ-03, EU-01, EU-03 a EU-06, NOT-01.

**Antes de começar:** decidir se "Minhas anotações" entra (P-06). *Decidido em 24/12/2026: entra — veja a seção 11.*

**Tarefas**

- [x] **F5.1** Aprender: trilhas, aula, progresso, "Continue estudando", formações como trilhas longas: EDU-01 a EDU-04. *Antecipada da Fase 5 (seção 12).* Inclui "Aprenda hoje" (EDU-05) e a dica do dia (EDU-06).
- [x] **F5.1b** Cadastro de curso e aula no painel pelos professores (o que alimenta o EDU-01 a EDU-04).
- [x] **F5.1c** Assistir dentro do app: player próprio, retomada de onde parou, progresso salvo sozinho, conclusão a 90% e "Continuar assistindo": EDU-07, mais o PRA-03 do lado do Praticar. *Antecipada da Fase 5 e, em parte, da Fase 4 (seção 12).* O Praticar ganhou player e retomada; **concluir prática fica no F4.13**, com o feedback pós-prática.
- [x] **F5.2** Ayurveda: Meu Ayurveda, check-in semanal e refazer questionário: AYV-01, AYV-02 e AYV-04. *O AYV-03 saiu daqui e virou o F5.2a.* O check-in semanal deu fonte de dado aos cinco sinais do Bloco 4 que nenhuma pergunta do app acionava — e pitta deixou de ser inalcançável.
- [x] **F5.2a** Ayurveda hoje: orientação do dia e dica do dia, com "Entenda por quê": AYV-03. *Antecipada da Fase 5 (seção 12).*
- [x] **F5.3** Cozinha: lista com filtros e receita com os dois blocos: COZ-01 e COZ-02. *Antecipada da Fase 5 (seção 12).*
- [x] **F5.3b** Salvar receita e listar em Eu: COZ-03.
- [x] **F5.3c** Alergias no perfil, ligadas ao filtro da Cozinha. Fecha a metade do **ONB-06** que faltava e cumpre o COZ-01.
- [x] **F5.3d** Categorias e objetivos de receita no banco, com CRUD no painel: COZ-04.
- [x] **F5.4** Eu: progresso, revisão de objetivo, perfil e preferências, configurações: EU-01, EU-03, EU-04, EU-06.
- [x] **F5.5** Privacidade: API e telas para baixar meus dados, apagar dados de saúde e excluir conta: EU-05.
- [ ] **F5.6** Lembretes locais no horário habitual: NOT-01. *Código, tela de Configurações e testes prontos; fica aberta até o **T02** do [roteiro manual](teste-manual-android.md) rodar no aparelho — notificação com o app fechado não tem como ser verificada daqui.*
- [x] **F5.7** Versão web para computador: layout responsivo para telas grandes (conteúdo centralizado ou em duas colunas), sem quebrar o celular.
- [x] **F5.8** Acessibilidade básica: tamanho de fonte do sistema respeitado, contraste, rótulos para leitor de tela.
- [ ] **F5.9** Revisão de todos os textos do app pelos professores master, seguindo a seção 9. *O material está pronto em [textos-do-app.md](textos-do-app.md), gerado por `node scripts/extrair-textos.mjs`: 514 frases em 50 telas, com a coluna de pontos de atenção. A tarefa fecha com o retorno dos masters.*

**Entregáveis:** app com as 5 áreas completas; site web usável no computador.

**Critérios de saída**

- Todas as áreas navegáveis com conteúdo real aprovado.
- Baixar dados, apagar dados de saúde e excluir conta funcionando de ponta a ponta.
- Textos revisados pelos masters.

**Fora desta fase:** "Minha jornada" com frases de observação (EU-02, Fase 6); pagamento; login social.

---

### Fase 6 · Aprendizado e métricas

**Status:** Concluída

**Objetivo:** fazer o sistema aprender com o uso real, devagar, e dar à equipe as métricas para validar o produto.

**Requisitos:** MOT-20, EU-02, ADM-09.

**Tarefas**

- [x] **F6.1** Aprendizado no motor: preferência observada a partir do histórico, com ocorrências mínimas, recência, efeito máximo e regras de proteção de APR-001 a APR-008: MOT-20.
- [x] **F6.2** Um teste por regra APR, com o ID no nome.
- [x] **F6.3** API: montar o histórico recente de cada aluno a partir dos eventos e enviar ao motor.
- [x] **F6.4** Minha jornada: frases de observação geradas a partir dos dados, com linguagem da seção 9: EU-02.
- [x] **F6.5** Métricas no painel: as 8 métricas da seção 1, agregadas; professor vê só as dos próprios conteúdos: ADM-09.
- [x] **F6.6** Simulador: gera 3 semanas de uso sintético e mostra como as recomendações mudam.

**Entregáveis:** motor com aprendizado; painel de métricas; simulador.

**Critérios de saída**

- A simulação de 3 semanas da Ana reproduz o storytelling: prioridade maior para 20 min, noite e Hatha/Yoga Nidra, e a descoberta continua aparecendo.
- Um evento isolado nunca muda a recomendação (teste).
- As 8 métricas aparecem no painel.

**Fora desta fase:** modelos preditivos, IA, ajuste automático de pesos.

---

### Fase 6.5 · Unificação da Gestão no App

**Status:** Concluída (27 e 28/12/2026)

**Objetivo:** acabar com o painel separado. Professor, master e admin passam a
trabalhar dentro do próprio `apps/app`, no celular, com a mesma identidade
visual dos alunos e um login só.

**Por que agora:** o `apps/admin` é um segundo endereço que só abre no
computador, com paleta própria que já divergiu da do app, sem renovação de
token e com a sessão em `localStorage` em vez do cofre. Entrar na Fase 7 com
isso significaria publicar dois produtos, pedir ao professor que catalogue de
casa e levar ao beta uma interface que não se parece com o app.

**Requisitos:** ADM-01 a ADM-10 (os mesmos; muda onde moram, não o que fazem).

**Decisões de 26/12/2026** (seção 12): área fora das abas em `/gestao`;
componentes Ionic; Modo Aluno com onboarding de verdade; `ADM-08` confortável
no computador e apenas utilizável no celular; `apps/admin` apagado na etapa 6;
menção a PrimeVue removida da seção 4.2.

**Tarefas**

*Etapa 1 — Login único*

- [x] **F6.5.1** A recusa `ContaDeEquipe` sai do app: quem tem papel diferente de `ALUNO` entra e é levado a `/gestao`. ADM-01 passa a significar "área de gestão", não "painel separado".
- [x] **F6.5.2** Alternar entre Área do Professor e Modo Aluno, com a escolha guardada no aparelho; o Modo Aluno usa o onboarding de verdade, sem dados de demonstração.

*Etapa 2 — Camada de serviços*

- [x] **F6.5.3** Os serviços do painel passam para o app sobre o `api.ts` dele, ganhando renovação de token e sessão no cofre.

*Etapa 3 — Identidade visual*

- [x] **F6.5.4** Os tokens próprios do painel (`--azul`, `--fundo`, `--texto`) morrem; a gestão usa `--life-*` e a tipografia do app.
- [x] **F6.5.5** Componentes Ionic de gestão (campo, seção de formulário, cartão de lista, cabeçalho) sobre a identidade do app.

*Etapa 4 — Listas e fila*

- [x] **F6.5.6** As sete listas viram cartões no celular e voltam a tabela a partir de 1024px: práticas, trilhas, cursos, receitas, orientações, alunos e cozinha.
- [x] **F6.5.7** Fila de revisão com aprovar e devolver pelo celular: ADM-06.

*Etapa 5 — Fichas*

- [x] **F6.5.8** Ficha da prática no celular, com a estrutura em blocos e as tags de segurança: ADM-02, ADM-03.
- [x] **F6.5.9** Fichas de trilha e de curso: ADM-05.
- [x] **F6.5.10** Fichas de receita e de orientação ayurvédica: ADM-07.

*Etapa 6 — Métricas, configuração e desligamento*

- [x] **F6.5.11** Métricas no app, com o piso de agregação intacto: ADM-09.
- [x] **F6.5.12** Editor de pesos e taxonomia da Cozinha: ADM-08, COZ-04.
- [x] **F6.5.13** `apps/admin` é apagado num commit só; seções 4.1 e 4.2 reescritas (sai o terceiro app, sai a menção a PrimeVue); F7.5 passa a falar de um endereço, não dois.

**Entregáveis:** área de gestão dentro do app, utilizável no celular; um app a
menos no repositório.

**Critérios de saída**

- Um professor cria, edita e manda à revisão uma prática inteira **pelo celular**, sem abrir o computador.
- Um master aprova e devolve pela fila, no celular.
- Quem é professor entra pela mesma tela de login do aluno e alterna para o Modo Aluno sem sair da conta.
- Nenhuma tela da gestão usa cor fora da paleta `--life-*`.
- `apps/admin` não existe mais, e `npm run build` passa sem ele.
- As regras de privacidade continuam de pé: nenhum dado de saúde individual em tela de gestão (ADM-10, PRIV-02).

**Fora desta fase:** requisito novo de painel. É mudança de lugar e de forma,
não de função.

---

### Fase 7 · Beta fechado

**Status:** Não iniciada

**Objetivo:** colocar o LIFE nas mãos de usuários reais, em ambiente de produção, com as pendências legais e de segurança resolvidas.

**Requisitos:** AUTH-05, AUTH-06, MOT-13 e MOT-14 (com as listas reais).

**Antes de começar:** P-01, P-02, P-04, P-05 e P-07 resolvidas.

**Tarefas**

*Pendências*
- [ ] **F7.1** Idade mínima e fluxo de menores: AUTH-05, AUTH-06 (P-01).
- [ ] **F7.2** Carregar a lista de sinais de alerta e os limites de persistência na configuração do motor (P-02).
- [ ] **F7.3** Publicar a política de privacidade revisada pelo advogado (P-05).

*Produção*
- [ ] **F7.4** Hospedagem da API e do banco, com backup diário (P-04).
- [ ] **F7.5** Publicar o app web com domínio próprio e HTTPS. É **um** endereço: a gestão vive dentro dele, em `/gestao` (Fase 6.5).
- [ ] **F7.6** Provedor de e-mail real para verificação e recuperação de senha.
- [ ] **F7.7** Monitoramento de erros, com remoção de dados de saúde dos relatórios.
- [ ] **F7.8** Revisão de segurança: dependências, limites de tentativa, permissões por papel, segredos fora do código.

*Lojas*
- [ ] **F7.9** Conta de desenvolvedor Google Play; build Android; teste interno.
- [ ] **F7.10** Conta Apple Developer; build iOS (Mac ou serviço na nuvem, como Codemagic); TestFlight.
- [ ] **F7.11** Formulários de privacidade das lojas (Google "Segurança dos dados" e Apple "Privacidade do app").

*Beta*
- [ ] **F7.12** Convidar o grupo de beta e acompanhar as métricas por 4 semanas.
- [ ] **F7.13** Ajustar pesos pelo painel com base nos dados, registrando cada versão.
- [ ] **F7.14** Registrar os aprendizados e os pedidos de mudança para o LIFE 1.1.

**Entregáveis:** LIFE em produção; app em teste fechado nas duas lojas; relatório do beta.

**Critérios de saída**

- Pendências P-01 a P-07 fechadas.
- App disponível no teste interno do Google Play e no TestFlight.
- Grupo de beta usando o app, com métricas coletadas por 4 semanas.

**Fora desta fase:** lançamento público, mensalidade, login social (entram como pedidos de mudança para depois do beta).

---

## 8. Critérios de aceite do motor (resumo da aba 13)

| Caso | Entrada | Resultado esperado |
|---|---|---|
| **T01 — Ana, 47, básica** | Hipertensão controlada; estresse 5, sono 2, energia 2, corpo rígido, 20h15, 20 min | Principal: Hatha suave com respiração; alternativa: Yoga Nidra; retenção respiratória e invertida fora da recomendação automática; explicação menciona estresse, energia e rigidez |
| **T02 — Ricardo, 38, avançado** | Dor cervical, energia alta, preferência por invertidas | Conteúdos com carga cervical alta fora da recomendação automática; oferece prática dinâmica compatível; objetivo de força preservado; conteúdos continuam acessíveis na biblioteca |
| **T03 — Helena, 52, iniciante** | Força + sono + interesse em Ayurveda ao longo de semanas | Planejamento semanal; progressão na trilha; Home muda após a prática; profundidade da explicação adaptada ao nível |

---

## 9. Regras de linguagem (valem para todo texto do app)

- Nunca afirmar causa: "você relatou menos estresse", e não "esta prática reduziu seu estresse".
- Nunca dizer que uma prática é proibida: ela fica "fora das sugestões de hoje".
- Ayurveda sempre identificado como leitura tradicional, sem certeza e sem porcentagens.
- Separar "Nutrição & Fisiologia" de "Visão Ayurvédica".
- Lembrar que o app não substitui avaliação médica nos pontos de saúde.

---

## 10. Definição de pronto

Um requisito está pronto quando:

- [ ] todos os critérios de aceite passam;
- [ ] tem teste automatizado (obrigatório no motor e nas regras de segurança);
- [ ] funciona no navegador e no Android (itens do app);
- [ ] nenhum dado de saúde aparece em log;
- [ ] os textos seguem a seção 9;
- [ ] o commit cita o ID do requisito;
- [ ] este documento e o `decisoes.md` estão atualizados, se algo mudou.

---

## 11. Pendências que bloqueiam requisitos

| ID | Pendência | Bloqueia | Até |
|---|---|---|---|
| P-01 | Idade mínima exata e regras para menores | AUTH-05, AUTH-06 | Fase 7 |
| P-02 | Lista de sinais de alerta e limites de persistência (masters + profissional de saúde) | MOT-13, MOT-14 | Fase 7 (o mecanismo é feito na Fase 1) |
| P-03 | Provedor de vídeo e áudio | ADM-04, PRA-03, PRA-04 | **Decidido em 01/10:** começar com **YouTube** (vídeos não listados), por escolha de Leonardo; Mux quando sair do começo ([decisoes.md](decisoes.md)). **Consequência:** o PRA-04 (áudio com a tela bloqueada) fica impossível enquanto for YouTube — os Termos deles reservam isso ao Premium |
| P-04 | Hospedagem da API e do banco | Fase 7 | **Parcial:** API e banco no Render para demonstração, descritos em [hospedagem.md](hospedagem.md) e no `render.yaml`. A hospedagem de produção, com banco pago e backup diário, continua na Fase 7 (F7.4) |
| P-05 | Revisão jurídica da política de privacidade | Publicação | Fase 7 |
| P-06 | "Minhas anotações" (aparece nas telas, mas não nos documentos): entra ou não? | — | **Decidida em 24/12/2026 por Leonardo: entra.** A política de privacidade já publicada prometia guardar "textos que você escreve em Minhas anotações", e o app não tinha onde escrever. Entregue na Fase 5: tela em `Eu`, rotas `/eu/anotacoes`, exportação no EU-05 e exclusão junto da conta (AUTH-07) |
| P-07 | Catálogo mínimo para o beta: quantos conteúdos, trilhas e receitas (definido pelos professores) | Fase 7 | Fim da Fase 3 |
| P-08 | Cadastro de receita e de conteúdo de cozinha no painel: hoje receita só entra pelo seed, então a equipe não publica nenhuma sozinha | COZ-01, COZ-02 na prática | **Resolvida em 23/12/2026** pelo F3.7: receita e orientação ayurvédica têm ficha própria no painel, com o fluxo de aprovação do ADM-06 |

---

## 12. Pedidos de mudança

Toda ideia nova entra aqui antes de virar código.

| Data | Pedido | Impacto | Decisão |
|---|---|---|---|
| 29/12/2026 | **O bônus de continuidade de trilha anula o critério de tempo do MOT-03.** Leonardo fez check-in bem em tudo, com 60 minutos, e recebeu uma prática de 20. A auditoria mostrou que a prática de 45 min tinha score **base maior** (67,57 contra 65,36) e perdeu por 1,59 ponto, porque a de 20 min recebeu `PER-008 +10` de continuidade, que cancelou exatamente o `MOT-03 −10` da penalidade de tempo. Não é um peso dominando outro: `modificadores.continuidade` vale 10 e `tempo.penalidadeMaxima` vale 15, e `15 × (40/60) = 10` — **os dois se anulam por coincidência numérica**, e o tempo some da decisão. Agravante: `ehProximaDaTrilha` devolve `true` para `ordemTrilha === 1` quando não há histórico, então **toda primeira aula de trilha ganha os +10**, inclusive para quem nunca praticou | **Médio.** Em 6 de 9 cenários simulados contra o catálogo de dev o motor devolvia prática curta demais — todos os casos em que sobrava bastante tempo. Os 3 que acertavam eram justamente aqueles em que a sobra era pequena. O número vem da **Matriz Técnica 1.1**, então mexer nele rompe a rastreabilidade que a `EngineConfig` promete, e por isso entra aqui antes do código | **Aprovado** por Leonardo em 29/12, **pendente de validação do Marcos**, por ser valor da Matriz. Mexe em **um número só**: `tempo.penalidadeMaxima` de **15 para 22**. O limiar não é arbitrário — para o tempo superar a continuidade quando metade do tempo reservado seria desperdiçada, é preciso `penalidadeMaxima × 0,5 > 10`, ou seja, **acima de 20**; 22 é o menor valor redondo que serve, e segue **abaixo do peso do estado do dia (30)**, de modo que o tempo continua preferência e não veto, como o MOT-03 exige. **Descartado:** baixar `continuidade` de 10 para 7, que resolvia os mesmos cenários mas fazia a **aula 2** de uma trilha aparecer antes da **aula 1** para quem nunca praticou — pior que o defeito original. **Quatro achados que a calibração não resolve e seguem em aberto**, mantidos aqui por decisão do Leonardo em 29/12 para tratar depois: (a) o catálogo de dev tem 10 das 29 práticas com 20 min e só duas longas abaixo do nível técnico 3, então quem tem experiência `básico` e uma hora livre tem duas opções de verdade — é trabalho de conteúdo; (b) **25 das 29 práticas têm `cargaCervical: 0`**, uma tem 2 e uma tem 3, de modo que SEG-001 e SEG-002 praticamente não têm o que filtrar em dev — as regras estão certas, faltam dados; (c) as suítes e2e rodam contra o banco de dev e deixam conteúdo de teste (`MET-B-…`, `PRAT-100 "teste"`) que entra no ranking real; (d) **`ehProximaDaTrilha` devolve `true` para `ordemTrilha === 1` quando não há histórico**, então toda primeira aula de trilha leva os +10 de continuidade mesmo para quem nunca praticou — com `penalidadeMaxima: 22` o tempo já vence esse bônus, então o sintoma sumiu, mas a regra continua premiando uma continuidade que não existe, e isso aparecerá de novo em qualquer desempate apertado |
| 29/12/2026 | **O bônus de continuidade de trilha vai para quem nunca praticou.** `ehProximaDaTrilha` devolve `true` para `ordemTrilha === 1` quando não há nenhuma conclusão daquela trilha no histórico, então a primeira aula de toda trilha leva os +10 do PER-008 mesmo para quem acabou de entrar no app. Era agravante do defeito do MOT-03 e sobreviveu à calibração: na bateria de 29/12, contra o catálogo limpo do seed, **ele aparece em 13 dos 16 cenários de 60 minutos** e é o único responsável por eles continuarem errados. No caso mais claro — pessoa experiente, bem em tudo, 60 minutos reservados —, o ranking fica `59,16` para a prática de 20 min (base 63,86 − 14,7 de MOT-03 **+ 10 de PER-008**) contra `58,21` para o Ashtanga de 60 min, que não leva modificador nenhum, dura exatamente o tempo reservado e está dentro do nível que a experiência abre. **Margem de 0,95 ponto**, inteiramente criada pelo bônus: sem ele, o Ashtanga vence por 9 | **Médio.** Continuidade é dar seguimento ao que se começou, e quem nunca fez uma aula da trilha não tem o que continuar — o bônus está premiando um fato que não existe. Enquanto ele vigorar, qualquer desempate apertado entre uma prática curta de trilha e uma do tamanho do tempo reservado vai para a curta, e nenhuma calibração de peso resolve isso sem estragar outra coisa | **Aprovado** por Leonardo em 29/12, **pendente de validação do Marcos**. `ehProximaDaTrilha` passa a devolver `false` quando não há conclusão nenhuma da trilha: o PER-008 volta a significar só o que o nome diz. **Risco conhecido e medido antes de programar:** sem o bônus, nada no motor garante que a **aula 1** apareça antes da **aula 2** para quem nunca praticou — a ordem passa a sair do score base, e não há pré-requisito de ordem na prática do dia (o `aprenda-hoje` tem o seu, mas é da etapa 7, das aulas). Foi por esse mesmo efeito que a alternativa de baixar `continuidade` de 10 para 7 foi descartada de manhã. A medição com a correção aplicada está na linha do progresso de 29/12  **O risco se confirmou na medição, e foi tratado no mesmo commit:** tirado o bônus, a **aula 2** (base 67,86) passou à frente da **aula 1** (66,86 − 7,3 de MOT-03) em 14 dos 16 cenários de 30 minutos, e quem nunca praticou passava a receber a segunda aula de uma trilha como prática do dia. Ficou claro que o PER-008 fazia **dois trabalhos**: premiar continuidade e, sem que isso estivesse escrito em lugar nenhum, segurar a ordem de entrada na trilha. Cada um ganhou o seu lugar — o modificador premia continuidade, e um filtro novo nas etapas 2 e 3 guarda a ordem: **uma aula de trilha cuja ordem pula o ponto em que a pessoa parou sai do ranking**, com exclusão registrada na auditoria (`PER-008`). Não é regra inventada: é a mesma que a **etapa 7 já aplica às aulas** no `aprenda-hoje`, com a mesma conta de "onde parou" (a maior ordem concluída, com as entradas sem ordem fora da conta). **Alternativa descartada:** transformar o bônus em penalidade para quem pula a ordem, o que deixaria a aula 2 recomendável para quem nunca começou a trilha, dependendo só de quanto a penalidade pesasse. Como isto é filtro e não preferência, **Marcos precisa confirmar**: uma prática deixa de ser oferecida, e não apenas de ser preferida. |
| 29/12/2026 | **Consertado o MOT-03, o APR-001 ficou sem função.** A aba 06 manda o APR-001 empurrar as práticas "de 20 a 30 min" que a pessoa vem concluindo, e essa faixa estava escrita em código. Acontece que **é a mesma faixa que a penalidade de tempo do MOT-03 já favorece**: as duas regras diziam a mesma coisa. Medindo a regra isolada na simulação de três semanas, em cinco durações de check-in, o APR-001 só mudava alguma escolha num cenário — a Ana com 60 minutos —, que é exatamente aquele em que o MOT-03 estava anulado pelo bônus de continuidade. Ou seja: **a única utilidade observável do APR-001 era corrigir o sintoma do defeito que a calibração acabou de consertar** | **Médio.** Uma das oito regras de aprendizado da aba 06 viraria letra morta, e o critério de saída da Fase 6 (F6.6) passaria a medir zero contra zero. Pior: a faixa fixa também deixava sem empurrão **quem forma hábito fora dela** — quem conclui sempre 50 minutos nunca recebia nada do APR-001, justamente quem tem mais história para o motor ler | **Aprovado** por Leonardo em 29/12, **pendente de validação do Marcos**, junto da calibração. Os papéis passam a ser distintos: o **MOT-03 cuida do tempo de hoje**, o **APR-001 cuida do hábito**. A faixa deixa de ser fixa e passa a ser lida do histórico — **do primeiro ao terceiro quartil das durações concluídas**, mais uma folga de 5 minutos de cada lado (`aprendizado.toleranciaDaFaixa`, nova na `EngineConfig`). Quartis, e não o menor e o maior: uma prática de 10 minutos numa semana de 30 é exceção e não pode arrastar a faixa inteira. A folga evita que quem conclui sempre 25 fique sem empurrão numa de 30. **O painel não edita a seção `aprendizado`**, então o campo novo não mexe no `PesosDoMotorDto`. **Consequências nos testes, todas registradas no código:** (a) os seis testes antigos do APR-001 continuam passando sem mudança, porque com histórico de 25 min a faixa calculada dá 20 a 30 — a mesma de antes; (b) o cenário do F6.6 passa de 60 para **30 minutos**, porque com 60 a penalidade de tempo decide sozinha e o aprendizado inteiro fica sem efeito observável — 30 e 35 foram as durações, entre 20 e 60, que deixam a primeira semana igual e a terceira diferente; (c) **saiu** o teste "APR-001 tira as práticas curtas demais do caminho da Ana", que media um efeito colateral da faixa fixa e passou a comparar zero com zero — a prova do APR-001 mora agora em `aprendizado.spec.ts`, com três casos novos, inclusive um histórico de práticas longas que a faixa fixa nunca alcançava. **Achado sobre o simulador, que fica em aberto:** ele assume que toda prática de 45 minutos ou mais é interrompida, então uma pessoa bem disposta com uma hora livre nunca conclui nada nele — o que torna o simulador cego para o hábito de quem pratica longo |
| 27/12/2026 | **A tela do passo 1 oferece 12 objetivos e o ONB-01 lista 7.** Os cinco a mais são `flexibilidade`, `respiracao`, `disposicao`, `pratica` e `meditacao` separado de `filosofia`/`ayurveda`. O limite de escolha (1 principal + até 2 secundários) **não é o problema e fica como está** — ele vem do ONB-01 e a API já o aplica com `@ArrayMaxSize(2)` | **Baixo hoje, a confirmar.** O objetivo escolhido alimenta o "Para você" da aba Praticar e a etapa 7 do motor; um vocabulário maior que o da Matriz pode deixar objetivo sem conteúdo que o case. Já há registro de 24/12 de que os vocabulários de tema e objetivo só coincidem em `ayurveda` e `filosofia` | **Anotado** por Leonardo em 27/12 para revisão posterior, sem travar nada agora: ou o ONB-01 passa a listar os 12, ou a tela volta aos 7. Precisa da confirmação do Marcos sobre qual lista é a verdadeira |
| 26/12/2026 | **Acabar com o painel separado: professor, master e admin passam a trabalhar dentro do próprio `apps/app`, mobile-first.** Login único na tela do app; quem tem papel diferente de `ALUNO` cai na Área do Professor, com uma opção de menu para alternar com o Modo Aluno; mesma paleta `--life-*`, mesma tipografia e mesma linguagem visual dos alunos; e **tudo utilizável no celular** — fichas, listas, fila de revisão, métricas e editor de config — aproveitando o layout largo que já existe a partir de 1024px | **Alto.** São 7.094 linhas em `apps/admin`: 17 telas, 10 serviços, 22 rotas e 5 arquivos de teste, contra 18.913 linhas e 41 telas no app. Muda o **ADM-01**, que hoje diz "login do painel" e no código é uma **recusa explícita**: `conta.ts` lança `ContaDeEquipe` e barra professor no app do aluno — é essa recusa que cai. Muda a **seção 4.1** (um app a menos) e a **4.2** (que ainda promete PrimeVue no painel, coisa que nunca existiu). Muda o **F7.5**, que fala em publicar "o app web e o painel" como dois endereços. **A API não muda**: o `PapeisGuard` lê o papel do banco a cada pedido e só os controllers do painel o exigem, então o Modo Aluno já funciona do lado do servidor. O trabalho de celular concentra-se em **7 `<table>`** (conteúdos, trilhas, cursos, receitas, orientações, alunos, cozinha e pesos) e na **ficha de prática, de 809 linhas**. Não há upload de arquivo em lugar nenhum — imagem é URL —, então o seletor de arquivos do celular não entra na conta | **Aprovado** por Leonardo em 26/12, com as sete decisões: (1) a área de gestão fica **fora das abas**, em `/gestao`, com navegação própria — uma sétima aba que o aluno nunca vê piora a barra para todo mundo, e gestão tem profundidade que a barra não serve; (2) refeita com **componentes Ionic**, não Vue puro — sem isso a área do professor parece um site dentro do app; (3) o **Modo Aluno exige onboarding de verdade**, sem dados de demonstração — professor que vê o app com dado falso não está vendo o app; (4) o editor de pesos (ADM-08) **funciona no celular e é confortável no computador**, única exceção ao mobile-first, por ser tabela de pesos de uso raro e só de admin; (5) `apps/admin` é **apagado na Etapa 6, num commit só** — código morto que ainda compila atrai edição por engano, e o git guarda a história; (6) vira **fase própria entre a 6 e a 7**, a **Fase 6.5 · Unificação da Gestão no App**; (7) a menção a **PrimeVue sai da seção 4.2**. Levantamento de 26/12 com três achados que o pedido não previa: (a) **a paleta do painel já divergiu**, apesar de o `style.css` dele afirmar que é a mesma — o fundo é `#f2f7f9` (azul frio) contra `#f7f4ee` (creme) do app, o verde é `#35705f` contra `#4a6250`, e não há nem a serifada Playfair Display nem os raios `--life-raio`; (b) **o painel nunca renova o token** — só o app tem `/auth/refresh` —, então quem cataloga é posto para fora quando o access token vence, e a migração conserta isso de graça; (c) **a sessão do painel vive em `localStorage`**, enquanto o app guarda o token no cofre do sistema desde o F4.3 — migrar leva a equipe para o cofre também. Plano de migração e decisões em aberto apresentados a Leonardo em 26/12 |
| 26/12/2026 | **A aba 06 da Matriz manda APR-003 e APR-004 lerem um evento de "Troca", e o app nunca emitiu `TROCADA`.** O enum e o DTO aceitam o tipo desde a F2.18, mas nenhuma tela o envia — e uma troca, sozinha, também não diria *para onde* a pessoa queria ir | **Médio.** Sem fonte de sinal, duas das oito regras de aprendizado ficariam escritas e mortas, e o critério de saída da Fase 6 não fecharia | **Aprovado** por Leonardo em 26/12: a direção vem do `intensidadePercebida` do feedback pós-prática (PRA-05), que já é coletado desde a F4.13 — `leve-demais` pede algo mais ativo (APR-003), `pesada-demais` pede algo mais tranquilo (APR-004). As duas direções são exclusivas e vence a maioria; empate não move nada. **Consequência:** o botão de trocar a prática continua não existindo no app, e o tipo `TROCADA` segue sem emissor — se ele nascer na Fase 7, as duas regras passam a ter duas fontes e isso precisa ser reconciliado |
| 24/12/2026 | **As etapas 7, 8 e 9 do motor e a camada de jornada estavam marcadas prontas e não tinham um só chamador.** O `hoje.service.ts` chamava `recomendarDia(contexto, conteudos, { agora, config })` — sem `acervo` —, e cada etapa que não recebe o seu acervo simplesmente não acontece. F1.14 e F1.16 estavam `[x]` desde a Fase 1 | **Alto.** São três dos seis cards do HOME-04 e a camada inteira de jornada (JOR-001 a JOR-006): aula do dia, orientação ayurvédica e receitas nunca chegaram à Home, e o `/hoje` devolvia os campos vazios sem erro nenhum | **Corrigido em 24/12 no F4.8:** nasce `hoje/acervo.ts`, que monta `AcervoDoDia` do banco (aulas não concluídas, orientações ativas e aprovadas, receitas aprovadas com alérgeno normalizado) e passa ao motor. Coberto por cinco testes de unidade sem banco e três e2e. **Parte do acervo não existe no banco** e degrada em silêncio: `AulaDoAcervo.trilhaId`/`.praticaRelacionadaId`, `OrientacaoDoAcervo.sinais`, `ReceitaDoAcervo.digestao`/`.doshas`. Está anotado no código, campo por campo |
| 24/12/2026 | **Aposentar o sorteio da aba Ayurveda e usar a etapa 8 do motor (MOT-16)**, para não haver duas regras concorrentes escolhendo a orientação do dia | **Médio.** O `ayurveda.service.ts` sorteava por semente `userId:dia`; o MOT-16 escolhe por sinais do check-in com contagem de confiança | **Aprovado** por Leonardo em 24/12 e **feito na revisão da fase**, depois de a revisão final mostrar o efeito: o cartão "Ayurveda hoje" da Home leva à orientação da etapa 8, e a aba abria outra — **duas leituras diferentes do mesmo dia, com a mesma frase**. A aba passa a usar o que a etapa 8 decide. O sorteio não foi apagado: ele é o chão de quem ainda não fez o check-in do dia e de quando os sinais não chegam ao mínimo (AYU-002), porque calar junto deixaria a aba vazia, que é o que o AYV-03 não quer. O achado que travava a decisão — a coluna `sinais` não existe, então o desempate do `melhorPara` é o `id` — **continua de pé e é inofensivo aqui**: quem escolhe o dia é a contagem de sinais, e o desempate só decide entre duas orientações do mesmo dosha. A coluna `sinais` fica para a Fase 5, junto do resto do F5.2 |
| 24/12/2026 | **O `concluiuHoje` do `eventos.service.ts` não tinha chamador**, e por isso o CTX-004/HOME-05 — "a Home muda depois que a pessoa pratica" — nunca acontecia. O `ResultadoDia` também não tinha campo nenhum para o HOME-06 ("Explore algo novo"): a `fatiaDeDescoberta` empurra o score de quem a pessoa nunca praticou, mas isso se dissolve no ranking, e nada dizia *qual* item era o de descobrir | **Médio.** Dois dos seis requisitos da Home sem fonte de dados | **Aprovado** por Leonardo em 24/12 fazer agora, em vez de empurrar para a Fase 6. O `ResultadoDia` ganhou `descoberta` e `jaPraticouHoje`. O `jaPraticouHoje` sai do próprio `historico` e não de um campo novo no contexto: a informação já estava lá, e duplicá-la deixaria as duas podendo divergir. Achado de tabela: o motivo do modificador de repetição dizia "Você praticou isto ontem" para quem praticou de manhã e abriu a Home à tarde — a faixa pega 0 e 1 dia |
| 24/12/2026 | **A revisão final da Fase 4 achou quatro coisas marcadas prontas que não aconteciam**: (a) o **HOME-05** e o **CHK-02** só rodavam no `onMounted`, e a Home é página de aba que o Ionic mantém montada — quem praticava, respondia a pergunta de contexto ou atravessava a meia-noite via a tela de antes; (b) o token de quem já tinha sessão salva **não era migrado** para o cofre, e o app abria logado com todo pedido voltando 401; (c) o motor comparava o histórico com o **relógio do processo**, então o aluno em BRT que praticou às 21h lia "você praticou isto ontem" na manhã seguinte; (d) a semente do **HOME-06** nunca era passada em produção, e a base inteira recebia a mesma descoberta | **Alto.** São quatro requisitos com `[x]` e sem efeito, e dois deles (b e c) aparecem como defeito para quem usa | **Corrigidos em 24/12, na passada de conserto da revisão**, cada um com teste que falhou antes de passar: `onIonViewWillEnter` na Home, migração do token legado, `recomendarDia` recebendo o `dia` do aparelho e a semente por pessoa. Junto saíram dois consertos de tela (o card da Cozinha não mostra mais "0 receitas"; o do Ayurveda se identifica como leitura tradicional, seção 9) e a idempotência do evento `CONCLUIDA`, que contava dobrado quem concluía duas vezes |
| 24/12/2026 | **Três testes e2e do HOME-04 não testavam nada**, e o portão da suíte **escondia 21 testes**: os workers do vitest subiam dezoito aplicações Nest em paralelo, passavam das 100 conexões do Postgres, e o worker que recebia o "too many connections" morria inteiro — os testes dele **sumiam da contagem em vez de falhar** | **Alto.** Um portão que fecha verde com 280 de 301 não é portão. Os três testes, além disso, contavam com o seed de desenvolvimento (que a CI não roda) ou tinham o corpo inteiro dentro de um `if` que nunca era verdadeiro | **Corrigido em 24/12:** a suíte do HOME-04 semeia o próprio acervo (curso, aulas, receita e orientação) e assere sem `if`; os e2e rodam seis arquivos por vez. **Achado que fica:** a etapa 7 casa o tema do curso com o objetivo do cadastro, e os dois vocabulários só coincidem em `ayurveda` e `filosofia` — na prática o card "Aprenda hoje" **só aparece para quem escolheu um desses dois objetivos**. Dar aos dois campos um vocabulário comum é assunto de fase futura |
| 24/12/2026 | **O token de sessão ficava em armazenamento comum** (`@capacitor/preferences`), e o F4.3 pede cofre do sistema. **E o consentimento de saúde (ONB-03) nunca existiu:** `aceiteSaude` era `respostas.saude !== null`, ou seja, **marcar uma condição valia como consentir** | **Alto nos dois.** O token em `Preferences` é legível por qualquer app com acesso ao armazenamento do aplicativo em aparelho com root; e consentir dado sensível por dedução não é consentimento — a pergunta era a própria resposta | **Corrigido em 24/12:** o token vai para `@aparajita/capacitor-secure-storage` (linha 8; a 9 exige Capacitor 9) e só ele — nome, e-mail e papel seguem em `Preferences`, que não são segredo. O ONB-03 ganhou tela própria, com a caixa desmarcada, Continuar desligado até marcar, e um "Pular" que registra a recusa e avisa, antes, que as recomendações ficam mais conservadoras (MOT-12). Pular o consentimento não pula o onboarding: as etapas 4, 5 e 6 não têm nada de saúde |
| 23/12/2026 | **O `EngineConfig` nunca existiu no banco.** O F2.2 estava marcado pronto, mas não havia tabela de configuração, nem linha no seed, nem chamada de `recomendarDia` com `config`: o motor rodava sempre com a `CONFIG_V1` escrita em código, e `Recommendation.versaoConfig` gravava a constante `"v1"` em toda recomendação. O `lerConfig` da Fase 1 não tinha um só chamador em produção | **Médio.** Sem isso o ADM-08 não tem onde gravar, e o histórico de versões seria decorativo: trocar um peso não mudaria nada no `/hoje`, e a recomendação continuaria dizendo que usou a v1 | **Corrigido em 23/12 no F3.11**, com a tabela `EngineConfigVersion` (uma só vigente, garantida por índice parcial), a v1 semeada, e o `/hoje` lendo a versão vigente a cada recomendação. Três testes e2e cobrem o critério de saída: mudar um peso cria versão nova e a recomendação seguinte registra essa versão |
| 23/12/2026 | **O F3.10 estava marcado pronto e fazia o contrário do que promete.** Editar um conteúdo aprovado gravava por cima das colunas e punha o status em `EM_REVISAO`; como o app só mostra o que está `APROVADO`, corrigir uma vírgula **tirava a prática do ar e apagava o texto aprovado**. Devolver a edição não desfazia nada. Nenhum teste cobria | **Alto.** É a tarefa que a Fase 3 entrega aos professores: a correção de um erro de digitação derrubaria a prática do dia de quem já estava usando | **Corrigido em 23/12, antes de replicar o fluxo nas receitas**, por decisão de Leonardo: a edição pendente vai para um campo `rascunhoPendente` nos três modelos (prática, receita e orientação) e a versão aprovada continua no ar até o master aprovar; devolvida, a antiga segue publicada e o comentário do master chega a quem editou. Um `statusDoPendente` separado guarda o estado da edição, para que devolver não despublique. Coberto por testes automatizados |
| 23/12/2026 | **Afrouxar o limite de requisições só no ambiente de teste.** O `ThrottlerModule` é global (120 requisições por minuto por IP) e as 13 suítes de e2e dividem esse mesmo balde, porque na máquina de teste todas vêm do mesmo IP | **Baixo**, e só em teste: nada muda em produção, onde o limite é defesa de verdade (F2.7). Hoje, sob pressão de requisições, `conta` e `seguranca-da-conta` devolvem 429 e estouram o tempo limite — foi o que me levou a uma hipótese errada ao investigar a CI em 23/12. O comportamento do limite já tem teste unitário em `limite-de-tentativas.spec.ts`, então afrouxá-lo no e2e não deixa a regra sem cobertura | **Registrado** por Leonardo em 23/12 como melhoria futura: não mexer agora para não sair do escopo da Fase 0, e rever quando a suíte crescer |
| 23/12/2026 | **Assistir às aulas dentro do app**, sem sair para fora: player próprio com ±10s, velocidade, volume e tela cheia; retomar de onde parou; progresso salvo sozinho; conclusão automática a 90%; "Continuar assistindo"; barrinha de progresso e selo de concluída nos cards | **Alto.** Junta o **F4.11 (PRA-03)**, da Fase 4 e não iniciada, com um progresso de vídeo que não era requisito de ninguém — vira o **EDU-07**. Três pontos do pedido não cabem como vieram: (a) `duration_seconds` na aula duplicaria o `duracaoMin` de catálogo, e duas durações editoriais divergem; (b) um `user_video_progress` com um `content_id` só não tem chave estrangeira, porque prática (`Content`) e aula (`Lesson`) são entidades diferentes; (c) um `is_completed` próprio duplicaria o `LessonEvent`, que o "Continue estudando" já lê | **Aprovado** por Leonardo em 23/12. **Decidido:** (1) **dois motores** — vídeo nosso (MP4, e HLS quando vier o Mux) ganha os controles completos, e o YouTube fica com os controles dele, porque sobrepor a nossa barra à deles vai contra os Termos; (2) o seed usa **MP4 públicos conferidos respondendo** (o bucket do Google, o mais citado, hoje devolve 403) — conteúdo de teste, não serve para demonstrar ao Marcos; (3) a aba **Praticar ganha player e retomada, mas não "concluir"**: concluir prática grava `PracticeEvent`, que é o histórico do motor, e isso é PRA-05/PRA-06 (F4.13), junto do feedback pós-prática. A duração real fica na linha de progresso, o progresso tem uma coluna por entidade com FK, e os 90% escrevem o `LessonEvent` em vez de um segundo booleano |
| 11/09/2026 | Perguntar **"o que você busca?" todos os dias** | Alto: mudaria o Bloco 3 e o ranking | **Recusado / esclarecido** pelo cliente no mesmo dia: as perguntas de objetivo, relação com o Yoga, saúde, Ayurveda e preferências são **só na criação da conta**. Diário é só o check-in ("como você está hoje?"), que leva à recomendação. Virou CHK-06 |
| 11/09/2026 | Antecipar a tela de **login** (visual, com as imagens da marca) da Fase 4 para agora, para mostrar ao cliente | Baixo. A tela é só visual: validação no próprio aparelho, sem API. Na Fase 2 ela é ligada ao AUTH-03 e na Fase 4 recebe o tema completo | **Aprovado** por Leonardo. Feito em `apps/app/src/views/LoginPage.vue` |
| 12/09/2026 | Publicar o protótipo na **Vercel** para testar no celular pelo navegador, sem gerar o app | Baixo. É só a versão web do protótipo, sem API e sem dados reais. A hospedagem de produção continua na Fase 7 (P-04) | **Aprovado** por Leonardo. `vercel.json` na raiz |
| 11/09/2026 | Antecipar as telas de **boas-vindas**, **onboarding (passo 2)** e **check-in diário** como protótipo visual | Baixo, mesma lógica do login: sem API | **Aprovado** por Leonardo. `WelcomePage`, `OnboardingPage` e `DailyCheckinPage` |
| 18/09/2026 | Antecipar o **backend de conta** (cadastro, login, sessão salva no aparelho) e o **salvamento das respostas do onboarding**, pulando da Fase 0 para um recorte da Fase 2 | Médio. Entra cedo o banco, o Prisma e o JWT. Ficam de fora desta antecipação: verificação de e-mail (AUTH-02), recuperação de senha (AUTH-04), limite de tentativas (F2.7), Swagger (F2.4) e tudo do motor e do check-in | **Aprovado** por Leonardo em 18/09. Vira a Fase 2 parcial: F2.1, F2.3, F2.5, F2.8 (parcial), F2.11, F2.12 e F2.13 |
| 18/09/2026 | Hospedar a **API no Render** (com Postgres) para o cliente testar o cadastro e o login no celular dele | Baixo para o código: a API é a mesma, só ganha `render.yaml` e a variável `VITE_API_URL` no app. O plano gratuito dorme quando fica parado e o banco tem prazo de validade — serve para demonstração, não para dados de aluno | **Aprovado** por Leonardo em 18/09. Guia em [hospedagem.md](hospedagem.md) |
| 18/09/2026 | Refazer a aba **Hoje**: saudação pela hora do dia com o nome e a foto da pessoa, frase de acolhimento, o check-in como **carrossel de uma pergunta por vez com 3 opções** (sono, energia, corpo, estresse, digestão e **humor**), a escolha do tempo, o botão "Atualizar minha prática", um **ditado do Yoga que troca todo dia** e o rodapé da marca | **Alto.** Muda o CHK-01: a escala de sono, energia e estresse cai de 1–5 para 3 opções, corpo e digestão caem de 5 para 3, entra **humor** (era pendência com o cliente) e **sai a pergunta de dor**. As faixas da Matriz Técnica (Bloco 1 e CTX-002) foram escritas para 1–5 e para a dor, então o motor precisa ser reescrito nessas partes | **Aprovado** por Leonardo em 18/09 para a tela. **Corrigido no mesmo dia:** Leonardo pediu a dor de volta. O check-in tem 7 perguntas (dor: nenhuma/leve/forte) e, havendo dor, uma pergunta extra de região. **Pendências:** (a) a lista de regiões da dor precisa da confirmação do cliente, e a intensidade virou leve/forte em vez da escala 0–10 do CHK-03; (b) o cliente precisa confirmar a tradução das 3 opções para as faixas da Matriz; (c) fotos de perfil (Cloudinary?) ainda não decididas |
| 29/09/2026 | Cada prática tem uma **imagem de capa**, escolhida pelo professor no painel | Baixo no app: um campo novo no conteúdo e a capa nas telas. No painel (Fase 3) vira parte do cadastro de conteúdo, e a hospedagem das imagens precisa ser decidida (Cloudinary é a hipótese). Enquanto não houver imagem, a tela mostra uma capa desenhada por modalidade, em vez de um retângulo vazio | **Aprovado** por Leonardo em 29/09 |
| 23/12/2026 | A aba **Ayurveda** ganha a tela "Ayurveda hoje": orientação do dia e dica do dia, que trocam sozinhas na virada do dia e seguem o dosha da pessoa, com a tela "Entenda por quê" | **Médio.** É o **AYV-03** antecipado da Fase 5, e vira o F5.2a. Duas entidades novas (orientação e dica) com seed. O resto do F5.2 — Meu Ayurveda, check-in semanal e refazer questionário — continua na Fase 5 | **Aprovado** por Leonardo em 23/12, a partir de tela de referência. **Três pontos vindos do plano, que não estavam no pedido:** (a) o pedido trazia a explicação como texto único; o AYV-03 exige **separar tradição de evidência biomédica**, e a seção 9 manda identificar Ayurveda sempre como leitura tradicional — então são **dois blocos separados**, como o COZ-02 fez na receita; (b) o dosha **já existe** no perfil (`constituicao`, passo 4 do cadastro, ONB-05), nos slugs `vata`/`pitta`/`kapha` — mantidos como estão, em vez das maiúsculas do pedido, para não haver duas grafias da mesma coisa; (c) dosha é dado de saúde: não entra em log nem em endpoint do painel (ADM-10). **Fotos:** decidido com Leonardo usar **capa desenhada por dosha**, com o campo `imagemUrl` pronto no banco e na tela para receber fotos reais depois — a tentativa de inventar URLs do Unsplash de memória, na Cozinha, trouxe imagem errada em cerca de 40% dos casos |
| 23/12/2026 | **Categorias e objetivos de receita deixam de ser lista fixa no código** e viram tabela, com CRUD no painel (criar, renomear, reordenar, desativar) e os chips do app carregados da API | **Médio.** Vira o COZ-04 e o F5.3d. Migração com religação das 18 receitas já cadastradas, sem perder dado | **Aprovado** por Leonardo em 23/12. **Três decisões:** (a) o *slug* nasce do nome e não é digitado — é ele que o app manda no filtro, e deixar os dois divergirem só criaria confusão; (b) **apagar um termo em uso é recusado**, não avisado: a chave estrangeira levaria as receitas junto. Quem quer aposentar usa `ativo: false`, e aí o app para de oferecer o filtro sem mexer na receita; (c) o termo desativado faz o filtro responder **400**, como um termo que nunca existiu — senão um link antigo continuaria valendo depois de a equipe tirar o filtro do ar. **Não entregue:** o "+ Nova categoria" dentro do formulário de receita do painel, porque **esse formulário não existe** — receita ainda só entra pelo seed (ver pendência P-08). O cadastro dos termos ficou em tela própria, `Cozinha`, no menu do painel |
| 23/12/2026 | **Alergias no perfil**, com passo opcional no cadastro e edição em Eu; **Minhas Receitas** (salvar e remover); selo de alerta nos cartões e banner no detalhe; filtro para ver o que contém meus alérgenos | **Médio.** Fecha o F5.3b e o F5.3c, e com eles a metade do **ONB-06** que faltava — o cadastro nunca perguntou alergias | **Aprovado** por Leonardo em 23/12. **Decisão de segurança:** a especificação pedia mostrar com selo e oferecer filtro para ocultar; o COZ-01 manda nunca mostrar. Ficou **esconder por padrão** (cumpre o COZ-01) **com botão visível para mostrar mesmo assim** — esconder calado deixaria a lista menor sem explicação, e quem cozinha para a família tem motivo legítimo para ver a receita que não vai comer. Mostradas, vêm sempre com o aviso. **Não entregue:** as fotos reais das receitas — ver nota no progresso |
| 23/12/2026 | A aba **Cozinha** ganha a tela "Cozinha Saudável": busca, grade de 6 categorias, "Para você hoje" com receitas em destaque, chips de 6 objetivos, "Aprenda na cozinha" e as telas de "Ver todos" e de detalhe | **Médio.** É o F5.3 (COZ-01 e COZ-02) antecipado da Fase 5. Receita e conteúdo de cozinha entram como entidades próprias | **Aprovado** por Leonardo em 23/12, a partir de tela de referência. **Dois pontos vindos do plano, que não estavam no pedido:** (a) o COZ-02 exige a receita com os blocos "Nutrição & Fisiologia" e "Visão Ayurvédica" *separados* — regra da seção 9, porque misturar os dois apresentaria leitura tradicional como ciência; (b) o COZ-01 manda esconder receita com alérgeno do usuário, mas **o perfil não guarda alergias** (ONB-06 nunca implementado). O filtro fica pronto na API e inerte até o cadastro coletar isso — virou F5.3c, e até lá o COZ-01 não está cumprido. Salvar receita (COZ-03) fica para o F5.3b |
| 15/10/2026 | A aba **Aprender** ganha a tela de conhecimento: **"Aprenda hoje"** com uma aula escolhida para o dia, **"Continue estudando"** com a próxima aula do curso em andamento, um **carrossel de cursos recomendados**, uma **dica rápida** que troca por dia e **"Ver todos os cursos"**, um catálogo com filtros por tema, nível e tipo | **Alto.** É o F5.1 inteiro (EDU-01 a EDU-04) antecipado da Fase 5, mais duas coisas que não estavam no plano: o "Aprenda hoje" (vira EDU-05) e a dica do dia (EDU-06). Conhecimento é um tipo de conteúdo que não existia: curso e aula entram como entidades próprias, com progresso por aluno. A ficha de prática não serve — ela exige modalidade, cargas de segurança e objetivos, que não dizem nada sobre uma aula de filosofia | **Aprovado** por Leonardo em 15/10, a partir de tela de referência. **Decidido:** "aleatória" é por dia e por pessoa, não a cada abertura — aula que troca enquanto se olha a tela parece defeito. Os cursos recomendados saem dos temas que a pessoa escolheu no cadastro; sem temas, saem os mais curtos para começar |
| 06/10/2026 | A aba **Praticar** passa a abrir como biblioteca: busca por nome, as **seis áreas do PRA-01 em cartões** (tocar numa abre a lista só com ela), uma faixa **"Para você"** com recomendações em carrossel, e **objetivos** como atalhos de filtro | **Médio.** A maior parte é o F4.10 (PRA-01 e PRA-02), antecipado da Fase 4. Duas coisas não existiam: (a) **relaxamento** é uma das seis áreas do PRA-01 mas nunca entrou na lista de áreas da ficha, então nenhuma prática pode ser cadastrada como tal — falha antiga, corrigida aqui; (b) o **"Para você"** precisa de uma definição honesta de recomendação fora do check-in do dia | **Aprovado** por Leonardo em 06/10, a partir de tela de referência. **Decidido:** o "Para você" usa os objetivos que a pessoa declarou no cadastro — é personalização com dado real, e não um "para você" genérico. Sem perfil preenchido, a faixa não aparece. As áreas e os objetivos mostrados saem do que existe no catálogo: atalho que leva a lista vazia não entra |
| 06/10/2026 | A tela que abre ao **escolher uma prática** passa a mostrar, antes de começar: capa com o play, título, professor, modalidade e nível, **a estrutura da prática em blocos** (preparação, āsanas, prāṇāyāma, relaxamento...) com os minutos de cada um, o botão "Iniciar prática" e o porquê da indicação. Vira o PRA-07 | **Médio.** A estrutura é informação nova: ninguém a tem hoje, e não dá para calcular a partir da duração — quem sabe é o professor. Entra como campo da ficha (ADM-02, F3.3) e a soma dos blocos tem de bater com a duração total, senão a tela mente. A tela em si é da Fase 4, antecipada aqui | **Aprovado** por Leonardo em 06/10, a partir de tela de referência. **Ressalva registrada:** o "por que esta prática?" só aparece quando a prática é a recomendada do dia; quem escolhe sozinho na aba Praticar não recebeu indicação nenhuma, e dizer que recebeu seria falso |
| 29/09/2026 | O tempo escolhido deixa de ser só um teto e passa a pesar no ranking, **sem nunca vencer a adequação**: quem tem 60 minutos e está cansado recebe a prática suave de 30, não uma intensa de 60 | Médio. Reescreve o MOT-03. A prática mais curta perde no máximo 15 pontos (o estado do dia vale 30), então a adequação ganha sempre que a diferença for real; quando a escolhida é mais curta, a tela explica. Junto, o critério de perfil deixou de premiar tanto o nível alto: experiência amplia repertório, não obriga a praticar o mais difícil (SEG-R01) | **Aprovado** por Leonardo em 29/09 ("a qualidade tem que vencer o tempo"). Precisa da validação do Marcos |

---

## Changelog

| Versão | Data | Mudança |
|---|---|---|
| 4.3 | 29/12/2026 | **O APR-001 passa a aprender a faixa de duração que a pessoa conclui**, em vez da faixa fixa de 20 a 30 min que a Matriz trazia — do primeiro ao terceiro quartil das durações concluídas, com folga de 5 min (`aprendizado.toleranciaDaFaixa`, nova na `EngineConfig`). Com o MOT-03 calibrado, a faixa fixa dizia a mesma coisa que a penalidade de tempo e a regra ficava sem efeito; e quem formava hábito fora dela nunca recebia empurrão nenhum. Agora o MOT-03 cuida do tempo de hoje e o APR-001 cuida do hábito. Pendente de validação do Marcos (seção 12) |
| 4.2 | 29/12/2026 | **Calibração do MOT-03.** `tempo.penalidadeMaxima` passa de 15 para 22 na `CONFIG_V1`. Com 15, a penalidade de tempo de uma prática que usa um terço do tempo reservado dava exatamente −10, o mesmo valor do bônus de continuidade de trilha (`PER-008 +10`): os dois se anulavam e o tempo deixava de pesar na decisão. Quem estava bem e reservava 60 minutos recebia uma prática de 20. `modificadores.continuidade` **fica em 10**, porque baixá-lo punha a aula 2 de uma trilha à frente da aula 1 para quem nunca praticou. Pendente de validação do Marcos, por ser valor da Matriz Técnica 1.1 (seção 12) |
| 4.1 | 28/12/2026 | **Fase 6.5 concluída.** A gestão inteira vive em `/gestao`, dentro do `apps/app`: login único, sete listas em cartão, fila de revisão, as cinco fichas, métricas, pesos do motor e taxonomia da Cozinha — tudo pelo celular. `apps/admin` apagado; a seção 4.1 perde o terceiro app, a 4.2 perde a linha do painel (e a menção a PrimeVue), a tabela de papéis passa a dizer "App, área de gestão", e o F7.5 passa a falar de **um** endereço. Três coisas que a migração consertou de passagem: o ADM-03 passa a exigir resposta nas quatro marcas sensíveis em vez de assumir "não" (o padrão silencioso era o próprio risco do SEG-001), o COZ-01 ganha a resposta "não tem nenhum destes" — lista vazia era ambígua para o filtro de alérgenos —, e o ADM-08 passa a desviar quem não é admin **na rota**, não só no menu |
| 4.0 | 27/12/2026 | **Fase 6.5 · Unificação da Gestão no App**: o painel separado (`apps/admin`) passa para dentro do `apps/app`, mobile-first, com login único, área em `/gestao` fora das abas, componentes Ionic e a paleta `--life-*`. Treze tarefas em seis etapas; `apps/admin` é apagado na última. As seções 4.1 e 4.2 passam a dizer isso, e a menção a PrimeVue sai (seção 12) |
| 3.9 | 24/12/2026 | Passada de conserto da revisão final da Fase 4: HOME-05 e CHK-02 passam a acontecer de verdade na Home (`onIonViewWillEnter`), o token legado migra para o cofre, o motor passa a receber o **dia do aparelho** e a semente do HOME-06, o evento `CONCLUIDA` vira idempotente, e a aba Ayurveda adota a etapa 8 do motor — **fecha a decisão B** (seção 12). Três e2e do HOME-04 deixam de passar vazios e a suíte deixa de esconder worker morto (seção 12) |
| 3.8 | 24/12/2026 | Fase 4 concluída, menos o que depende de aparelho e do provedor de vídeo. As etapas 7, 8 e 9 e a jornada do motor ganham chamador (F4.8); `descoberta` e `jaPraticouHoje` entram no `ResultadoDia` (HOME-05, HOME-06); feedback pós-prática e os cinco tipos de evento (F4.13); resumo do perfil e retomada do onboarding (ONB-07, ONB-08); **consentimento de saúde em tela própria, que não existia** (ONB-03); escala por área corrigida (ONB-02); token em cofre do sistema (F4.3). O segundo `F4.14` vira **F4.16** (seção 12) |
| 3.7 | 23/12/2026 | Fase 3 concluída: ficha de receita e de orientação ayurvédica no painel com o fluxo de aprovação (F3.7, fecha a P-08) e editor de pesos com versionamento e reversão (F3.11). O `EngineConfig` passa a viver no banco e o `/hoje` lê a versão vigente; a edição de conteúdo aprovado deixa de despublicar (seção 12) |
| 1.0 | 10/09/2026 | Primeira versão |
| 1.1 | 10/09/2026 | Fases detalhadas com tarefas (F0.1 a F7.14), dependências, entregáveis e critérios de saída; novo requisito MOT-20 (aprendizado); nova pendência P-07; EU-02 movido para a Fase 6; módulos Aprender e Ayurveda renomeados para EDU e AYV |
| 1.2 | 11/09/2026 | Fase 0: TypeScript 6.0 (limite do typescript-eslint), Vitest também na API (Nest 12), NestJS 12 em ESM e Prisma 7; banco local decidido (Docker, porta 5433); API na porta 3100 |
| 3.6 | 23/12/2026 | Assistir dentro do app (F5.1c, antecipado): player próprio com dois motores, retomada de onde parou, progresso salvo sozinho, conclusão a 90% e "Continuar assistindo". Novo requisito EDU-07; o F4.11 (PRA-03) fica parcialmente atendido (seção 12) |
| 3.5 | 23/12/2026 | Aba Ayurveda (F5.2a, antecipado): "Ayurveda hoje" com orientação e dica do dia por dosha e a tela "Entenda por quê", com tradição e fisiologia em blocos separados (AYV-03, seção 12) |
| 3.4 | 23/12/2026 | Categorias e objetivos de receita no banco, com CRUD no painel e chips carregados da API. Novo requisito COZ-04 (seção 12) |
| 3.3 | 23/12/2026 | Alergias no perfil (fecha o ONB-06), Minhas Receitas (COZ-03) e os avisos de alergia na Cozinha. O COZ-01 passa a ser cumprido (seção 12) |
| 3.2 | 23/12/2026 | Aba Cozinha (F5.3, antecipado): receita e conteúdo de cozinha como entidades próprias, com os dois blocos do COZ-02. Filtro de alérgeno pronto mas inerte, por falta do ONB-06 (seção 12) |
| 3.1 | 15/10/2026 | Aba Aprender (F5.1, antecipado): curso e aula como entidades próprias, progresso por aluno, "Continue estudando", catálogo com filtros. Novos requisitos EDU-05 (Aprenda hoje) e EDU-06 (dica do dia) (seção 12) |
| 3.0 | 06/10/2026 | Aba Praticar como biblioteca (F4.10, antecipado): busca, as seis áreas do PRA-01, "Para você" pelos objetivos do cadastro e atalhos por objetivo. **Relaxamento** entra como área da ficha, que faltava (seção 12) |
| 2.9 | 06/10/2026 | Tela da prática antes de começar (PRA-07, novo) com a estrutura em blocos; a estrutura vira campo da ficha no painel (ADM-02) e precisa somar a duração (seção 12) |
| 2.8 | 02/10/2026 | Trilhas como entidade própria (F3.6): a ordem passa a ser da trilha, não um número digitado em cada ficha |
| 2.7 | 29/09/2026 | Imagem de capa por prática, escolhida pelo professor (seção 12) |
| 2.6 | 29/09/2026 | MOT-03 reescrito: o tempo pesa no ranking mas não vence a adequação; o critério de perfil para de premiar o nível alto (seção 12) |
| 2.5 | 28/09/2026 | Aba Praticar com o catálogo (F2.15): lista com filtros de tempo e modalidade, e ficha da aula. As três portas que davam em tela vazia agora levam a algum lugar |
| 2.4 | 28/09/2026 | Motor ligado na API (`GET /hoje`) e na aba Hoje: o check-in vai para o banco e a prática recomendada aparece na tela. Nova regra: conteúdo de público específico (gestação) não é oferecido a quem está fora dele |
| 2.3 | 28/09/2026 | Motor da prática do dia construído (Fase 1 parcial): segurança, tempo, nível, estado, score, modificadores, principal + alternativa, explicação e auditoria. O catálogo de teste tem 22 práticas fictícias, não 40 |
| 2.2 | 18/09/2026 | Aba Hoje refeita: check-in em carrossel com 3 opções por pergunta, humor no lugar da dor, ditado do dia (seção 12). CHK-01 e HOME-01 afetados |
| 2.1 | 18/09/2026 | Hospedagem da API no Render antecipada para demonstração (seção 12 e P-04); guia em hospedagem.md |
| 2.0 | 18/09/2026 | Backend de conta antecipado: cadastro, login com sessão salva e salvamento das respostas do onboarding (seção 12). Fase 2 começa parcial, antes da Fase 1 |
| 1.9 | 12/09/2026 | Protótipo publicado na Vercel para teste no celular (seção 12) |
| 1.8 | 11/09/2026 | Cadastro no fim do onboarding, com nome completo, e-mail, telefone e senha (AUTH-01) |
| 1.7 | 11/09/2026 | Esclarecido pelo cliente: onboarding só na criação da conta; diário é só o check-in. CHK-06 reescrito e MOT-06 volta ao objetivo do perfil |
| 1.6 | 11/09/2026 | Objetivo do dia perguntado todo dia (CHK-06 e CHK-07); MOT-06 passa a usar o objetivo do dia no ranking |
| 1.5 | 11/09/2026 | Telas de boas-vindas, onboarding e check-in antecipadas como protótipo; registrada a dúvida sobre perguntar o objetivo todo dia (seção 12) |
| 1.4 | 11/09/2026 | Registrado o pedido de mudança: tela de login antecipada como protótipo visual (seção 12) |
| 1.3 | 11/09/2026 | Correção: são 6 áreas permanentes (a Cozinha é aba, conforme o Documento Mestre seção 2 e a tela 14), não 5; mapa das telas em [fluxo-bloco-1.md](fluxo-bloco-1.md) |
