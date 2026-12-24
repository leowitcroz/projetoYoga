# Teste manual no Android — jornada da Ana (T01) e lembretes (T02)

Este é o roteiro do **T01** do plano de desenvolvimento: a jornada completa de
uma aluna nova, do cadastro até a Home mudar depois da prática. Ele é para ser
rodado **no celular**, com o app instalado — não no navegador. O que o
navegador não mostra é justamente o que interessa aqui: o teclado cobrindo
campo, o botão que fica debaixo da barra do sistema, o token que some quando o
Android mata o app na memória.

Marque cada linha enquanto roda. Quando algo não bater, anote o que você viu
(não o que você acha que causou) — a investigação é depois.

---

## Antes de começar

Você precisa de:

- O **Android Studio** instalado, com um aparelho ligado por cabo e a
  depuração USB ativada (ou um emulador aberto).
- A **API rodando** na sua máquina, e o celular na **mesma rede Wi-Fi**.
- O **banco** de desenvolvimento no ar.

Comandos, na raiz do projeto:

```bash
# 1. Banco e API
docker start projetoyoga-db-1
npm run dev -w @life/api

# 2. Em outro terminal: build do app e envio para o aparelho
npm run build -w @life/app
cd apps/app && npx cap sync && npx cap open android
```

No Android Studio, aperte o botão ▶ (Run). O app instala e abre no aparelho.

**Se o app abrir e não falar com a API:** ele procura a API no mesmo endereço
pelo qual foi aberto, trocando a porta para 3100. No celular isso é o IP da sua
máquina na rede. Descubra o IP (`ipconfig`, procure "IPv4" do adaptador do
Wi-Fi) e rode o build com ele:

```bash
VITE_API_URL=http://192.168.0.XX:3100 npm run build -w @life/app
cd apps/app && npx cap sync
```

Troque `192.168.0.XX` pelo seu IP. Depois rode de novo no Android Studio.

---

## 1. Cadastro e verificação de e-mail (AUTH-01, AUTH-02)

- [ ] A tela de boas-vindas abre com o botão **Começar**.
- [ ] Tocar em **Começar** leva ao passo 1 de 6.
- [ ] **Feche o app pela lista de recentes** e abra de novo. O botão agora diz
      **Continuar de onde parei**? (ONB-08 — se disser "Começar", anote.)
- [ ] Vá até a criação de conta e cadastre-se com um e-mail que você consiga
      abrir no celular.
- [ ] A tela diz que o e-mail precisa ser confirmado, sem deixar você entrar.
- [ ] O e-mail chegou. Abrir o link dentro dele confirma a conta.
- [ ] Depois de confirmar, dá para entrar com e-mail e senha.

**Olhe também:** o teclado cobre o campo que você está preenchendo? O botão de
continuar fica alcançável com o teclado aberto?

## 2. Onboarding (ONB-01 a ONB-08)

Faça este bloco **duas vezes**: uma aceitando o consentimento de saúde e outra
pulando. A segunda é a que prova o modo conservador.

### Primeira passada — aceitando

- [ ] Passo 1: **nada vem marcado**. Tocar em Continuar sem escolher nada não
      faz nada (ONB-01 pede um objetivo principal).
- [ ] Escolhendo quatro objetivos, o quarto não marca, e aparece a explicação
      de que o primeiro é o principal.
- [ ] Passo 2: sete áreas, cada uma com **Nunca / Básico / Regular /
      Experiente**. Dá para responder só algumas.
- [ ] Passo 3: a tela de **consentimento de saúde** aparece antes da lista de
      condições, com a caixa **desmarcada**.
- [ ] Com a caixa desmarcada, **Continuar está apagado** e não funciona.
- [ ] Marcando a caixa, o Continuar liga e leva à lista de condições.
- [ ] Marque **Gestação** e siga.
- [ ] Passo 4 (Ayurveda): o texto fala em **estimativa**, e não aparece
      porcentagem nenhuma na tela (AYU-001).
- [ ] Passos 5 e 6 (preferências e alergias) respondem e seguem.
- [ ] O **resumo do perfil** aparece antes da criação de conta, com uma linha
      por etapa.
- [ ] A linha de saúde diz **quantas condições**, e **não quais** (PRIV-02).
      Se aparecer "Gestação" escrito na tela, anote — é defeito.
- [ ] Tocar na linha do Ayurveda volta para aquela etapa, com o que você tinha
      respondido ainda lá.

### Segunda passada — pulando o consentimento

Use **outro e-mail** (ou apague o app e instale de novo).

- [ ] No passo 3, toque em **Pular**.
- [ ] A tela avisou, antes de você pular, que as recomendações ficam **mais
      conservadoras**.
- [ ] Pular leva ao passo 4, e **não** sai do onboarding inteiro.
- [ ] A lista de condições de saúde **nunca aparece**.
- [ ] Depois de criar a conta e fazer o check-in (bloco 3), as práticas
      recomendadas são de demanda física baixa — no máximo 2 de 5 (MOT-12).
      Compare com a primeira conta: a diferença tem que ser visível.

## 3. Check-in do dia (CHK-01 a CHK-04)

- [ ] A Home abre perguntando **"Como você está hoje?"**, sem prática nenhuma
      embaixo.
- [ ] As perguntas vêm em grupos, com um Continuar entre eles.
- [ ] Responda **dor forte**. A tela pergunta **onde dói** antes de seguir.
- [ ] O aviso sobre procurar **profissional de saúde** aparece junto da
      pergunta de região.
- [ ] Escolha **Lombar** e siga.
- [ ] Respondidas as sete, vira o **resumo em cartões**, e a dor aparece com a
      região: "Forte · Lombar".
- [ ] A tela pede **quanto tempo você tem hoje**.
- [ ] Tocar em um cartão do resumo **devolve aquela pergunta** para ser
      refeita (CHK-04).
- [ ] Depois de corrigir, a prática que estava na tela **sumiu** — ela foi
      decidida com a resposta antiga.

## 4. Recomendação (HOME-02 a HOME-06, MOT-18)

- [ ] Escolha 20 minutos e toque em **Recomendar minha prática**.
- [ ] A prática aparece com **capa, nome, professor e o porquê**.
- [ ] O porquê é uma frase sobre o seu dia, não um texto genérico.
- [ ] Com dor na lombar, aparece um **aviso de segurança** acima da prática.
- [ ] A prática recomendada **não é** uma que carregue a lombar.
- [ ] Existe uma **alternativa**, de modalidade diferente da principal.
- [ ] Os **três cards** (Aprenda hoje, Ayurveda hoje, Cozinha hoje) aparecem
      abaixo da prática, **menores** que ela.
- [ ] Cada card abre a aba certa, no item certo.
- [ ] A seção **Explore algo novo** aparece, de modalidade diferente da
      principal e da alternativa, com o convite ("Se tiver vontade...").
- [ ] **Feche e abra o app.** A prática recomendada e a descoberta são **as
      mesmas** — elas não trocam durante o dia.
- [ ] Se aparecer a pergunta **"Mais uma coisa"** (sobre refeição recente):
      ela está **acima** da prática, e responder **troca a prática na hora**,
      sem recarregar a tela.

## 5. A prática (PRA-01 a PRA-04)

- [ ] Tocar em **Iniciar prática** abre a ficha da aula.
- [ ] A ficha mostra a estrutura ("O que esta prática inclui"), quando o
      professor a descreveu.
- [ ] O vídeo **não carrega sozinho**: a capa segura o play até você pedir.
- [ ] Tocar no play começa o vídeo.
- [ ] Os controles funcionam: ±10s, velocidade, volume, tela cheia.
- [ ] **Gire o aparelho**: a tela cheia acompanha e o vídeo não reinicia.
- [ ] **Bloqueie a tela** no meio do vídeo e desbloqueie. Anote o que
      acontece: o áudio continua, para, ou o app volta do começo?
      (PRA-04/P-03 — áudio em segundo plano ainda **não** está implementado;
      ver `docs/audio-em-segundo-plano.md`. O que você observar aqui vira o
      ponto de partida dessa tarefa.)
- [ ] Saia da ficha no meio e volte. A tela oferece **continuar de onde
      parou**, no tempo certo.

## 6. Concluir e avaliar (PRA-05, PRA-06, HOME-05)

- [ ] Depois de começar, aparece o botão **Concluir prática**.
- [ ] Tocar nele abre a tela de **feedback**.
- [ ] As opções são exatamente: **Muito leve / Na medida / Intensa**,
      **Gostei**, **Melhor / Igual / Pior**.
- [ ] Tocar duas vezes na mesma opção a **desmarca**.
- [ ] **Pular** funciona: volta para a Home sem reclamar de campo vazio.
- [ ] Faça de novo, agora respondendo as três, e toque em **Enviar**.
- [ ] De volta na Home, ela diz **"Você já praticou hoje"** (HOME-05).

Confira no banco, se quiser ter certeza:

```bash
docker exec projetoyoga-db-1 psql -U life -d life -c \
  "select tipo, gostou, \"intensidadePercebida\", comparacao, \"segundosAssistidos\" \
   from \"PracticeEvent\" order by \"criadoEm\" desc limit 5;"
```

- [ ] Há **um** evento `CONCLUIDA` com o feedback, e não dois.
- [ ] Se você saiu de uma prática no meio antes, há um `INTERROMPIDA` com
      `segundosAssistidos` preenchido.

## 7. Sessão e segurança (F4.3, PRIV-04)

- [ ] **Feche o app e abra de novo.** Você continua logado, sem refazer o
      login.
- [ ] Deixe o app em segundo plano por uns minutos, abra outros apps pesados
      para o Android matar o processo, e volte. Você **continua logado**.
- [ ] Saia da conta. Abra o app de novo: ele pede login.
- [ ] Depois de sair, o check-in do dia **não** aparece mais preenchido — ele
      sai do aparelho junto com a conta.

## 8. Lembretes de prática (T02 — NOT-01, EU-06)

Este é o **T02**: a notificação só toca de verdade no aparelho, com o app
fechado. Nenhum teste automatizado alcança isso — o plugin é mockado nos
testes, que provam o que o app *pede* ao sistema, não o que o sistema faz.

- [ ] Em **Eu › Configurações**, o horário já vem sugerido pelo turno que você
      escolheu no cadastro, e os dias pela sua meta semanal.
- [ ] Ligue **Quero receber lembretes**. O Android pede a permissão de
      notificações.
- [ ] **Recuse** a permissão: o interruptor volta sozinho para desligado e a
      tela explica onde ligar nas configurações do aparelho.
- [ ] Ligue de novo e **aceite**. O interruptor fica ligado.
- [ ] Ponha o horário **dois minutos à frente**, marque só o dia de hoje e
      **feche o app** (não deixe em segundo plano: feche mesmo).
- [ ] No horário, a notificação chega: **"Seu momento de prática"** e
      **"Quando quiser, o LIFE está aqui."** Nada de cobrança.
- [ ] Tocar na notificação abre o LIFE.
- [ ] Volte às Configurações, troque o horário para mais dois minutos à frente
      e espere: chega **uma** notificação, no horário novo — a antiga não toca.
- [ ] Desligue o interruptor e espere passar o horário: **nada** chega.
- [ ] Feche e abra o app: o interruptor, o horário e os dias continuam como
      você deixou (ficam guardados no perfil, não só no aparelho).
- [ ] Reinicie o aparelho com os lembretes ligados e espere o próximo horário:
      a notificação ainda chega.
- [ ] Em **Configurações**, **Sair da conta** funciona e leva à tela de
      entrada.

---

## Ao terminar

Volte aqui e escreva, para cada linha que não bateu: **o que você fez**, **o
que apareceu** e **o que você esperava**. Com isso dá para reproduzir sem
precisar do aparelho na mão.

As tarefas **F4.4**, **F4.15** e **F5.6** ficam abertas no plano de
desenvolvimento até você confirmar esta rodada — a verificação no aparelho não
tem como ser feita daqui.
