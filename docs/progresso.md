# Diário de bordo — LIFE

Onde o projeto parou e o que vem a seguir. Uma linha por coisa feita, do mais recente para o mais antigo.
O plano completo está em [plano-de-desenvolvimento.md](plano-de-desenvolvimento.md); aqui é só o dia a dia.

---

## Onde estamos agora

- **Fase atual:** 6 · Aprendizado e métricas, **concluída em 26/12/2026**. As **Fases 0, 1, 2, 3 e 4 estão concluídas**. A **Fase 5** entregou tudo menos duas tarefas presas fora do código: **F5.6** (lembretes, espera o T02 no aparelho) e **F5.9** (revisão dos textos pelos masters).
- **Fase 1 fechada em 23/12/2026**, com duas dependências registradas: o **MOT-16 só alcança kapha** até o check-in semanal de Ayurveda existir (F5.2), e o **JOR-003 (progressão)** espera o feedback pós-prática (F4.13). As duas estão presas por teste.
- **Fase 3 fechada em 23/12/2026**, com o guia de catalogação em [guia-de-catalogacao.md](guia-de-catalogacao.md). O **F3.5 está resolvido enquanto for YouTube**: o professor cola o link e digita a duração, como a decisão de 01/10 previu; ele volta a abrir quando a troca pelo Mux acontecer.
- **Os professores já podem catalogar.** Prática, receita e orientação têm ficha no painel, o master tem uma fila só com os três tipos, e editar algo aprovado não tira mais nada do ar.
- **Fase 4 fechada em 24/12/2026**, com quatro tarefas abertas de propósito, por dependerem de coisas que não estão no código:
  - **F4.4 e F4.15** — o projeto Android está gerado e o build passa; falta **o Leonardo rodar no aparelho**, com o roteiro de [teste-manual-android.md](teste-manual-android.md).
  - **F4.11 e F4.12** — presas no **P-03**. O player existe; o áudio em segundo plano é impossível enquanto o vídeo for YouTube. A justificativa e o roteiro de quando o Mux chegar estão em [audio-em-segundo-plano.md](audio-em-segundo-plano.md).
- **O que a Fase 4 achou de errado no que estava marcado pronto:** as etapas 7, 8 e 9 e a jornada do motor **não tinham chamador** desde a Fase 1; o **ONB-03 nunca existiu** — marcar uma condição de saúde valia como consentir; o **ONB-02** dava um nível só, replicado nas áreas; o **ONB-01** nascia com três objetivos marcados do protótipo; o feedback pós-prática exigia `gostou` contra o "opcional" do requisito e não tinha a terceira pergunta. E a revisão final acrescentou: o **HOME-05 e o CHK-02 não aconteciam** na Home, o **token antigo não migrava** para o cofre, o motor usava o **relógio do servidor** no lugar do dia do aparelho, e as duas telas de Ayurveda **divergiam**. Tudo nas seis linhas novas da seção 12 do plano.
- **Próximo passo:** **Fase 5 · App completo**. A pendência do MOT-16 saiu: a aba Ayurveda passou a usar a etapa 8 do motor. O que fica para a Fase 5 é a coluna `sinais` da orientação, que hoje deixa o desempate entre duas orientações do mesmo dosha por conta do `id`.
- **A `main` está em dia com o GitHub:** Fases 4 e 5 enviadas, até `9908e8c` (25/12/2026).

## Esperando resposta

| De quem | O quê | Trava o quê |
|---|---|---|
| Cliente | A pergunta sobre **dor** entra no check-in (tela 8)? Sem ela o motor não protege quem está com dor | Fases 1 e 4 |
| Cliente | **Humor** fica ou sai do check-in? Se ficar, como influencia a aula | Fases 1 e 4 |
| Cliente | Quem desenha as telas que faltam: **player e feedback** (o cadastro já foi feito) | Fase 4 |
| Cliente | **Idade mínima** do app (P-01) | Fase 7 |
| Cliente | Lista de **sinais de alerta** e limites de persistência (P-02) | Fase 7 |
| Leonardo | Confirmar o **App ID** (`com.life.app` é provisório; trocar depois obriga a reinstalar em todo aparelho de teste) | Fase 4, e toda instalação daqui em diante |
| Leonardo | **Rodar o T01 no aparelho** ([teste-manual-android.md](teste-manual-android.md)) e anotar o que não bater | Fechar F4.4 e F4.15 |
| Leonardo | Atualizar o npm: `npm install -g npm@11` | Já contornado |

---

## Linha do tempo

### 26/12/2026

- **O cadastro estava recusando toda conta nova, com 400.** O app guarda o `consentimentoSaude` junto das respostas do onboarding — ele mora ali porque a tela do ONB-03 precisa lembrar a resposta entre uma sessão e outra — e o `criarConta` mandava o pacote inteiro do aparelho como se fosse o contrato da API. A API valida com `forbidNonWhitelisted`: **campo a mais não é ignorado, é recusa**. O consentimento sempre viajou à parte, como `aceiteSaude`, então o conserto foi o app parar de mandar a cópia. **A lição:** são dois contratos diferentes, o do aparelho e o da API, e espalhar um dentro do outro faz do próximo campo novo um cadastro quebrado em produção. Nenhum dos e2e de cadastro mandava o corpo completo — cada um montava o seu, escolhido para a regra que testava. Agora há um que manda o pacote inteiro, campo por campo.

- **No iPhone 13, a arte comia 40% da largura e as palavras partiam ao meio.** A moldura do cadastro reservava de 38 a 41% para a paisagem em qualquer tela: num aparelho de 390px sobravam 202px para o formulário, e como o Ionic herda `overflow-wrap: break-word` os botões de nível liam **"Basic/o"** e **"Experi/ente"** — partir não é apertar, é dizer outra coisa. Abaixo de 1024px a moldura agora empilha: a arte vira faixa no topo, com a marca e a frase, e o formulário vem abaixo em largura inteira. **Achado de medição:** o mesmo defeito existia **no computador**, por outro caminho — desde o F5.7 o conteúdo é limitado a 660px de leitura, a arte leva 40% deles, e os quatro níveis ficavam com 64px cada. Nos dois casos a grade cede para 2x2.

- **Em Eu, “Minha jornada” estava colada em “Minhas anotações”.** O respiro entre os atalhos vem do `gap` da `<ul class="atalhos">`, e `gap` só separa irmãos diretos: o atalho novo do EU-02 nasceu dentro do `<li>` do vizinho e ficou sem margem nenhuma, com todo o CSS parecendo correto. Cada atalho voltou a ter o seu `<li>`, e agora há teste afirmando isso — era o menor nº 2 da revisão da Fase 6, que o Leonardo viu na tela.

- **A revisão final da Fase 6, e o que ela achou.** Um revisor em contexto novo leu os 8 commits inteiros e trouxe 1 crítico, 8 importantes e 10 menores. O crítico era meu e doeu: ao abrir o histórico para `INTERROMPIDA` no F6.3, o `jaPraticouHoje` passou a contar quem desistiu — a Home dizia **"Você já praticou hoje"** para quem abriu o player e saiu aos três minutos. Atrás dele vinham mais cinco do mesmo tipo: a trilha avançava com aula abandonada, o bônus de continuidade premiava a aula seguinte a uma desistência, a descoberta perdia para sempre a prática que alguém espiou e largou, e a meta semanal rebaixava de 4 para 1 quem só tinha tentado. **A lição é de desenho:** o F6.3 ampliou o que entra no histórico e eu consertei os dois lugares que o plano nomeava, não os oito que liam. `foiConcluida` também estava errada por omissão — descartava `REPETIDA`, que é quem praticou de novo de propósito, bem debaixo de um APR-006 que na Matriz se chama "Repetição voluntária".

- **A hora deixou de sair do relógio do servidor.** `OBS-horario` e a métrica "A rotina real difere da declarada?" liam `criadoEm.getHours()`: numa API em UTC, quem praticou às 15h em Brasília lia **"Você tem praticado mais à noite"**. Pior: o mesmo banco dava número diferente conforme o fuso do host. É a armadilha que a Fase 4 já havia consertado uma vez em outro lugar. Agora a hora vem do aparelho, como `dia` sempre veio (CHK-02), em coluna nova; o histórico anterior à migração não tem horário e por isso **não afirma nenhum** — é melhor não ter a observação do que tê-la errada. O teste que existia disso comparava a implementação com ela mesma e não podia falhar.

- **O piso de agregação cobria duas das oito métricas, e a tela prometia as oito.** O cabeçalho diz "nenhuma linha aqui descreve uma pessoa"; um professor com um aluno lia o total de conclusões, a faixa de horário e o consumo cruzado daquela pessoa, uma linha de cada vez. O piso passou a valer para o recorte inteiro do professor — abaixo de cinco alunos distintos a tela não mostra número nenhum e diz por quê. Master e admin ficam de fora, porque o recorte deles é a base inteira e suprimi-la deixaria a equipe sem como validar o produto no beta. Junto saíram duas coisas menores do mesmo cartão: a trilha aparecia como `TRILHA-001` em vez do nome, e a jornada escrevia "a modalidade é nidra" em vez de "Yoga Nidra".

- **Dois testes meus não testavam nada, e o revisor provou por experimento.** Ele rodou a simulação com os oito efeitos APR zerados: duração média idêntica, Hatha e Nidra em 21 de 21 dias nos dois casos. Com os 20 minutos declarados da Ana a duração **não tem como variar** — o teto do MOT-03 é rígido —, então o critério de saída da fase estava marcado com base em asserções que passariam com o aprendizado inteiro desligado. Agora há uma Ana com uma hora livre, e dois testes que comparam a simulação com e sem os efeitos: a terceira semana precisa diferir, e as práticas de 10 minutos precisam sair do caminho. E o e2e das métricas, que semeava datas fixas contra uma janela que anda com o relógio, ficaria vermelho sozinho em meados de janeiro.

- **O simulador de três semanas (F6.6).** Uma função pura no motor, `simularSemanas`, roda 21 dias da Ana alimentando o histórico com o que ela mesma praticou — é o único teste do projeto que olha o motor ao longo do tempo, e por isso o único capaz de pegar um aprendizado que só funciona na primeira semana ou que afunila o app até sobrar uma prática. O critério de saída da fase se confirmou: 21 de 21 dias em 20 minutos, Hatha e Yoga Nidra em todos, e a descoberta aparecendo todo dia. As regras APR estreiam no sexto dia, nunca antes da ocorrência mínima de cada uma — o teste cobra isso regra a regra, lendo o mínimo da config em vez de fixar uma semana. **Duas suposições minhas caíram no caminho.** A primeira: escrevi que nenhuma prática se repetiria três dias seguidos, e o motor nunca prometeu isso — o freio de repetição é desconto (-15), não veto, e o APR-006 até premeia repetir; o que o teste cobra agora é o que importa de verdade, que a terceira semana não feche em volta de uma prática só. A segunda era um bug: o simulador lia `descoberta.id` quando a descoberta chega como `PraticaRecomendada` e o conteúdo mora em `.conteudo` — o cartão vinha sem destino e nenhum teste reclamava, porque o objeto existia. Tem teste próprio agora. `node scripts/simular.mjs` imprime a tabela dos 21 dias para quem quiser ler com os próprios olhos quando uma regra mudar.

- **As oito métricas no painel (F6.5, ADM-09).** Cada cartão traz a pergunta que a métrica responde, da seção 1 — número sozinho não diz o que fazer com ele. O professor enxerga só o que vem dos próprios conteúdos, e o recorte é feito pelo papel no servidor, nunca por parâmetro de quem chama: confiar a privacidade de alunos a uma query seria entregar a chave. **"Agregada" foi levado ao pé da letra:** métrica por conteúdo só sai com 5 ou mais alunos distintos, porque média de um aluno é o comportamento daquele aluno — um professor com um aluno veria, em "conclusão por duração", exatamente o que ele fez e quando. Quando a linha não aparece, a tela diz por quê: faltar gente é diferente de não ter acontecido nada. Dois testes guardam a fronteira: a resposta inteira não contém e-mail, id de aluno nem palavra de saúde, e o professor A não enxerga um evento sequer do conteúdo de B. A troca de recomendação sai zerada e assumidamente: o `TROCADA` existe no banco e o app nunca o emitiu.

- **Minha jornada (F6.4, EU-02).** Tela nova em `Eu`: o que o uso recente mostra, em frases. O motor **não escreve nenhuma delas** — devolve `{ id: 'OBS-horario', valor: 'noite' }` e a tela compõe o texto, a mesma divisão da camada de jornada e pela mesma razão: assim existe **um lugar só** onde a seção 9 é conferida por teste, e os testes estão lá — nenhuma frase afirma causa, nenhuma traz porcentagem, nenhuma cobra o que faltou. A observação de retomada é a que mais depende disso: ela celebra a volta e **não diz o tamanho da pausa**, porque "dez dias sem praticar" é boletim, e o JOR-002 já decidiu que não há punição por falha. Observação que o app ainda não saiba escrever não vira frase pela metade: fica de fora. Sem observações, a tela convida em vez de mostrar "0". Só conclusões entram; o que foi começado e não terminado não vira observação, senão a tela viraria cobrança.

- **O histórico que chega ao motor (F6.3).** Eram duas colunas — o id do conteúdo e o dia —, e o aprendizado lê sete. Agora atravessam duração, modalidade, professor, feedback, características e a hora de quem praticou, dentro da janela e do teto da config. O histórico também deixou de ser só conclusões: `INTERROMPIDA` entra porque o APR-002 aprende justamente com o que não foi terminado. Essa mudança tinha uma armadilha, e ela era real — `contarNaSemana` e o freio de repetição contam linhas, então quem parasse aos três minutos passaria a contar como sessão feita e **a meta semanal do JOR-002 subiria para quem mais desiste**. Os dois passaram a filtrar por conclusão, com teste que falhava antes (5 sessões em vez de 2). `diasAtras` e `foiConcluida` saíram para um módulo próprio, `historico.ts`: deixá-los em qualquer um dos três arquivos punha os outros dois a importar de um vizinho que já importava de volta.

- **O motor aprende com o uso (F6.1 e F6.2).** As oito regras da aba 06 da Matriz entraram como **modificadores de ranking**, e não como mudança no perfil gravado: assim "um evento isolado nunca muda o perfil" é verdadeiro por construção, cada ponto carrega o ID da regra até a auditoria do MOT-10, e mudar de hábito muda a recomendação no dia seguinte em vez de ficar gravado. Duas colunas da Matriz estavam sem número e viraram config editável no painel: recência "Alta" = 30 dias, "Média" = 90. As proteções são o que mais pesa no desenho — APR-001 não empurra prática que não cabe no tempo declarado hoje; APR-002 relata que a pessoa não chega ao fim das longas e **não diz por quê**, porque pode ter sido horário, professor ou intensidade; APR-003 fica suspenso quando a segurança está em atenção, mas APR-004 não, porque subir a demanda é o risco e baixar nunca foi; APR-005 premia **um** professor e **uma** modalidade, senão quem só pratica com a mesma pessoa veria o ranking inteiro ganhar o mesmo empurrão e a descoberta perderia todo dia; e a soma de todas tem teto de 12 pontos, para o aprendizado não passar o peso do estado do dia. Um teste por regra, com o ID no nome.

- **A coluna lateral mostrava só a primeira aba (F5.7).** Uma auditoria no navegador com Playwright, antes de abrir a Fase 6, mediu o que os testes não alcançavam: de 1024px a 1920px, cada `ion-tab-button` ficava com a altura inteira da coluna — 731px —, e as seis abas empilhavam em mais de 4000px, com Praticar, Aprender, Ayurveda, Cozinha e Eu abaixo da dobra. No computador não dava para trocar de aba. A causa é o `height: 100%` que o Ionic dá ao botão, certo no rodapé e errado em coluna; um `min-height` não anula um `height`. Agora a aba tem a altura do seu conteúdo, com piso de 48px de alvo de toque: as seis ficam entre 18px e 434px, visíveis e clicáveis. No celular nada mudou. O resto da auditoria passou limpo — 19 telas nas duas resoluções, sem vazamento horizontal, sem nada escapando da medida de leitura de 660px, sem imagem quebrada, erro de console ou resposta 4xx/5xx.

### 24/12/2026 — Fase 5

- **O que a revisão final da Fase 5 achou.** Três defeitos que os testes das tarefas não pegavam: (a) o `POST /revisao` barrava o curso sem aula, mas **a edição não passava por ele** — esvaziar um curso aprovado ou em revisão publicava uma capa com título que o aluno abre em nada; (b) o lembrete escolhido **não voltava no aparelho novo**, porque a escolha viaja no perfil e o agendamento é local, e só a tela de Configurações agendava; (c) **"Baixar meus dados" não fazia nada no Firefox** e em parte dos WebViews — âncora fora do documento — e podia salvar arquivo vazio, por revogar o endereço no mesmo instante do clique. E o teste de acessibilidade, que lê o disco, quebrava o `build` do app: o `npm run typecheck | tail` escondia o erro, porque o código de saída do cano é o do `tail`.
- **Minhas anotações (P-06).** A política de privacidade publicada prometia guardar "textos que você escreve em Minhas anotações", e não havia onde escrever — agora há: tela em `Eu`, com escrever, reler, reescrever e apagar. A nota pode ficar presa a uma prática. É dado do titular: sai no pacote do EU-05, some com a conta (AUTH-07) e **não** some quando a pessoa apaga os dados de saúde — anotação não é condição nem leitura ayurvédica. Editar ou apagar a nota de outra pessoa devolve 404, e não 403: dizer "existe, mas não é sua" já conta que ela existe.
- **Material para a revisão de textos (F5.9).** `scripts/extrair-textos.mjs` varre os templates e monta [textos-do-app.md](textos-do-app.md): 514 frases em 50 telas, uma seção por tela, com a coluna de ponto de atenção marcando o que a seção 9 cobra — promessa de resultado, Ayurveda sem a moldura de leitura tradicional, número com cara de precisão, cobrança e proibição. A marcação é alerta, não veredito. **O F5.9 continua aberto**: a revisão em si é dos professores master, como o F4.4 espera o aparelho.
- **Acessibilidade básica (F5.8).** Três regras passaram a ser varridas no código inteiro, e não conferidas tela a tela: nenhum tamanho de fonte em `px` (ignora a letra que a pessoa escolheu no sistema), nenhum botão só de ícone sem `aria-label`, e nenhum texto nas duas cores claras da paleta. A tabela de contraste achou `--life-azul-claro` em 3,3:1 e `--life-verde-claro` em 3,7:1 sobre os fundos da marca: boas para faixa decorativa, insuficientes para texto — os seis links que as usavam passaram para `--life-azul` (6,7:1).
- **Versão para computador (F5.7).** A partir de 1024px a navegação sai do rodapé e vira a coluna da esquerda, e a janela do app cresce o bastante para o menu e o conteúdo caberem lado a lado. O texto não acompanha a janela: o conteúdo fica numa medida de leitura centralizada, senão cada linha passaria de cem caracteres. Abaixo de 1024px nada muda — a barra de seis abas embaixo é o alcance do polegar. A troca acompanha o `resize`, porque no navegador a janela muda de tamanho sem recarregar.
- **Curso e aula no painel (F5.1b).** O professor cadastra o curso e as aulas na mesma ficha — a aula não tem vida própria no fluxo de aprovação, e um formulário por aula faria o master receber meio curso. A ordem da lista é a ordem no app (EDU-02), a ficha barra o envio à revisão sem nenhuma aula, e editar um curso aprovado guarda a edição como pendente sem tirar do ar o que já está publicado (F3.10). A fila do master ganhou o quarto tipo.
- **Eu: progresso, privacidade e perfil (F5.4 e F5.5).** "Meu progresso" soma práticas, dias seguidos, minutos, aulas e receitas, e a meta semanal escolhida em Eu finalmente alimenta o `frequenciaDesejada` do motor (JOR-002). A tela de Privacidade junta as três ações da LGPD: baixar meus dados em JSON, apagar só os dados de saúde e excluir a conta — a exportação separa o bloco `saude`, que vem vazio para quem não consentiu. "Editar perfil" passou a editar os sete blocos do cadastro, inclusive as condições de saúde, por uma rota nova (`GET /onboarding/saude`) que não existia e deixaria a tela mentindo.
- **Revisão de objetivo (EU-03).** Passados 30 dias do cadastro — ou da última resposta — a Home pergunta se o objetivo principal continua sendo aquele. A pergunta vem junto do `GET /eu/progresso`, lido uma vez por abertura do app: resposta vazia na quase totalidade dos dias não merece pedido de rede próprio.
- **Lembretes de prática e Configurações (NOT-01, EU-06).** Um lembrete por dia marcado, no horário escolhido, agendado pelo próprio aparelho (`@capacitor/local-notifications`), com texto de convite e nunca de cobrança. Trocar o horário cancela o anterior, e permissão recusada devolve o interruptor ao lugar em vez de deixá-lo ligado prometendo um aviso que não vem. "Sair da conta" mudou do Perfil para Configurações. **O F5.6 fica aberto** até o bloco **T02** do roteiro manual rodar no aparelho.
- **Ayurveda completo (F5.2).** O check-in semanal pergunta o que o diário não sabe — apetite, intestino e os sinais predominantes — e com isso **AYU-003, AYU-004, AYU-005, AYU-007 e AYU-008 ganharam fonte de dado**: até aqui, pitta era inalcançável e havia um teste provando a lacuna; ele virou o oposto. "Meu Ayurveda" separa a constituição declarada (prakṛti) da tendência de hoje (vikṛti), com contagem inteira de sinais e nenhuma porcentagem (AYU-001), e refazer a avaliação reusa a tela do passo 4 com `?refazer=1`.
- **Achado de privacidade:** três serviços procuravam o consentimento de saúde mais recente **entre os aceitos**, então encontravam o do cadastro mesmo depois da revogação — quem apagava os dados de saúde voltava a poder gravá-los sem consentir de novo. Agora vale a última linha do histórico, aceita ou não.
- **O limitador de login derrubava o próprio e2e de conta.** Cada teste fazia um login novo, e o 11º esbarrava no limite de 10 por 15 minutos (F2.7) — quebrando não o teste novo, mas o seguinte. Os testes que só precisam de um token agora compartilham um login.

### 24/12/2026

- **A revisão final da Fase 4, com contexto novo, achou 15 pontos — e os que valiam foram consertados na mesma passada.** Quatro requisitos estavam `[x]` sem acontecer: a Home **não reavaliava nada** depois que a pessoa praticava ou respondia a pergunta de contexto (a Home é página de aba, o Ionic a mantém montada, e o `onMounted` roda uma vez por sessão de app); quem já tinha sessão salva **não tinha o token migrado** para o cofre, e abria o app logado com tudo voltando 401; o motor comparava o histórico com o **relógio do servidor**, então quem praticou às 21h em BRT lia "você praticou isto ontem" na manhã seguinte; e a semente do HOME-06 nunca chegava ao motor, deixando a base inteira com a mesma descoberta. Cada conserto tem um teste que falhou antes de passar.
- **As duas telas de Ayurveda afirmavam leituras diferentes do mesmo dia.** O cartão da Home leva à orientação que o motor escolheu pelos sinais do check-in; a aba sorteava a dela, pela constituição. A aba passa a usar a etapa 8 do motor — o que fecha a decisão B desta fase. O sorteio continua, como chão de quem ainda não fez o check-in: calar junto deixaria a aba vazia.
- **O portão de testes escondia 21 testes.** Os dezoito arquivos de e2e subiam uma aplicação Nest cada um, em paralelo, e passavam das 100 conexões que o Postgres aceita; o worker que recebia o "too many connections" morria inteiro, e os testes dele **sumiam da contagem em vez de falhar**. A suíte fechava verde com 280 de 301. Agora rodam seis por vez, e são 722 testes no portão completo.
- **Três testes dos cards secundários não testavam nada:** um contava com o seed de desenvolvimento (que a CI não roda), outro tinha o corpo inteiro dentro de um `if` que nunca era verdadeiro, e o terceiro saía por um `return` antecipado. A suíte passou a criar o próprio acervo. De tabela: o card **"Aprenda hoje" só aparece para quem escolheu `ayurveda` ou `filosofia` como objetivo** — a etapa 7 casa o tema do curso com o objetivo do cadastro, e é só aí que os dois vocabulários se encontram.
- **A Fase 4 começou descobrindo que boa parte dela já estava feita — e que outra parte estava marcada como feita sem estar.** As etapas 7, 8 e 9 do motor (aula do dia, orientação ayurvédica, receitas) e a camada de jornada inteira **nunca tiveram um chamador**: o `/hoje` pedia a recomendação sem o acervo, e cada etapa que não recebe o seu acervo simplesmente não acontece. F1.14 e F1.16 estavam `[x]` desde a Fase 1. Agora o `/hoje` monta o acervo do banco e as quatro camadas respondem.
- **Nem todo o acervo existe no banco, e isso degrada em silêncio.** `trilhaId` e `praticaRelacionadaId` na aula, `sinais` na orientação, `digestao` e `doshas` na receita: as colunas não existem. O código anota campo por campo onde o valor é um lugar vazio esperando migração, para ninguém concluir que a regra está errada quando ela só está sem dado.
- **O `ResultadoDia` ganhou `descoberta` e `jaPraticouHoje`**, e com eles o HOME-05 e o HOME-06 passaram a ter fonte de dados. De tabela: o motivo do modificador de repetição dizia "Você praticou isto **ontem**" para quem praticou de manhã e abriu a Home à tarde — a faixa pega 0 e 1 dia, e o texto não separava os dois.
- **O consentimento de saúde (ONB-03) nunca existiu.** O app deduzia a autorização de a pessoa ter marcado alguma condição: a pergunta era a própria resposta. Agora é tela própria, com a caixa desmarcada, o Continuar desligado até marcar, e um "Pular" que registra a recusa e avisa, **antes**, que as recomendações ficam mais conservadoras. Pular o consentimento não pula o onboarding — as etapas 4, 5 e 6 não têm nada de saúde.
- **A experiência por área (ONB-02) não era por área.** A tela tinha uma escala própria de cinco degraus ("Estou começando", "Pratico há vários anos", "Sou professor(a)") e gravava o mesmo nível em todas as áreas que a pessoa dizia conhecer. Agora são as sete áreas do requisito, cada uma com Nunca/Básico/Regular/Experiente. O tradutor da API mantém os valores antigos: há contas gravadas com eles.
- **A tela de objetivos nascia com três marcados**, herdados do protótipo — quem só tocasse em Continuar cadastrava objetivos que nunca escolheu.
- **O feedback pós-prática não cumpria o PRA-05.** O requisito diz "opcional" e a API exigia a resposta de "Gostei": pular virava erro 400. A terceira pergunta ("Melhor / Igual / Pior") não existia, e o enum de eventos tinha três dos cinco tipos que o PRA-06 lista. Agora a tela de feedback tem os rótulos exatos do requisito, tocar duas vezes desmarca, e a ficha da prática registra quem começou e quem parou no meio, com o tempo.
- **O token de sessão saiu do armazenamento comum** para o cofre do sistema (`@aparajita/capacitor-secure-storage`). Só o token: nome, e-mail e papel seguem em `Preferences`, porque não são segredo.
- **Nasceram o resumo do perfil (ONB-07) e a retomada do onboarding (ONB-08).** O resumo mostra uma linha por etapa e cada uma volta para a sua tela; a linha de saúde diz **quantas** condições, não quais. A tela de boas-vindas passa a dizer "Continuar de onde parei" quando há onboarding pela metade.
- **A `DailyCheckinPage.vue` foi apagada:** 555 linhas para onde ninguém navegava, com um `concluirCheckin()` que só chamava `router.push`. O check-in que funciona é o da própria Home.
- **Projeto Android gerado** com o Capacitor 8. O `com.life.app` fica como está até o Leonardo confirmar — trocar depois obriga a reinstalar em todo aparelho de teste.

### 23/12/2026

- **A revisão final da Fase 3, com contexto novo, achou seis defeitos reais** — e um sétimo apareceu durante o conserto. O pior: **o editor de pesos não conseguia salvar nada.** A tela devolvia à API a configuração inteira que tinha lido, com as regras `SEG-` e `EST-` junto, e a API recusa essas duas por princípio — todo clique em Salvar dava 400 falando de regras que o admin nem vê. O teste da tela não pegava porque o mock omitia exatamente as duas chaves que a API real devolve.
- **Dois botões ainda tiravam conteúdo do ar, pelo mesmo buraco do F3.10.** "Enviar para revisão" e "Devolver", usados em algo já publicado, mexiam no status da linha no ar em vez da edição pendente. Agora a API recusa os dois casos e o botão some da ficha quando não há o que revisar.
- **Desmarcar "entra no rodízio" não aposentava a orientação:** o `ativo` ia para o rascunho pendente e esperava aprovação, enquanto a ficha mostrava a caixa desmarcada e o app seguia exibindo a orientação. O teste que dizia cobrir isso escrevia direto no banco, pulando a rota. `ativo` passou a ser gravado na hora, por ser rodízio e não texto.
- **`lerConfig` apagava, em silêncio, todo ajuste que o corpo não mencionasse.** Com `target: ES2023`, uma propriedade opcional de DTO existe valendo `undefined`, e o espalhamento punha esse `undefined` por cima do valor gravado. Era determinístico, não corrida: salvar um peso zerava os outros parâmetros de topo. Achado ao investigar o item anterior.
- **O editor também ganhou:** recusa com 400 uma penalidade de tempo acima do peso do estado do dia (seria o MOT-03 ao contrário, com as duas somas em 100 e nada na tela avisando); nova tentativa quando duas pessoas salvam junto, em vez de 500; e um teste que dispara se o índice de "uma só versão vigente" sumir — ele é SQL cru, invisível ao `schema.prisma`, e um `migrate dev` futuro proporia apagá-lo.
- **Fase 3 concluída.** O guia de catalogação de 1 página está em [guia-de-catalogacao.md](guia-de-catalogacao.md), escrito para quem cadastra — não para quem programa.
- **Editor de pesos do motor (F3.11, ADM-08).** O admin ajusta os números, vê a soma de cada grupo mudar enquanto digita e só consegue gravar com 100; cada gravação cria uma versão nova, e qualquer versão do histórico volta ao ar por um botão. As regras `SEG-` e `EST-` são recusadas com 400: elas são segurança, não ajuste fino. `be4ee04`
- **O motor passou a ler a configuração do banco (F3.11).** O `/hoje` busca a versão vigente a cada recomendação e grava na recomendação qual versão usou. Antes disso, o `EngineConfig` **nunca tinha saído do código**: o F2.2 estava marcado pronto, mas não havia tabela nem linha de seed, e `versaoConfig` gravava a constante `"v1"` em tudo. `1e0678f` `50793ad` `6d9d736`
- **Receitas e orientações ayurvédicas no painel (F3.7, ADM-07).** Fecha a pendência P-08 — receita só entrava pelo seed. As duas ganharam `status`, autor e comentário de revisão, as rotas do app passaram a filtrar `APROVADO`, e a fila do master passou a somar os três tipos (só enxergava prática). `5da8fa7` `1c008a4` `d6ba087` `fa88e8b`
- **O F3.10 estava marcado pronto e fazia o contrário do que promete.** Editar um conteúdo aprovado gravava por cima das colunas e punha `EM_REVISAO`; como o app só mostra o que está `APROVADO`, **corrigir uma vírgula tirava a prática do ar e apagava o texto aprovado**, e devolver a edição não desfazia nada. Nenhum teste cobria. A edição pendente passou a viver num `rascunhoPendente` nos três modelos, com a versão publicada intacta até o master decidir. Consertado antes de replicar o fluxo nas receitas. `b13858f` `4b0205c`
- **Bug de produção achado por uma suíte e2e em paralelo.** O gerador de id do painel (`PRAT-`, `REC-`, `AYU-`) pegava "o maior em ordem alfabética" e lia o sufixo com `Number()`: um id fora do padrão numérico virava `NaN`, e o próximo cadastro batia em 400 depois de cinco tentativas. Extraído para `proximo-id.ts` com teste próprio. `1c008a4`

- **Revisão final da Fase 1, com contexto novo, achou seis defeitos reais** — nenhum crítico — e todos foram consertados com teste que reproduz antes: a meta semanal desabava para 1 quando uma sessão velha entrava no divisor ("7 de 1" na tela); a trilha podia reoferecer a aula recém-assistida, dependendo da ordem em que o banco devolvesse duas conclusões do mesmo dia; `lerConfig` com `pesos` parcial zerava o score inteiro em `NaN` e a recomendação virava o primeiro item do catálogo; uma data impossível no histórico escapava como `NaN` até a resposta; `OrientacaoDoAcervo.sinais` estava documentado no tipo e nunca era lido; e a ligação da etapa 8 passava verde mesmo trocada por `undefined`. `acd4f2e`
- **Fase 0 concluída.** A `main` fechou verde no GitHub. O `ci.yml` já existia completo desde o começo — o que faltava era o repositório passar nele.

- **Fase 1 concluída.** O motor ganhou as etapas 7, 8 e 9 da aba 08 e a camada de jornada, cada uma em arquivo próprio e costuradas no `recomendarDia` por um `acervo` opcional — quem chama sem acervo recebe exatamente o que recebia. `a1a9e55`
- **Motor de jornada (F1.16, MOT-19).** JOR-001, 002, 004, 005 e 006. Devolve só números e IDs de regra: "sem punição por falha" é mais fácil de garantir não havendo frase para cobrar. A semana são os últimos sete dias, não a do calendário. `af763b7`
- **Cozinha Hoje (F1.14, MOT-17).** Alergia é filtro que não negocia, aplicado antes do ranking; `normalizarAlergeno` resolve "Glúten" contra "gluten" dos dois lados. A contagem de excluídas não revela quais receitas saíram — seria dado de saúde sem necessidade. `6173e41`
- **Ayurveda Hoje (F1.14, MOT-16).** Confiança é contagem de sinais, nunca porcentagem (AYU-001). Descobriu-se que **cinco dos oito sinais do Bloco 4 não são perguntados em lugar nenhum**, e com isso pitta é inalcançável até o F5.2. Preso por teste que falha quando a fonte chegar. `809c4ec`
- **Aprenda Hoje (F1.14, MOT-15).** Ordem de preferência, não ranking: trilha (JOR-005), aula ligada à prática do dia (APR-007), tema declarado (MOT-15). `04ad083`
- **Seções novas da EngineConfig.** `aprender`, `ayurveda`, `cozinha` e `jornada`, com `lerConfig` preenchendo o que falta: a config é persistida e editável no painel, então a versão guardada é sempre mais velha que o código. `0da2bfa`
- **Tipos do acervo em `shared`.** `AcervoDoDia` e os quatro resultados; `SaudeUsuario.alergias` e `PerfilUsuario.frequenciaDesejada`. `e5137b3`
- **CI destravada (F0.11).** O `ci.yml` já existia completo; o que faltava era o repositório passar nela. Três consertos: o `PATCH` de termo da cozinha aceitando ficha parcial, o Prettier em 49 arquivos, e a suíte do vídeo semeando o próprio catálogo em vez de pegar carona na de `catalogo`. `28e7437`, `f038724`, `81b86df`


### 23/12/2026 (assistir dentro do app)

- **O player virou nosso (F5.1c, EDU-07 + PRA-03).** Antes havia um `<iframe>` do YouTube e nada mais: sem progresso, sem retomada, e **nenhuma aula ou prática do seed tinha mídia**, então o player nunca pôde ser exercitado. Agora o vídeo toca na tela, retoma de onde parou e salva sozinho.
- **Dois motores, e isso é uma escolha, não uma limitação de pressa.** Vídeo nosso (MP4 hoje, HLS quando vier o Mux) ganha a barra completa — ±10s, velocidade, volume, tela cheia. O YouTube fica com os controles dele: sobrepor a nossa barra à deles vai contra os Termos de Serviço.
- **A duração real mora na linha de progresso, não na aula.** `duracaoMin` é o que o professor digitou; a regra dos 90% precisa do que o player mediu. Um campo só obrigaria os dois significados a conviver no mesmo número.
- **O progresso tem uma coluna por entidade, com chave estrangeira.** Prática (`Content`) e aula (`Lesson`) são coisas diferentes: um `conteudoId` genérico não teria FK para nenhuma das duas, e aula apagada deixaria progresso órfão. Um CHECK no banco garante que exatamente uma das duas é preenchida — conferido nos dois sentidos, sem alvo e com dois.
- **Não criei um `is_completed` próprio.** Quem responde "a aula terminou?" continua sendo o `LessonEvent`, que o "Continue estudando" já lê; os 90% escrevem esse mesmo evento. Dois lugares com a mesma resposta acabam discordando.
- **Desmarcar é `DELETE`, não a mesma rota alternando.** Com alternância, um toque repetido numa conexão ruim desmarcaria o que a pessoa acabou de marcar, e ninguém teria como saber que foi engano.
- **A trava que impede o pior defeito possível:** um `<video>` avisa tempo zero enquanto carrega e enquanto procura a posição salva. Sem ela, abrir uma aula já começada gravaria zero por cima do progresso — a retomada seria destruída pelo ato de abrir a tela. Há teste para isso, e para a duração zero, que concluiria toda aula no primeiro envio.
- **"Continuar assistindo" não é o "Continue estudando".** Aquele mostra a próxima aula de um curso em andamento, que a pessoa talvez nem tenha aberto; este mostra o que ficou pela metade. Os dois aparecem na mesma tela, com nomes que os separam.
- **O Praticar ganhou player e retomada, mas não "concluir".** Concluir prática grava `PracticeEvent`, que é o histórico de onde o motor tira as recomendações, e vem junto do feedback pós-prática do PRA-05. Metade disso agora deixaria o motor aprendendo com registro incompleto. Fica no F4.13.
- **O seed usa MP4 públicos conferidos respondendo**, porque os mais citados morreram: o bucket `gtv-videos-bucket` do Google devolve 403 e o `test-videos.co.uk` devolve 404. São trailers e animações livres — material de teste, **não serve para demonstrar ao Marcos**.
- A semeadura dos cursos estava duplicada entre o seed e o teste de ponta a ponta, e só um dos dois teria ganhado vídeo. Virou `semearCursos`, como já tinha sido feito na Cozinha.
- 383 testes passando (eram 332), com 31 novos de ponta a ponta e 20 de regra pura. Conferido no navegador: toca, salva aos 16 segundos, salva de novo ao sair e reabre em 0:13.

### 23/12/2026 (a logo no canto das abas)

- **A logo passou a assinar o canto superior direito das abas** — Praticar, Aprender, Ayurveda, Cozinha e Eu —, em 38 px, num componente só (`MarcaDoTopo.vue`). O canto direito do cabeçalho é o único espaço livre e constante do app.
- **A aba Hoje ficou de fora:** aquele canto é do avatar, e dois donos do mesmo lugar não cabem. Ela continua com a marca d'água do anel, a 6%.
- **O cabeçalho das abas virou uma linha de dois** (texto à esquerda, marca à direita) em vez de a logo ficar posicionada por cima: assim um título comprido quebra antes da marca, em vez de passar por baixo dela.
- **A marca d'água saiu da aba Ayurveda**, onde ficaria atrás da logo nova, no mesmo canto.
- Antes disto, tentei a logo na **assinatura do rodapé**, no lugar do lótus. Leonardo não aprovou e as mudanças foram desfeitas.

### 23/12/2026 (aba Ayurveda)

- **A aba Ayurveda saiu do nada (F5.2a, AYV-03)**, antecipada da Fase 5: "Ayurveda hoje" com a orientação do dia, a dica rápida e a tela "Entenda por quê". Era um `PlaceholderPage`.
- **A explicação é dois blocos, não um texto só.** O AYV-03 pede separar tradição de evidência biomédica, e a seção 9 manda identificar Ayurveda sempre como leitura tradicional — num campo único as duas chegariam ao aluno com o mesmo peso. O campo da fisiologia é **opcional**: orientação sem leitura biomédica honesta fica sem o bloco, porque inventar uma seria exatamente o que a regra proíbe.
- **O dosha já existia:** `constituicao`, do passo 4 do cadastro (ONB-05). Mantive os slugs minúsculos que o banco já usa, em vez das maiúsculas do pedido, para não haver duas grafias da mesma coisa.
- **Quem pulou o passo 4 recebe conteúdo, não uma tela vazia.** As orientações `geral` existem para isso, e a tela diz que responder o perfil aproxima a leitura — sem virar cobrança. Um teste cobre esse caminho.
- **O sorteio é preso ao par pessoa + dia**, com o mesmo helper do "Aprenda hoje". Sementes diferentes para orientação e dica: com a mesma, as duas andariam em par e repetiriam juntas. Quatro testes guardam isso — não muda no mesmo dia, troca na virada, e duas pessoas não veem sempre o mesmo.
- **Seis testes de linguagem sobre o conteúdo do seed**, antes de qualquer tela: nada promete resultado, nada traz porcentagem, e o bloco de fisiologia não pode falar em doṣa. O primeiro deles **pegou uma frase minha** — "a tradição trata a refeição como..." — e reescrevi o texto em vez de afrouxar a regra.
- **Fotos:** capa desenhada por dosha, com `imagemUrl` pronto no banco e na tela. Decisão combinada depois do que aconteceu na Cozinha, onde inventar URLs do Unsplash de memória trouxe imagem errada em cerca de 40% dos casos. Foto que falha ao carregar também cai na capa desenhada, em vez de deixar o retângulo cinza no maior elemento da tela.
- **O resto do F5.2 continua na Fase 5:** Meu Ayurveda (AYV-01), check-in semanal (AYV-02) e refazer o questionário (AYV-04).
- 19 testes novos; **332 no total** (185 ponta a ponta na API).

### 23/12/2026 (categorias e objetivos da Cozinha no banco)

- **Categoria e objetivo de receita saíram do código e viraram tabela (COZ-04, F5.3d).** O painel ganhou a tela **Cozinha**: criar, renomear, reordenar, desativar e apagar; o app carrega os chips da API em vez da lista fixa que tinha.
- **A migração religou as 18 receitas já cadastradas** pelo slug que elas guardavam, antes de derrubar as colunas antigas. Conferido no banco: as mesmas contagens por categoria (3/5/3/2/3/2) e por objetivo (Digestão 10, Energia 6, Sono 4, Proteína 5, Leveza 6, Imunidade 4).
- **O slug nasce do nome, não é digitado.** É o slug que o app manda no filtro; deixar os dois divergirem só criaria "Café da manhã" filtrando bebidas.
- **Apagar termo em uso é recusado, não avisado.** A chave estrangeira levaria as receitas junto. Para aposentar sem quebrar nada existe `ativo: false` — o app para de oferecer o filtro e a receita continua.
- **Termo desativado responde 400 no filtro**, como um que nunca existiu: senão um link antigo continuaria entregando a lista depois de a equipe tirar o filtro do ar.
- **Não entregue: o "+ Nova categoria" dentro do formulário de receita.** Esse formulário **não existe** — receita ainda só entra pelo seed. Virou a pendência **P-08**; o cadastro dos termos ficou em tela própria.
- **A semeadura da cozinha virou função única**, usada pelo seed e pelos testes: eram duas cópias, e mudar o formato da receita quebrava o teste num lugar que ninguém lembrava de olhar.
- **Os testes ponta a ponta deixaram de falhar por relógio:** cada arquivo sobe uma aplicação Nest inteira, os onze sobem juntos, e os 10s que o vitest dá por padrão faziam a suíte passar ou falhar conforme a máquina estivesse ocupada. O limite subiu para 60s — continua existindo, só dispara quando algo travou de verdade.
- 9 testes novos; **313 no total** (172 ponta a ponta na API).

### 23/12/2026 (alergias, salvar receita e avisos)

- **O cadastro passou a perguntar alergias** (passo 6, opcional, com "Não tenho alergias" e "Pular"), e a aba Eu ganhou **Editar perfil** para preencher ou mudar depois. Isso **fecha a metade do ONB-06 que nunca existiu** e, com ela, o **COZ-01**.
- **Decisão de segurança registrada:** a especificação pedia mostrar a receita com selo e um filtro opcional para ocultar; o COZ-01 manda nunca mostrar. Ficou **esconder por padrão, com botão visível para mostrar mesmo assim** — e, mostradas, elas vêm sempre com o selo na lista e o banner no detalhe, antes de qualquer ingrediente.
- **"Não tenho alergia" é diferente de "pulei".** O banco guarda os dois casos (`alergiasRespondido`), senão o app ou insiste com quem já respondeu, ou — o erro perigoso — trata quem pulou como quem não tem alergia nenhuma.
- **Minhas Receitas (COZ-03):** salvar e remover com o mesmo toque, resposta imediata na tela e volta atrás se a chamada falhar. Receita salva que depois vira conflito **continua guardada, mas avisada** — tirá-la sem dizer nada seria perder a receita da pessoa.
- **A regra de esconder vale em todos os caminhos**, não só na lista inicial: busca, categoria, objetivo e destaque. Um teste cobre os quatro, porque regra de segurança que vale só numa tela não vale nada.
- **Não entregue: as fotos reais das receitas.** Ver a nota abaixo.
- 9 testes novos; 163 ponta a ponta na API.

### 23/12/2026 (aba Cozinha)

- **A aba Cozinha saiu do nada (F5.3, COZ-01 parcial e COZ-02),** antecipada da Fase 5: busca, grade das 6 categorias, "Para você hoje", chips dos 6 objetivos, "Aprenda na cozinha", as duas telas de "Ver todos" e os detalhes. Tocar numa categoria ou objetivo abre a lista já filtrada.
- **Receita e conteúdo de cozinha entraram como entidades próprias**, com 18 receitas e 7 conteúdos de teste. Todos os 6 objetivos e as 6 categorias têm receita — um teste cobra isso, porque filtro que abre lista vazia é pior do que filtro nenhum.
- **Os dois saberes ficam em campos separados (COZ-02):** "Nutrição & Fisiologia" e "Visão Ayurvédica" são colunas diferentes no banco e blocos diferentes na tela. Juntos num texto só, a leitura tradicional passaria por ciência.
- **O filtro de alérgeno (COZ-01) está escrito e ligado, mas não esconde nada:** o cadastro nunca passou a perguntar alergias (ONB-06). Enquanto isso **o COZ-01 não está cumprido** — virou F5.3c, e um teste documenta o buraco em vez de deixá-lo passar despercebido.
- **Um teste pegou o meu próprio texto:** a regra da seção 9 proíbe afirmar causa, e uma receita dizia "quando o frio reduz a vontade de beber água". Reescrita.
- **Colisão de CSS com escopo:** as classes de tom da grade de categorias vazavam para dentro do componente da capa e lavavam as cores — o elemento raiz de um filho recebe também o escopo do pai.
- 19 testes novos; 154 ponta a ponta na API.

### 23/11/2026 (auditoria de identidade visual)

- **Confronto das telas com as 15 referências de `docs/midias de flow/`,** com as cores amostradas dos arquivos em vez de estimadas no olho. Cinco divergências reais, todas corrigidas.
- **O verde das ações estava errado:** `#35705f` contra `#42624d` da referência — mais vivo e mais perto do ciano do que o desenho pede. Aparecia em todo botão principal, em toda opção marcada e na aba ativa.
- **As abas perderam a atmosfera da marca.** As telas de pergunta sempre tiveram paisagem, degradê e folhas; Hoje, Praticar, Aprender e Eu eram chapadas, e o app ficava genérico depois do cadastro. Agora têm a luz do alto e as folhas no canto, numa regra só. *Adaptação: sem a coluna de foto da referência, que ocuparia metade de um celular de 393px.*
- **Cartões de apoio** ("Por que esta prática?", "Dica rápida", ditado) saíram do creme alaranjado com borda para o cinza de areia sem borda. O creme ficou só nos avisos de segurança, onde chamar atenção é o objetivo.
- **Ícones dos blocos da prática** trocados pelos desenhos da marca, que já estavam em `assets/icones/praticas/` — eu vinha usando ionicons genéricos.
- **Regra de cor esclarecida no `decisoes.md`:** azul fora da conta (boas-vindas, login, cadastro), verde dentro do app. O documento dizia só "ações principais são azul sólido", que dava para ler das duas maneiras — e foi por isso que a aba Hoje ficou com dois botões azuis enquanto o resto do app usava verde.

### 15/10/2026 (aba Aprender)

- **A aba Aprender saiu do nada (F5.1, EDU-01 a EDU-06),** antecipada da Fase 5: "Aprenda hoje" com uma aula escolhida para o dia, "Continue estudando" com a próxima aula do curso em andamento, carrossel de cursos recomendados, dica rápida e "Ver todos os cursos" com filtros por tema, nível e tipo.
- **Curso e aula viraram entidades próprias.** A ficha de prática não servia: ela exige modalidade, cargas de segurança e objetivos do motor, que não dizem nada sobre uma aula de filosofia. Com isso o progresso por aluno (`LessonEvent`) é de conhecimento, separado do histórico de prática.
- **A aula do dia é sorteada, mas presa ao par pessoa + dia.** Sorteio a cada abertura faria o conteúdo trocar enquanto a pessoa olha a tela — não pareceria sorteio, pareceria defeito.
- **Os cursos recomendados saem dos temas que a pessoa marcou no cadastro.** Quem não marcou nenhum recebe os mais curtos, e a tela diz qual dos dois casos é.
- **O motor não entra aqui.** Ninguém se machuca assistindo a uma aula de filosofia, então não há filtro de segurança nem estado do dia: o que manda é onde a pessoa parou.
- **O arraste do carrossel virou peça compartilhada** entre Praticar e Aprender, em vez de duas cópias.
- **Teste de privacidade que daria alarme falso:** o `ADM-10` procurava as palavras proibidas como texto no JSON inteiro da lista de alunos — e "dor" aparece dentro de *Isadora* e *Salvador*. Uma aluna com esse nome quebraria o teste. Agora ele confere os campos, que é o que a regra diz.
- 28 testes novos; 135 ponta a ponta na API.

### 06/10/2026 (carrossel do "Para você")

- **A faixa parou de se comportar como slide.** O `scroll-snap` puxava sozinho para a borda do cartão mais próximo a cada movimento: arrastar um pouco saltava para o cartão inteiro. Saiu — agora ela para onde a pessoa soltou.
- **No computador dá para arrastar com o mouse.** Área de rolagem não se arrasta com ponteiro, só com a roda; quem olha um carrossel tenta puxar e nada acontece. Agora o ponteiro puxa, e no toque o navegador continua cuidando sozinho.
- **Arrastar não abre mais a aula que estava embaixo do dedo**, e clique parado continua abrindo. A captura do ponteiro só entra depois que vira arraste: capturada no apertar, o clique seguinte chegava na faixa em vez do cartão e nenhuma aula abria.

### 06/10/2026 (paleta e símbolos do modelo)

- **Os símbolos das áreas passaram a ser os do material da marca**, que o Leonardo colocou em `assets`. Vieram cinco; o de **relaxamento** não existia e foi desenhado aqui no mesmo peso de traço dos outros (~2,5% da largura) — quando chegar o definitivo, basta trocar o arquivo.
- **Paleta tirada da tela de referência, não estimada:** fundo `#f8fcff`, superfícies cheias `#f1f3ee` (cartões) e `#ecf1ed` (fichas), sem borda. Antes eram brancas com contorno, e o contorno pesava mais que o conteúdo. "Ver todos" passou do verde para o azul da marca, como no modelo.
- **Saiu o "em breve".** Toda área abre, mesmo sem aula; quem chega numa lista vazia lê o recado da própria lista. *Nota: enquanto não houver conteúdo de relaxamento e kriyās, esses dois caminhos levam a uma lista vazia.*

### 06/10/2026 (biblioteca do Praticar)

- **A aba Praticar virou biblioteca (F4.10, PRA-01).** Abre com busca por nome, as **seis áreas em cartões** — tocar numa abre a lista só com ela —, a faixa **"Para você"** em carrossel e atalhos por objetivo. Veio de tela de referência do Leonardo.
- **Relaxamento era uma porta sem nada atrás.** O PRA-01 lista as seis áreas da biblioteca e essa é uma delas, mas ela nunca entrou na lista de áreas da ficha: nenhuma prática podia ser cadastrada como relaxamento. Entrou na API e no painel.
- **O "Para você" usa o objetivo que a pessoa declarou no cadastro**, com o principal pesando o dobro dos secundários. Quem não preencheu o perfil não recebe uma lista genérica com nome de personalizada: a faixa some.
- **Área e objetivo oferecidos saem do catálogo.** Área sem aula nenhuma aparece marcada como "em breve" e não abre — atalho que leva a lista vazia é pior do que atalho nenhum.
- **Símbolos próprios para as seis áreas**, desenhados em SVG: guerreiro para os āsanas, o sopro irradiando para o prāṇāyāma, o sentado para a meditação, o deitado com a lua para o Yoga Nidra, o deitado com as ondas para o relaxamento e a espiral para os kriyās. O pacote do Ionic não tem nada parecido — o que mais chegava perto eram símbolos genéricos que não diziam nada a quem pratica.
- 8 testes novos; 113 ponta a ponta na API.

### 06/10/2026 (largura no navegador)

- **A barra de rolagem deixou de reservar coluna.** No Chrome do Windows ela é das clássicas e comia ~17px da direita do conteúdo; como a navegação e a assinatura ocupam a largura inteira, as duas corriam por baixo dessa coluna — a rolagem terminava no meio da tela e o rodapé seguia adiante. Num celular a rolagem é flutuante e isso não acontece; agora fica igual no navegador. Rolar com a roda, o dedo ou o teclado continua funcionando.
- **Nota:** o `jornada-completa.e2e-spec` falhou uma vez e passou na rodada seguinte, sem mudança no código. Fica anotado como intermitente, para investigar se repetir.

- **No navegador em janela larga o app se esticava de ponta a ponta.** A capa da prática virava uma faixa de quase dois mil pixels, e a navegação e a assinatura iam até a borda da janela, passando por cima da coluna da barra de rolagem. Em tela de 620px para cima ele passa a ocupar a largura de um celular (480px), centralizado, com o fundo da marca em volta. No celular nada muda.

### 06/10/2026 (rodapé fixo)

- **A assinatura da marca passou a ficar presa embaixo, logo abaixo da navegação**, em vez de no fim do conteúdo de cada tela. Antes ela só aparecia para quem rolasse a página até o fim — e em tela curta não aparecia nunca. Agora é uma faixa só, do app inteiro, e as telas de dentro das abas deixaram de carregar a sua cópia.
- **Correção da primeira tentativa:** pôr a faixa dentro do `ion-tabs` não funcionou. O `ion-tabs` é `position: absolute` com `height: 100%`, então cobria a tela toda e o conteúdo da página era pintado por cima do lema — que sumia. Agora o `ion-tabs` tem uma moldura própria: o absoluto dele mede contra ela, e a moldura divide a altura com a assinatura. Medido em janelas de 235, 400, 620 e 852 px de altura.

### 06/10/2026 (tela da prática)

- **A tela que abre ao escolher uma prática foi refeita (PRA-07, novo).** Capa com o play, título, professor, modalidade e nível, a prática dividida em blocos com os minutos de cada um, o botão "Iniciar prática" e o rodapé da marca. Veio de tela de referência do Leonardo.
- **A divisão em blocos é informação nova.** Não dá para deduzir da duração quanto tempo de prāṇāyāma uma aula tem — quem sabe é o professor. Virou campo da ficha no painel, e **a API recusa blocos que não somem a duração**: a tela diria ao aluno uma coisa que a aula não cumpre.
- **O "por que esta prática?" só aparece quando a prática é a recomendada do dia.** Quem escolhe sozinho na aba Praticar não recebeu indicação nenhuma; nesse caso a tela mostra o que a prática trabalha, sem fingir que foi escolhida para a pessoa.
- **O vídeo só é carregado quando a pessoa toca no play** — antes o iframe do YouTube subia junto com a tela, contatando o Google mesmo de quem só estava olhando a aula.
- **Tema escuro do Ionic desligado.** Nenhuma tela do LIFE tem versão escura: num celular no modo escuro, só a barra de abas escurecia e destoava de todo o resto. A barra passou a seguir a paleta da marca, com o item atual em verde.
- **Teste que apodrecia pelo calendário:** o MOT-07 da jornada usava datas fixas de 01/10, e o motor conta os dias a partir do relógio — a "prática de ontem" virou "cinco dias atrás" e o teste passou a falhar sozinho. Agora as datas são relativas a hoje.
- 8 testes novos; 105 ponta a ponta na API.

### 02/10/2026 (trilhas)

- **Trilha virou tabela (F3.6, ADM-05).** Era um texto que o professor digitava em cada ficha: `TRILHA-MOB-1` em vez de `TRILHA-MOB-01` tirava a aula da sequência sem erro, sem aviso e sem ninguém perceber — o motor simplesmente deixava de oferecer a continuação (PER-008). Agora a trilha tem nome, descrição, número de aulas e pré-requisito, e a ficha da prática escolhe numa lista.
- **A posição deixou de ser digitada.** A tela da trilha manda a lista inteira na ordem e a API numera de 1 em diante, então buraco e repetição deixaram de ser possíveis. Salvar a ficha de uma aula para corrigir o título não reembaralha mais a sequência.
- **Pré-requisito não fecha ciclo:** "A exige B" e "B exige A" entravam as duas sem reclamar, e nenhuma das trilhas abriria nunca. A lista de pré-requisitos já nem oferece quem fecharia o círculo.
- **A trilha cobra o que falta:** quantas aulas faltam para o total e quantas ainda não foram aprovadas — aula não aprovada não chega ao aluno.
- **Corrida no gerador de id (achada pelo teste novo).** O id saía de "o último `PRAT-` mais um": dois professores clicando em "Nova prática" no mesmo instante escolhiam o mesmo número e um levava erro 500. Agora pega o próximo livre e tenta de novo.
- **Migração sem perder nada:** a trilha que já existia no catálogo virou registro com as duas aulas na ordem, e o seed passou a criar as trilhas antes das práticas — sem isso, repovoar um banco limpo quebraria na chave estrangeira.
- 17 testes novos; 100 ponta a ponta na API.

### 01/10/2026 (limite de tentativas)

- **A tela mostrava `ThrottlerException: Too Many Requests`.** Era a mensagem crua do NestJS, em inglês e com o nome da classe dentro, chegando inteira ao aluno. Agora o F2.7 responde em português e diz quanto falta: *"Muitas tentativas em pouco tempo. Tente de novo em 12 minutos."*
- **Cadastro passou de 5 para 10 tentativas por hora.** O limite conta toda tentativa, inclusive a que nem chega ao banco (senha curta, e-mail já usado), então quem errasse três vezes ficava trancado para fora do próprio cadastro — e numa rede compartilhada as pessoas gastavam as tentativas umas das outras.
- 4 testes novos.

### 01/10/2026 (painel do master)

- **Conta de equipe não entra mais no app de aluno.** O Marcos entrava e via o check-in de sono, dor e humor — perguntas que não fazem sentido para quem cataloga aulas. Agora o login do app recusa professor, master e admin e explica que o acesso deles é pelo painel.
- **Painel ganhou o Início:** o que precisa da atenção do master (práticas esperando revisão, aprovadas sem vídeo, devolvidas) e os números do catálogo e dos alunos.
- **Lista de alunos (ADM-10):** nome, inscrição, se confirmou o e-mail e quantas práticas fez. **Nada de saúde** — nem condições, nem dor, nem check-in; a própria tela diz isso, e um teste garante.
- **Aulas com vídeo são marcadas na lista do app.** O vídeo não aparecia porque as 22 práticas do catálogo de teste não têm nenhum; agora dá para ver quais têm antes de abrir.
- 4 testes novos; 83 ponta a ponta na API.

### 01/10/2026 (vídeo)

- **P-03 revisto: começamos pelo YouTube**, por escolha de Leonardo. O Mux continua registrado como o destino quando o app sair do começo.
- **O professor cola o link no painel** (watch, youtu.be, embed, Shorts ou o identificador puro) e o banco guarda **provedor + identificador**, nunca a URL — é o que torna barata a troca depois.
- **Player na ficha da aula**, em `youtube-nocookie.com` e sem vídeos relacionados no fim: ninguém termina uma prática e cai num vídeo de terceiros.
- **Consequência registrada:** o **PRA-04 (áudio com a tela bloqueada) fica impossível enquanto for YouTube** — os Termos deles reservam isso ao Premium. É a razão mais forte para a troca futura, mais que o preço.
- Links que não dão para ler são recusados na hora, em vez de virar prática sem vídeo. 7 testes da leitura do link.
- **Corrigido:** desde o AUTH-02, as contas de equipe criadas pelo comando nasciam sem e-mail confirmado — e **nenhum professor conseguia entrar no painel**. Agora nascem confirmadas: quem cria a conta é a administração, que já sabe de quem é o e-mail.

### 01/10/2026 (Fase 2 fechada)

- **Fase 2 concluída.** Faltavam seis tarefas; todas prontas.
- **Swagger em `/docs` (F2.4)**, só fora de produção: a documentação descreve todas as rotas, inclusive as de conta, e não precisa estar no ar.
- **Pergunta adaptativa (F1.15, F2.17, MOT-18/CTX-001):** o motor pergunta sobre refeição recente **só quando a resposta mudaria a escolha** — se a melhor prática fosse a mesma dos dois jeitos, ele cala e recomenda. Quem responde que comeu há pouco não recebe prática que pede estômago vazio.
- **Eventos de uso e feedback (F2.18):** iniciada, concluída e trocada, mais a avaliação de depois da prática.
- **Corrigido:** o histórico que o motor usa passou a vir dos **eventos de conclusão**. Antes ele supunha que a prática recomendada tinha sido feita; agora só conta o que a pessoa concluiu de verdade.
- **Jornada completa testada (F2.19 a F2.21):** cadastro → confirmação do e-mail → onboarding → check-in → prática do dia → conclusão → feedback, mais a dor reaplicando a segurança e a garantia de que saúde não aparece nos logs.
- **Provedor de vídeo escolhido (P-03): Mux**, com Cloudflare Stream como segunda opção. Razões e o que a decisão **não** resolve em [decisoes.md](decisoes.md).
- **80 testes no motor, 77 ponta a ponta na API.**

### 01/10/2026 (privacidade)

- **Registro de acesso (PRIV-03, F2.6):** cada pedido fica anotado com rota, método, IP e quem chamou — e **só isso**. Corpo de requisição não entra, o que mantém dado de saúde fora do registro por construção, não por disciplina de quem escreve o código. Some sozinho depois de 6 meses.
- **Excluir conta (AUTH-07, F2.10):** apaga a pessoa, as respostas, a saúde, os check-ins, as recomendações, os consentimentos e as sessões. Sobra o registro de acesso, sem dono, que é o que a lei manda guardar. A tela pede confirmação e avisa que não dá para desfazer.
- **Política de privacidade no app (PRIV-04):** resumo em linguagem simples, com link no cadastro e na aba Eu. O texto completo continua em revisão jurídica, e a tela diz isso.
- **Corrigido antes de virar problema:** o registro do próprio pedido de exclusão guardava o id de quem acabava de ser apagado. Agora sai sem dono.
- **8 testes novos**; 65 ponta a ponta na API.

### 01/10/2026

- **Segurança da conta (AUTH-02, AUTH-04, F2.7, F2.9):** verificação de e-mail, recuperação de senha e limite de tentativas nas rotas de conta.
- **O cadastro deixou de abrir sessão.** Sem confirmar o e-mail ninguém entra, como manda o AUTH-02. A tela de "confirme o seu e-mail" tem o reenvio do link.
- **"Esqueci minha senha" deixou de ser enfeite:** a tela existia e não fazia nada; agora pede o link e, com ele, troca a senha — o que também **derruba as sessões abertas**, que é o que torna a redefinição útil quando alguém mais tinha acesso à conta.
- **Links de uso único:** no banco fica só o hash, como já era com o refresh token. Vencem em 24 h (confirmação) e 1 h (senha); pedir um novo invalida o anterior.
- **Respostas iguais para e-mail que existe e que não existe** em "esqueci a senha" e no reenvio: a API não vira uma lista de quem tem conta aqui.
- **Mailpit no `docker compose`:** os e-mails de desenvolvimento ficam em http://localhost:8025 e não saem para o mundo.
- **13 testes novos** de segurança da conta; 57 ponta a ponta na API no total.

### 29/09/2026 (Fase 3)

- **Painel dos professores no ar (F3.1 a F3.4, F3.8 a F3.10, F3.12):** login por papel, lista de práticas, ficha completa e fila de revisão do master. Roda em http://localhost:5174 (`npm run dev:admin`).
- **Papéis:** ALUNO, PROFESSOR, MASTER e ADMIN. Quem se cadastra pelo app nasce ALUNO; contas de equipe são criadas por `npm run conta:equipe -w @life/api`, nunca pelo app.
- **Fluxo de aprovação (ADM-06):** Rascunho → Em revisão → Aprovado ou Devolvido com comentário. Só o master aprova, ninguém aprova a própria prática, e editar uma prática aprovada devolve para revisão — a versão no ar não muda sozinha.
- **14 testes do painel**, incluindo: aluno não entra, professor não aprova, professor não vê rascunho de outro, e nenhuma rota do painel devolve dado de saúde.
- **PrimeVue removido:** mostrava "Invalid PrimeUI License" sobre a tela e não estava sendo usado. Decisão registrada em [decisoes.md](decisoes.md).

### 29/09/2026 (fim do dia)

- **Paleta da marca definida a partir da logo:** o azul passa a ser a cor principal (`#1c5b80`, com o profundo `#0e3050` e o claro `#3890b0`, todos tirados da imagem da logo) e o verde vira cor de apoio, puxado para o frio para conversar com o azul. As ações principais usam a mescla das duas, em gradiente. As cores saíram de dentro das telas para tokens em `theme/variables.css`. Registrada em [decisoes.md](decisoes.md).

### 29/09/2026 (noite)

- **Imagem de capa por prática:** campo `capaUrl` no conteúdo, escolhido pelo professor no painel (Fase 3). Aparece no cartão da prática de hoje, na lista da aba Praticar e na ficha da aula. Enquanto não houver imagem, o app **desenha a capa** a partir da modalidade — gradiente e símbolo próprios — em vez de mostrar um retângulo vazio.
- **Professor na ficha:** campo `professor`, mostrado como "com Fulano".

### 29/09/2026 (tarde)

- **Catálogo de demonstração no Render:** o seed passa a rodar a cada partida da API, mas só faz alguma coisa com `SEED_CATALOGO_DE_TESTE=1`. É idempotente (upsert) e, sem a variável, sai sem tocar no banco. Passo a passo em [hospedagem.md](hospedagem.md).

### 29/09/2026

- **Corrigido:** o histórico que o motor usa vinha da tabela de recomendações **incluindo o dia de hoje** — então pedir a recomendação duas vezes no mesmo dia penalizava a aula sugerida minutos antes, como se já tivesse sido praticada. Agora só contam dias anteriores. A aproximação some quando existir o evento de conclusão (F2.18): recomendar não é praticar.
- **MOT-03 reescrito: a adequação vence o relógio.** O tempo continua sendo teto (nada mais longo passa), mas abaixo dele é preferência: a prática mais curta perde até 15 pontos, enquanto o estado do dia vale 30 — então quem tem 60 minutos e está cansado recebe a prática suave de 30, e a tela explica que sobra tempo. Calibrado medindo os resultados com 0, 8, 10 e 15 pontos.
- **O critério de perfil parou de premiar o nível alto:** um praticante experiente era empurrado para o conteúdo mais avançado mesmo quando ele não servia ao objetivo. Experiência amplia repertório, não obriga a praticar o mais difícil (SEG-R01).

### 28/09/2026

- **Aba Praticar (F2.15):** `GET /catalogo` com filtros de duração, modalidade e objetivo, mais `GET /catalogo/:id`. A tela lista as aulas, filtra por tempo e modalidade e abre a ficha com duração, nível, intensidade e o que a aula ajuda. "Iniciar prática" agora leva à ficha da aula recomendada.
- **SEG-R02 na prática:** a biblioteca mostra até o que o motor não recomendaria hoje — deixar de recomendar não é proibir o acesso.

- **Motor ligado na tela (F2.2, F2.14, F2.16):** `PUT /checkin` guarda o check-in do dia e `GET /hoje` carrega perfil, saúde, catálogo e histórico, chama o motor e devolve a prática, gravando a recomendação com a auditoria. A aba Hoje mostra a prática principal, a alternativa e o "por quê".
- **Catálogo no banco:** as 22 práticas de teste viraram linhas da tabela `Content`, populadas por `npm run db:seed -w @life/api` (só em desenvolvimento).
- **Corrigido:** o motor oferecia "Saudações ao sol para gestantes" a quem não está grávida. Conteúdo de público específico agora só vai para quem pertence ao público.

- **Motor da prática do dia pronto (F1.1 a F1.13, F1.17 a F1.21):** o check-in vira recomendação passando por segurança (Bloco 1), tempo, nível técnico, score 0–100 com os pesos da aba 05, modificadores de trilha e repetição, e sai como principal + alternativa de outra natureza, com explicação e auditoria completa.
- **Regras transcritas da Matriz 1.1** com os IDs originais: SEG-001 a SEG-010, SEG-R01 a SEG-R05, EST-001 a EST-011, PER-003, PER-008, AYU-010 a AYU-012 e os pesos do ranking. Nova regra **EST-012** (humor), que não existe na Matriz.
- **61 testes no motor**, incluindo os cenários T01 (Ana), T02 (Ricardo) e T03 (Helena) da aba 13, e cobertura de 95%.

### 18/09/2026

- **CHK-07 feito:** link "Prefiro escolher minha prática" na aba Hoje, visível antes e depois do check-in, leva para a aba Praticar — quem não quer recomendação escolhe a própria aula.

- **Corrigido:** o check-in do dia era guardado numa chave única do aparelho, sem dono — quem criasse uma conta nova via as respostas de quem tinha usado o app antes. Agora cada conta tem a sua chave, e sair da conta apaga o check-in e as respostas do cadastro do aparelho.

- **Aba Hoje refeita (HOME-01, CHK-01, CHK-04):** saudação pela hora do dia com o nome, frase de acolhimento, avatar (espaço pronto para foto), check-in em carrossel de até **3 perguntas por tela** (7 pendentes viram telas de 3, 2 e 2) com 3 opções cada (7 perguntas, incluindo **dor**; havendo dor, pergunta também a região — CHK-03), escolha do tempo, botão "Recomendar minha prática", ditado do Yoga que troca todo dia e rodapé da marca. Tocar num cartão do resumo refaz aquela resposta. O check-in fica guardado no aparelho e zera à meia-noite.
- **Aba Eu:** tela simples com nome, e-mail e "Sair da conta" — antes não havia como sair.
- **Bancos de frases:** 15 acolhimentos e 20 ditados do Yoga e do Ayurveda, escolhidos pelo dia do calendário. **As traduções precisam da revisão do Marcos.**

- **Protótipo completo no ar:** app em https://projeto-yoga-nine.vercel.app falando com a API em https://life-api-542y.onrender.com. Cadastro, login, sessão salva e leitura das respostas testados no site publicado, pelo navegador. `CORS_ORIGIN` fechado só para o endereço da Vercel.
- **API no ar em https://life-api-542y.onrender.com** (Render, plano gratuito): cadastro, login e leitura do onboarding testados contra o banco de lá. Falta apontar o app da Vercel para ela (`VITE_API_URL`) e fechar o `CORS_ORIGIN`, hoje aberto a qualquer endereço.
- **Hospedagem da API preparada (P-04 parcial):** `render.yaml` cria a API e o Postgres no Render, e o app aponta para lá pela variável `VITE_API_URL`. Passo a passo em [hospedagem.md](hospedagem.md).

- **Backend da conta no ar (F2.1, F2.3, F2.5, F2.8 parcial, F2.11, F2.12, F2.13):** cadastro com as respostas do onboarding, login, sessão que continua valendo no aparelho (refresh de 30 dias com rotação), logout e `GET /onboarding`. Senha em hash argon2, saúde em tabela separada e só com consentimento, banco Postgres com Prisma.
- **App ligado na API:** os 5 passos guardam as respostas no aparelho e o cadastro manda tudo junto; login e cadastro levam para a área do cliente (`/tabs/hoje`), que mostra o nome e as respostas vindas do banco. Quem já entrou não vê mais a tela de boas-vindas nem o login.
- **12 testes ponta a ponta** da conta, incluindo: senha nunca em texto puro, saúde recusada sem consentimento e refresh que não serve duas vezes.

### 13/09/2026

- **Botão "Pular" arrumado:** nos 5 passos do cadastro ele leva para a criação da conta (`/criar-conta`), porque conta é obrigatória; no check-in diário leva para a Home (`/tabs/hoje`), já que sem respostas não há prática recomendada.

- **Passo 6 do cadastro** ("Seu perfil está pronto!"): o cartão de criar conta foi compactado para caber inteiro em uma tela de celular (393×852), sem rolagem — marca, quatro campos, aceite da política, botão e rodapé.

- **Passo 5 do cadastro** ("O que você prefere?"): estilos de prática, temas de interesse e horário preferido, com fichas verdes quando marcadas e os três ícones de horário recortados da referência. Mesmo fundo dos passos 1 a 3.

### 12/09/2026

- **Passo 4 do cadastro** ("Conheça seu perfil ayurvédico"): constituição (Vata, Pitta, Kapha) e estado atual, com fundo próprio montado a partir da referência (foto das especiarias, logo e frase, sem a barra do celular nem a seta).

- **Passo 3 do cadastro** ("Saúde e bem-estar"): 10 condições com chave liga/desliga, aviso de que não substitui avaliação médica, e os 11 ícones recortados da referência.
- **Corrigido com o cliente:** o cadastro tem **6 passos** (antes estava 14). O check-in diário também tem 6 perguntas, mas são coisas separadas.

- **Passo 2 do cadastro** ("Qual sua relação com o Yoga?"): lista de experiência com escolha única e grade de práticas conhecidas, com os 11 ícones recortados da referência. Mesmo fundo do passo 1, sem rodapé.

- **Protótipo preparado para a Vercel** (`vercel.json`): build do app no monorepo e rotas do Vue tratadas. Serve para testar no celular pelo navegador, sem gerar o app.
- Tela inicial igual à referência: sem os véus brancos, foto com mais brilho e textos de baixo em branco.

- Fundo da tela de objetivos virou **uma imagem única** montada a partir da referência (paisagem + degradê + folhas), no lugar das camadas em CSS que geravam emenda e mancha branca.

- Tela de objetivos acertada com o cliente: fundo em degradê da foto (moça à esquerda) para o branco, arte com zoom out e rodapé da lótus visível na tela.

### 11/09/2026

- Acabamento da tela de objetivos: arte lateral recortada da referência (folhas + foto, em resolução melhor), fonte serifada **Playfair Display** nos títulos e frases, e degradê dissolvendo a foto na área branca.

- Tela de objetivos ajustada ao pedido do cliente: **Passo 1 de 6** e a **coluna da arte com a logo aparece também no celular**, como na imagem de referência.

- **Tela de criar conta** no fim das perguntas: nome completo, e-mail, telefone, senha e aceite da política. Decidido com o cliente: a conta é criada depois de responder, não antes.

- **Esclarecido com o cliente:** o onboarding (objetivo, relação com o Yoga, saúde, Ayurveda, preferências) é **só na criação da conta**. O que se repete todo dia é o **check-in** ("como você está hoje?") que leva à recomendação da aula. Quem pular escolhe a aula na biblioteca. Plano 1.7, CHK-06 e CHK-07.
- Fluxo do protótipo: **"Começar"** (sem conta) → perguntas iniciais → check-in; **"Entrar"** (com conta) → login → check-in → Hoje. O cadastro completo fica em `/onboarding`.

- **Tela "O que você busca?"** refeita igual à referência, com os **12 ícones recortados da imagem** do cliente (PNG transparente em `src/assets/icones/`), logo e coluna da marca em telas largas.
- Telas de **onboarding** e **check-in diário** criadas por Leonardo e ajustadas (tipos e lint).

- **Tela de boas-vindas** como página inicial, no estilo da tela 1 de referência. "Entrar" leva ao login. `ad0214f`
- Descoberto que `logo.jpg` e `lotus.jpg` eram **PNG com transparência**: renomeados, recortados e sem gambiarra de mistura de cor.
- **Tela de login** (protótipo visual, sem API) com a marca do cliente. Antecipada da Fase 4, registrada na seção 12 do plano. `f3abb3f`
- **Mapa das 15 telas** e a sequência do Bloco 1 em [fluxo-bloco-1.md](fluxo-bloco-1.md), a partir do retorno do cliente. `9cec1cf`
- **Correção:** a Cozinha é a 6ª aba (o Documento Mestre define 6 áreas permanentes). O app tinha 5.
- **Fase 0 concluída no PC:** monorepo, TypeScript, ESLint, Prettier, CI escrita, API com `/health`, app com as abas, painel, banco no Docker. `ab424db`

### 10/09/2026

- **Plano de desenvolvimento (SDD)** com escopo, requisitos, 8 fases e 114 tarefas. `e4f9e7c`
- **CLAUDE.md** para as sessões seguirem o plano e não fugirem do escopo.
- **Política de privacidade** (rascunho para o advogado) e **registro de decisões**.
- **Storytelling da Júlia** em página e PDF, enviado ao cliente.
- Documentos do cliente lidos: Documento Mestre, Matriz Técnica (14 abas) e as telas.
- **Repositório criado** e tecnologia definida: Ionic + Vue + Capacitor, NestJS, motor em TypeScript puro. `4ac5432`

---

## Como usar este arquivo

- Terminou algo? Acrescente **uma linha** no topo da data de hoje, com o número do commit.
- Mudou de fase? Atualize o bloco "Onde estamos agora".
- Decisão que vale para sempre (tecnologia, produto, regra) vai para [decisoes.md](decisoes.md), não aqui.
- Ideia nova fora do escopo vai para a seção 12 do plano (Pedidos de mudança).

## 28/12/2026 — Fase 6.5 concluída: a gestão mora dentro do app

- **F6.5.6 · As sete listas** (`c08daed`): práticas, trilhas, cursos, receitas, orientações, alunos e cozinha viram cartão no celular e voltam a tabela a partir de 1024px. Nasceu `gestao/carregamento.ts` com o `usarLista`, porque página de pilha Ionic fica montada e precisa recarregar no `onIonViewWillEnter`.
- **F6.5.7 · Fila de revisão** (`96cad4d`): aprovar e devolver pelo celular (ADM-06). O professor abre a fila e vê os itens, só sem os botões — o painel antigo mostrava os dois para qualquer um e deixava a API recusar depois do toque.
- **F6.5.8 · Ficha da prática** (`65da772`): ADM-02 e ADM-03. As quatro marcas sensíveis nascem **sem resposta** e salvar exige respondê-las: no painel eram caixas desmarcadas, e uma invertida que ninguém lembrou de marcar virava prática sem invertida — o SEG-001 depende dessa marca. A demanda cardiovascular ficou em escala de 0 a 3, não sim/não, porque o SEG-010 bloqueia cirurgia recente já no nível 2.
- **F6.5.9 · Fichas de trilha e de curso** (`f2be6d8`): ADM-05. A ordem das aulas muda por botão, não por arrastar — no celular o gesto de arrastar disputa com o de rolar. A trilha também deixou de poder ser pré-requisito de si mesma.
- **F6.5.10 · Fichas de receita e de orientação** (`4883175`): COZ-01 e COZ-02. A lista de alérgenos virou resposta: existe "não tem nenhum destes", e sem resposta a receita não vai à revisão. Nutrição e visão ayurvédica em campos separados, e o mesmo para a leitura tradicional e a fisiológica da orientação.
- **F6.5.11 · Métricas** (`5660868`): as oito métricas, um cartão por métrica, com o piso de agregação intacto (ADM-09) — recorte com menos de 5 alunos mostra o recado, e nenhum número.
- **F6.5.12 · Pesos e taxonomia** (`254d382`): nasceu `rotaBloqueada`, e o guard do roteador passa a desviar quem não é admin de `/gestao/motor` — esconder o atalho no menu não bastava (ADM-08). A Cozinha ganhou criar, renomear, reordenar e desativar; apagar termo em uso mostra o que a API diz, com o número de receitas (COZ-04).
- **F6.5.13 · O painel deixa de existir**: `apps/admin` apagado, `package.json` sem o workspace e sem `dev:admin`, seções 4.1, 4.2, F7.5 e a tabela de papéis reescritas.
- **Os seis critérios de saída foram percorridos no navegador, em 390×844, antes de apagar**: a professora `ana@life.local` criou a prática "Hatha suave da manhã" e mandou à revisão; um master aprovou uma e devolveu outra pela fila; o Modo Aluno e a volta à gestão funcionam sem sair da conta; o master foi desviado ao digitar `/gestao/motor`; a lista de alunos não mostra dado de saúde; e a paleta é conferida por teste a cada rodada.
- **Revisão final em contexto fresco, e sete consertos**: as escalas das fichas iam só até 3 onde a API e o motor esperam 5 — prática salva com 5 reabria sem nenhum botão marcado; a Cozinha recarregava a lista só quando o PATCH dava certo e criava todo termo novo com ordem 0; o seletor de ícone sumiu junto com o painel; a ficha do curso ia à revisão sem salvar antes; o autor desapareceu das cinco listas; o `carregarModo` nunca era chamado no boot e o roteador mandava todo mundo para `/tabs/hoje`; e `new URL('.', import.meta.url)` nos testes quebraria o CI no Linux, porque sob jsdom o `URL` global resolve contra `http://localhost:3000` e não contra o arquivo. Cada um com teste que falhou antes.
- **Checklist de ambiente de dev** em [ambiente-de-dev.md](ambiente-de-dev.md): banco, migração, seed, conta de equipe, subir API e app com `--host` e o que conferir no aparelho.
- **Um defeito achado nessa passada**: a ficha da prática mandava `professor: ''` para a API, que exige 2 letras quando o campo vem — a prática inteira era recusada por um campo que ninguém preencheu. Consertado com teste que falhou antes.

## 29/12/2026 — calibração do motor, medida contra o catálogo

- **O caso que abriu a investigação**: check-in bem em tudo, 60 minutos reservados, e o motor devolveu uma prática de 20. A auditoria mostrou que a prática de 45 tinha score **base maior** e perdia pelos modificadores — `PER-008 +10` de continuidade cancelava exatamente o `MOT-03 −10` da penalidade de tempo, porque `15 × (40/60) = 10`. Duas regras se anulando por coincidência aritmética.
- **`tempo.penalidadeMaxima` de 15 para 22** (`582b83e`): varrendo de 15 a 26, o caso só se resolve a partir de 19; 22 é o menor valor redondo acima do limiar de 20 e segue abaixo do peso do estado do dia, então o tempo continua preferência e não veto. Descartado baixar `continuidade` para 7, que fazia a aula 2 aparecer antes da aula 1.
- **O `APR-001` passou a aprender a faixa que a pessoa conclui** (`582b83e`): do primeiro ao terceiro quartil das durações concluídas, com folga de 5 minutos. A faixa fixa de 20 a 30 dizia a mesma coisa que a penalidade de tempo já dizia — medindo a regra isolada, ela só mudava alguma escolha no cenário que o MOT-03 consertou.
- **Bateria de 96 cenários** contra o catálogo limpo do seed, variando cinco tempos, oito estados e dois perfis: os 60 minutos continuavam errados em 13 dos 16 casos, e o responsável era um só — `ehProximaDaTrilha` devolvendo `true` para `ordemTrilha === 1` sem histórico, dando +10 de continuidade a quem nunca praticou. No caso mais claro, o Ashtanga de 60 minutos perdia por **0,95 ponto** para uma prática de 20.
- **O PER-008 fazia dois trabalhos, e agora cada um tem o seu**: o modificador deixou de premiar quem nunca começou a trilha, e um filtro novo nas etapas 2 e 3 guarda a ordem — aula de trilha que pula o ponto onde a pessoa parou sai do ranking, com exclusão registrada na auditoria. O segundo não estava previsto: tirado o bônus, a **aula 2** passou à frente da **aula 1** em 14 dos 16 cenários de 30 minutos, porque eram aqueles +10 que, sem estar escrito em lugar nenhum, seguravam a ordem de entrada. É a mesma regra que a etapa 7 já aplicava às aulas.
- **Medição depois da correção**: 60 minutos coerentes em **16 de 16** cenários (45 ou 60 min, conforme o estado e a dor), e nenhuma aula fora de ordem nos 30 minutos. O `APR-001` passou a discriminar de verdade: quem conclui longas e reserva uma hora recebe 45; quem só conclui curtas recebe 20, mesmo com a hora livre.
- **Catálogo de desenvolvimento** em [catalogo-de-dev.ts](../apps/api/src/catalogo-de-dev.ts): 27 práticas novas, separadas do `CATALOGO_DE_TESTE` para não mexer nas asserções do motor. Fechou o buraco das durações longas acessíveis — as duas práticas de 60 minutos do catálogo de teste são de nível 4 e 5, que o `básico` não abre — e preencheu `cargaCervical`, `cargaLombar` e `cargaJoelho` em todas, que era o que faltava para os filtros de dor terem o que filtrar. Dez guardas automáticos no `catalogo-de-dev.spec.ts`; um deles pegou uma carga esquecida ainda na primeira execução.
- **Banco de dev**: seed rodado e lixo das e2e removido. 52 práticas aprovadas, com 14 de 30 minutos, 9 de 45 e 5 de 60.
- **Três achados seguem em aberto na seção 12**: a escala de dor não separa leve de forte nos filtros (conservador por decisão), o simulador trata toda prática de 45 minutos ou mais como interrompida, e o catálogo do motor continua com três práticas declarando carga cervical.
