# Textos do app — para a revisão dos professores master

Gerado por `node scripts/extrair-textos.mjs` em 25/12/2026. Não edite este arquivo à mão:
ele é o retrato das telas de hoje. Anote o que precisa mudar e devolva para a equipe,
que a mudança acontece no código e o documento é gerado de novo.

## O que estamos pedindo

Cada frase abaixo é lida por um aluno. A coluna **ponto de atenção** é um alerta
automático, não um veredito: ela marca o que as regras de linguagem (seção 9 do plano)
cobram, e quem decide se a frase fica são vocês.

As cinco regras:

1. Nunca afirmar causa: "você relatou menos estresse", e não "esta prática reduziu seu estresse".
2. Nenhuma prática é proibida: ela fica "fora das sugestões de hoje".
3. Ayurveda sempre identificado como leitura tradicional, sem certeza e sem porcentagens.
4. "Nutrição & Fisiologia" e "Visão Ayurvédica" são seções separadas.
5. Nos pontos de saúde, lembrar que o app não substitui avaliação médica.

## Capa Da Pratica

`apps/app/src/components/CapaDaPratica.vue`

| Frase | Ponto de atenção |
|---|---|
| min |  |

## Motor De Video Direto

`apps/app/src/components/MotorDeVideoDireto.vue`

| Frase | Ponto de atenção |
|---|---|
| 'Posição no vídeo de ' + titulo |  |
| tocando ? 'Pausar' : 'Tocar' |  |
| Voltar 10 segundos |  |
| Avançar 10 segundos |  |
| mudo ? 'Tirar do mudo' : 'Deixar mudo' |  |
| Volume |  |
| Tela cheia |  |
| Carregando o vídeo |  |

## Seletor De Alergias

`apps/app/src/components/SeletorDeAlergias.vue`

| Frase | Ponto de atenção |
|---|---|
| Não tenho alergias nem intolerâncias |  |

## Video Player

`apps/app/src/components/VideoPlayer.vue`

| Frase | Ponto de atenção |
|---|---|
| Não conseguimos carregar este vídeo agora. |  |
| Tentar de novo |  |
| Esta aula ainda não tem vídeo publicado. |  |

## Alergias

`apps/app/src/views/AlergiasPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| rotuloPasso |  |
| Salvando... |  |
| Continuar |  |
| Pular |  |
| Passo de |  |
| Alguma alergia alimentar? |  |
| Receitas com o que você não pode comer deixam de aparecer na Cozinha. Pode preencher |  |
| depois, em Eu. |  |

## Aprender

`apps/app/src/views/AprenderPage.vue`

| Frase | Ponto de atenção |
|---|---|
| texto |  |
| Ler agora |  |
| Assistir agora |  |
| Pelos temas que você escolheu no cadastro. |  |
| Começos curtos, para experimentar. |  |
| aula |  |
| aulas |  |
| Aprenda hoje |  |
| Conhecimento no seu contexto, para uma vida mais equilibrada. |  |
| Carregando... |  |
| Nível: |  |
| Continue estudando |  |
| Aula – |  |
| Continuar |  |
| Continuar assistindo |  |
| Parou em |  |
| Cursos para você |  |
| Dica rápida |  |
| Ver todos os cursos |  |
| Nenhum curso publicado ainda. Os professores cadastram pelo painel. |  |

## Area Do Cliente

`apps/app/src/views/AreaDoClientePage.vue`

| Frase | Ponto de atenção |
|---|---|
| 'Perfil de ' + primeiroNome |  |
| Montando sua prática... |  |
| Recomendar minha prática |  |
| Como você está hoje? |  |
| Onde está doendo? |  |
| Com dor, a prática vem mais suave. Dor forte ou persistente pede avaliação de um |  |
| profissional de saúde. |  |
| Continuar |  |
| Quanto tempo você tem hoje? |  |
| Mais uma coisa |  |
| Sua prática de hoje |  |
| Você já praticou hoje. Se quiser repetir ou fazer mais, fique à vontade. |  |
| com |  |
| Iniciar prática |  |
| Se preferir · |  |
| min |  |
| Seu objetivo |  |
| Seu objetivo principal continua sendo |  |
| O que você busca muda com o tempo, e a prática que a gente sugere acompanha. |  |
| Sim, continua |  |
| Quero ajustar |  |
| Para hoje também |  |
| Explore algo novo |  |
| Se tiver vontade, experimente. Não faz parte da prática de hoje — é só uma porta |  |
| aberta. |  |
| Ver esta prática |  |
| Prefiro escolher minha prática |  |

## Aula De Curso

`apps/app/src/views/AulaDeCursoPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| Carregando... |  |
| Você voltou de . |  |
| Aula – |  |
| min |  |
| Próxima aula |  |
| Aulas deste curso |  |
| · min |  |
| · tocando agora |  |
| · concluída |  |

## Aula

`apps/app/src/views/AulaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| Sua prática de hoje |  |
| Continuar prática |  |
| Iniciar prática |  |
| Praticar |  |
| Carregando... |  |
| minutos |  |
| Uma sequência pensada para hoje, a partir do seu perfil e do seu check-in. |  |
| Você parou em . Ao tocar, volta de lá. |  |
| Nível: |  |
| O que esta prática inclui |  |
| – min |  |
| Concluir prática |  |
| Esta prática ainda não tem vídeo. O professor publica pelo painel. |  |
| Por que esta prática? |  |
| O que ela trabalha |  |

## Ayurveda Hoje

`apps/app/src/views/AyurvedaHojePage.vue`

| Frase | Ponto de atenção |
|---|---|
| Ayurveda hoje |  |
| Uma orientação para seu dia, de acordo com o seu perfil e o momento atual. |  |
| Carregando a orientação de hoje. |  |
| Tentar de novo |  |
| Entenda por quê |  |
| Dica rápida |  |
| Estas são orientações gerais. Se você responder sobre a sua constituição no perfil, a |  |
| leitura de cada dia passa a considerá-la. |  |
| Leitura orientada pelo seu perfil: . |  |
| Meu Ayurveda |  |
| O Ayurveda é uma leitura tradicional. Nada aqui substitui avaliação médica. |  |

## Ayurveda

`apps/app/src/views/AyurvedaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| rotuloPasso |  |
| Salvar |  |
| Continuar |  |
| Pular |  |
| Passo de |  |
| Conheça seu |  |
| perfil ayurvédico |  |
| As respostas montam uma estimativa da sua constituição (Prakṛti) e do seu estado atual | Ayurveda sem a moldura de leitura tradicional |
| (Vikṛti). É um ponto de partida para a leitura ayurvédica do dia, e não um laudo. |  |
| Seu estado atual |  |
| Como você está se sentindo hoje? |  |
| (Identifica os doshas em desequilíbrio) | Ayurveda sem a moldura de leitura tradicional |

## Checkin Semanal

`apps/app/src/views/CheckinSemanalPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Enviando... |  |
| Enviar |  |
| Ayurveda |  |
| Check-in da semana |  |
| Três perguntas, uma vez por semana. Elas afinam a leitura ayurvédica — sono e energia |  |
| continuam vindo do seu check-in de cada dia. |  |

## Configuracoes

`apps/app/src/views/ConfiguracoesPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Configurações |  |
| Como e quando o app fala com você. |  |
| Lembretes de prática |  |
| Um aviso no horário que você escolher, nos dias que marcar. É um convite para voltar ao |  |
| tapete — não uma cobrança. |  |
| Quero receber lembretes |  |
| O sistema não autorizou as notificações do LIFE. Para ligar, abra as configurações do |  |
| aparelho, vá em Aplicativos, LIFE › notificações e permita. |  |
| Horário |  |
| Dias |  |
| Sair da conta |  |

## Consentimento De Saude

`apps/app/src/views/ConsentimentoDeSaudePage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| rotuloPasso |  |
| Pular |  |
| Passo de |  |
| Antes de falar de saúde |  |
| A próxima pergunta é sobre condições de saúde. É a informação mais sensível que o LIFE |  |
| guarda, e por isso ela só é coletada com a sua autorização. |  |
| Usamos essas informações só para escolher práticas mais seguras para você. |  |
| Elas nunca aparecem no painel dos professores nem em relatório nenhum. |  |
| Você pode retirar a autorização e apagar esses dados quando quiser, em Eu. |  |
| Autorizo o LIFE a guardar e usar minhas informações de saúde para recomendar práticas |  |
| mais seguras. |  |
| Prefere não responder? Toque em Pular. Suas recomendações ficam |  |
| mais conservadoras |  |
| — práticas de menor demanda, sem as adaptações que |  |
| só fazem sentido quando a gente sabe o que considerar. Nada se perde do resto do |  |
| cadastro. |  |
| Continuar |  |
| Ler a política de privacidade |  |

## Cozinha

`apps/app/src/views/CozinhaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Buscar receitas... |  |
| receita.salva ? 'Remover das salvas' : 'Salvar receita' |  |
| Cozinha Saudável |  |
| Alimentação consciente para o seu dia. |  |
| Para você hoje |  |
| Ver todos |  |
| min |  |
| Contém |  |
| Explore por objetivo |  |
| Aprenda na cozinha |  |
| Carregando... |  |

## Criar Conta

`apps/app/src/views/CriarContaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| LIFE |  |
| Como você se chama |  |
| voce@email.com |  |
| Pelo menos 8 caracteres |  |
| mostrarSenha ? 'Ocultar senha' : 'Mostrar senha' |  |
| Criando... |  |
| Criar conta |  |
| Yoga · Ayurveda · Ciência · Filosofia | Ayurveda sem a moldura de leitura tradicional |
| Seu perfil está pronto! |  |
| Crie sua conta para guardar suas respostas e começar a praticar. |  |
| Nome completo |  |
| E-mail |  |
| Telefone |  |
| Senha |  |
| Li e aceito a |  |
| política de privacidade |  |
| Já tem uma conta? |  |
| Entrar |  |
| Prática · Conhecimento · Equilíbrio para a vida |  |

## Curso

`apps/app/src/views/CursoPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| Carregando... |  |
| aulas |  |
| Nível: |  |
| min no total |  |
| de concluídas |  |
| · min |  |

## Cursos

`apps/app/src/views/CursosPage.vue`

| Frase | Ponto de atenção |
|---|---|
| curso |  |
| cursos |  |
| aula |  |
| aulas |  |
| Aprender |  |
| Todos os cursos |  |
| com os filtros escolhidos |  |
| Tema |  |
| Nível |  |
| Tipo |  |
| Limpar filtros |  |
| Carregando... |  |
| Nenhum curso com esses filtros. Tente outra combinação. |  |

## Editar Perfil

`apps/app/src/views/EditarPerfilPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Rever minhas condições |  |
| Responder sobre minha saúde |  |
| Salvando... |  |
| Salvar |  |
| Editar perfil |  |
| Tudo o que você respondeu no cadastro pode mudar. A prática do dia seguinte já considera a |  |
| mudança. |  |
| Carregando... |  |
| Seus objetivos |  |
| O primeiro que você escolher é o principal; os outros dois entram como secundários. |  |
| principal |  |
| Sua experiência |  |
| Uma resposta por área. Deixar em branco também é resposta. |  |
| Seu Ayurveda |  |
| Leitura tradicional, e uma estimativa: é ponto de partida, não laudo. |  |
| Suas preferências |  |
| Estilos |  |
| Temas |  |
| Horário preferido |  |
| Sua meta semanal |  |
| Quantas práticas por semana você quer fazer. Serve para você se situar, não para |  |
| cobrar: uma semana mais vazia não apaga as outras. |  |
| Alergias e intolerâncias |  |
| Receitas com o que você não pode comer deixam de aparecer na Cozinha. Você pode ligar |  |
| a exibição delas lá, com o aviso à vista. |  |
| Sua saúde |  |
| Perfil salvo. |  |

## Ensino

`apps/app/src/views/EnsinoPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| Carregando... |  |
| min de leitura |  |

## Ensinos

`apps/app/src/views/EnsinosPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Cozinha |  |
| Aprenda na cozinha |  |
| Técnicas, ingredientes e rotina. |  |
| Carregando... |  |
| min de leitura |  |

## Feedback

`apps/app/src/views/FeedbackPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Enviando... |  |
| Enviar |  |
| Como foi a prática? |  |
| Suas respostas ajustam as próximas recomendações. Responder é opcional — pule à vontade. |  |
| A intensidade |  |
| A prática em si |  |
| Gostei |  |
| Como você está agora, em relação a antes |  |
| Pular |  |

## Login

`apps/app/src/views/LoginPage.vue`

| Frase | Ponto de atenção |
|---|---|
| LIFE |  |
| voce@email.com |  |
| Sua senha |  |
| mostrarSenha ? 'Ocultar senha' : 'Mostrar senha' |  |
| Entrando... |  |
| Entrar |  |
| Yoga · Ayurveda · Ciência · Filosofia | Ayurveda sem a moldura de leitura tradicional |
| Bem-vindo de volta. |  |
| Entre para continuar sua jornada. |  |
| E-mail |  |
| Senha |  |
| Esqueci minha senha |  |
| Ainda não tem conta? |  |
| Criar conta |  |
| Prática · Conhecimento · Equilíbrio para a vida |  |

## Meu Ayurveda

`apps/app/src/views/MeuAyurvedaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Refazer a avaliação |  |
| Responder a avaliação |  |
| Ayurveda |  |
| Meu Ayurveda |  |
| Uma leitura tradicional do Ayurveda, complementar à sua prática. Não é diagnóstico nem |  |
| substitui avaliação de saúde. |  |
| Sua constituição (Prakṛti) | Ayurveda sem a moldura de leitura tradicional |
| É o ponto de partida que você escolheu no cadastro, e segue sendo seu enquanto você |  |
| não refizer a avaliação. |  |
| Você ainda não respondeu a avaliação. Ela leva um minuto e é o que permite ao app |  |
| apontar o que está fora do seu eixo. |  |
| Tendência de hoje (Vikṛti) | Ayurveda sem a moldura de leitura tradicional |
| no que você respondeu nesta semana e hoje. É o que a leitura do dia usa |  |
| — e pode mudar amanhã. |  |
| Nenhum sinal predominante no que você respondeu. Nada a ajustar hoje. |  |
| Responder o check-in da semana |  |

## Meu Progresso

`apps/app/src/views/MeuProgressoPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Meu progresso |  |
| Carregando... |  |
| práticas nesta semana |  |
| O que conta aqui é o que você concluiu. Uma semana mais vazia não apaga nenhuma das |  |
| outras. |  |

## Minhas Receitas

`apps/app/src/views/MinhasReceitasPage.vue`

| Frase | Ponto de atenção |
|---|---|
| receita guardada |  |
| receitas guardadas |  |
| Minhas Receitas |  |
| Carregando... |  |
| Nenhuma receita guardada ainda |  |
| Toque no marcador de qualquer receita na Cozinha e ela aparece aqui. |  |
| Ir para a Cozinha |  |
| min · |  |
| Contém |  |

## Onboarding

`apps/app/src/views/OnboardingPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| rotuloPasso |  |
| Pular |  |
| Passo de |  |
| O que você busca? |  |
| Você pode escolher mais de uma opção. |  |
| O primeiro que você escolheu é o seu objetivo principal; os outros dois entram como |  |
| secundários. Para trocar, desmarque um. |  |
| Continuar |  |

## Orientacao

`apps/app/src/views/OrientacaoPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| Carregando... |  |
| Visão Ayurvédica |  |
| Leitura tradicional, sem afirmação de causa. |  |
| Nutrição &amp; Fisiologia |  |
| O que se observa em estudos, não uma promessa individual. |  |
| Para aplicar hoje |  |
| O Ayurveda é uma leitura tradicional, sem precisão numérica. Nada aqui substitui |  |
| avaliação médica. |  |

## Perfil

`apps/app/src/views/PerfilPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Meu progresso |  |
| O que você já praticou e estudou |  |
| Minhas Receitas |  |
| O que você guardou na Cozinha |  |
| Editar perfil |  |
| Alergias e intolerâncias |  |
| Privacidade |  |
| Baixar, apagar dados de saúde ou excluir a conta |  |
| Configurações |  |
| Lembretes de prática e sair da conta |  |
| Política de privacidade |  |

## Placeholder

`apps/app/src/views/PlaceholderPage.vue`

| Frase | Ponto de atenção |
|---|---|
| : em construção. |  |

## Politica

`apps/app/src/views/PoliticaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| Política de privacidade |  |
| Este é o resumo em linguagem simples. O texto completo está em revisão jurídica e será |  |
| publicado aqui antes do lançamento. |  |
| O que fazemos com os seus dados |  |
| Usamos as suas respostas para montar a prática do dia e acompanhar a sua jornada. |  |
| Não vendemos |  |
| os seus dados. |  |
| O LIFE |  |
| não substitui avaliação médica |  |
| . As recomendações são |  |
| automáticas, feitas por regras revisadas por professores. |  |
| Dados de saúde |  |
| Dor, condições de saúde, gestação e sono são |  |
| dados de saúde |  |
| . Só os |  |
| usamos com o seu consentimento específico, pedido à parte desta política. |  |
| Você pode pular as perguntas de saúde. Nesse caso o app recomenda de forma mais |  |
| conservadora, e algumas personalizações ficam limitadas. |  |
| Os professores não veem os seus dados de saúde. |  |
| Eles veem apenas |  |
| estatísticas agregadas e anônimas sobre os próprios conteúdos. |  |
| Esses dados não vão para publicidade, plano de saúde, empregador ou seguradora. |  |
| Os seus direitos |  |
| Pela LGPD, a qualquer momento você pode: |  |
| saber quais dados temos sobre você e pedir uma cópia; |  |
| corrigir o que estiver errado; |  |
| retirar o consentimento de saúde e apagar esses dados; |  |
| excluir a sua conta, aqui mesmo no app; |  |
| pedir a revisão de uma recomendação automática; |  |
| reclamar à Autoridade Nacional de Proteção de Dados (ANPD). |  |
| Por quanto tempo guardamos |  |
| Enquanto a sua conta existir. Ao excluí-la, apagamos os seus dados; fica apenas o |  |
| registro de acesso exigido por lei, sem ligação com você, por até 6 meses. |  |

## Praticar

`apps/app/src/views/PraticarPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Buscar práticas... |  |
| prática encontrada |  |
| práticas encontradas |  |
| O que você quer praticar? |  |
| Biblioteca de atividades. |  |
| Para você |  |
| Ver todos |  |
| Pelo que você contou que busca: . |  |
| min |  |
| Explorar por objetivo |  |
| Biblioteca |  |
| Carregando as aulas... |  |
| Nada por aqui ainda. Volte à biblioteca e tente outro caminho. |  |
| min · · |  |
| com vídeo |  |

## Preferencias

`apps/app/src/views/PreferenciasPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| rotuloPasso |  |
| Pular |  |
| Passo de |  |
| O que você prefere? |  |
| Isso nos ajuda a criar uma experiência mais alinhada com você. |  |
| Estilos de prática |  |
| Temas de interesse |  |
| Horário preferido |  |
| Continuar |  |

## Privacidade

`apps/app/src/views/PrivacidadePage.vue`

| Frase | Ponto de atenção |
|---|---|
| Preparando... |  |
| Baixar meus dados |  |
| Privacidade |  |
| Os seus dados são seus. Aqui você leva, apaga ou encerra, quando quiser. |  |
| Um arquivo com o seu cadastro, as suas respostas, os seus check-ins e o seu histórico. |  |
| Não inclui a sua senha. |  |
| Apagar meus dados de saúde |  |
| Apaga as condições, as alergias e o seu perfil ayurvédico, e retira a sua autorização | Ayurveda sem a moldura de leitura tradicional |
| para usá-los. |  |
| Sua conta continua. |  |
| Apagar dados de saúde |  |
| Sem esses dados, as recomendações ficam |  |
| mais conservadoras |  |
| : o app |  |
| deixa de saber o que precisa evitar e passa a sugerir práticas mais suaves. Isto não |  |
| apaga a sua conta nem o seu histórico. |  |
| Manter meus dados |  |
| Apagar mesmo assim |  |
| Pronto. Os seus dados de saúde foram apagados. |  |
| Excluir minha conta |  |
| Apaga tudo: cadastro, respostas, histórico e progresso. |  |
| Isto apaga a sua conta, as suas respostas e o seu histórico. |  |
| Não dá para desfazer. |  |
| Manter minha conta |  |
| Política de privacidade |  |

## Receita

`apps/app/src/views/ReceitaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Guardada em Minhas Receitas |  |
| Salvar em Minhas Receitas |  |
| Voltar |  |
| Carregando... |  |
| min |  |
| Atenção: contém o que você não pode comer |  |
| Esta receita leva |  |
| Contém . |  |
| Ingredientes |  |
| Modo de preparo |  |
| Nutrição &amp; Fisiologia |  |
| Visão Ayurvédica |  |
| Leitura tradicional, sem valor de diagnóstico. |  |
| Esta receita não substitui orientação de nutricionista ou médico. |  |

## Receitas

`apps/app/src/views/ReceitasPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Buscar receitas... |  |
| Limpar a busca |  |
| receita.salva ? 'Remover das salvas' : 'Salvar receita' |  |
| receita |  |
| receitas |  |
| receita escondida |  |
| receitas escondidas |  |
| Esconder de novo |  |
| Mostrar mesmo assim |  |
| Cozinha |  |
| Receitas |  |
| com os filtros escolhidos |  |
| Objetivo |  |
| Categoria |  |
| por conter o que |  |
| você não pode comer. |  |
| Mostrando também o que contém seus alérgenos. |  |
| Limpar filtros |  |
| Carregando... |  |
| Nenhuma receita com esses filtros. Tente outra combinação. |  |
| min · |  |
| Contém |  |

## Recuperar Senha

`apps/app/src/views/RecuperarSenhaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| LIFE |  |
| Pelo menos 8 caracteres |  |
| voce@email.com |  |
| Salvando... |  |
| Salvar senha |  |
| Enviando... |  |
| Enviar link |  |
| Escolha uma senha nova |  |
| Nova senha |  |
| Senha trocada. Por segurança, as sessões abertas em outros aparelhos foram encerradas. |  |
| Entrar |  |
| Esqueceu a senha? |  |
| Diga o seu e-mail que enviamos um link para você escolher outra. |  |
| Seu e-mail |  |
| Se houver uma conta com esse e-mail, o link está a caminho. Ele vale por 1 hora. |  |
| Voltar para o login |  |

## Relacao Yoga

`apps/app/src/views/RelacaoYogaPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| rotuloPasso |  |
| Pular |  |
| Passo de |  |
| Qual sua relação |  |
| com o Yoga? |  |
| Uma resposta por área. Deixe em branco o que não quiser responder — o motor trata branco | promete resultado |
| como quem está começando, que é a escolha mais segura. |  |
| Continuar |  |

## Resumo Do Perfil

`apps/app/src/views/ResumoDoPerfilPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| Não respondido |  |
| Seu perfil está pronto |  |
| Confira o que você respondeu. Toque em qualquer linha para mudar — e tudo continua |  |
| alterável depois, em Eu. |  |
| Criar minha conta |  |

## Saude

`apps/app/src/views/SaudePage.vue`

| Frase | Ponto de atenção |
|---|---|
| Voltar |  |
| rotuloPasso |  |
| Salvar |  |
| Continuar |  |
| Pular |  |
| Passo de |  |
| Saúde e bem-estar |  |
| Para sua segurança, nos conte sobre alguma condição que devemos considerar. |  |
| Essas informações nos ajudam a recomendar práticas mais seguras e adequadas. Não |  |
| substituem avaliação médica. |  |

## Tabs

`apps/app/src/views/TabsPage.vue`

| Frase | Ponto de atenção |
|---|---|
| Prática · Conhecimento · Equilíbrio para a vida |  |

## Verificar Email

`apps/app/src/views/VerificarEmailPage.vue`

| Frase | Ponto de atenção |
|---|---|
| LIFE |  |
| voce@email.com |  |
| Enviando... |  |
| Enviar novo link |  |
| o seu e-mail |  |
| Enviar de novo |  |
| Confirmando o seu e-mail... |  |
| E-mail confirmado! |  |
| Agora é só entrar e começar a praticar. |  |
| Entrar |  |
| Este link não vale mais |  |
| Informe o seu e-mail que mandamos um link novo. |  |
| Seu e-mail |  |
| Confirme o seu e-mail |  |
| Enviamos uma mensagem para |  |
| . Abra o link de lá para confirmar a conta — ele vale por 24 horas. |  |
| Não chegou? Veja a caixa de spam, ou peça outro abaixo. |  |
| Já confirmei, quero entrar |  |

## Welcome

`apps/app/src/views/WelcomePage.vue`

| Frase | Ponto de atenção |
|---|---|
| LIFE |  |
| Continuar de onde parei |  |
| Começar |  |
| Yoga · Ayurveda · Ciência · Filosofia | Ayurveda sem a moldura de leitura tradicional |
| Mais que um app. |  |
| Uma jornada de vida. |  |
| Já tem uma conta? |  |
| Entrar |  |
| Prática · Conhecimento · Equilíbrio |  |
| para a vida |  |

---

514 frases em 50 telas; 9 com ponto de atenção.
