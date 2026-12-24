# Áudio em segundo plano e streaming de vídeo — por que duas tarefas da Fase 4 ficaram abertas

Duas tarefas da Fase 4 foram fechadas até onde dava e param no mesmo lugar: a
decisão **P-03**, de começar com YouTube e trocar pelo Mux quando o projeto
sair do começo. Este documento é a resposta, daqui a três meses, para "por que
isso não foi feito".

---

## F4.12 / PRA-04 — áudio com a tela bloqueada

### O que o requisito pede

> Continua com a tela bloqueada; controles na tela de bloqueio (título,
> play/pause); Android com serviço em primeiro plano.

### Por que não foi feito

Os Termos de Serviço do YouTube reservam a reprodução em segundo plano aos
assinantes do YouTube Premium. Um app que faz o vídeo continuar tocando com a
tela bloqueada, usando o player incorporado do YouTube, está contornando isso —
e é motivo para o acesso à API ser cortado.

A consequência já estava registrada na linha do P-03 da matriz de pendências
desde 01/10. Não é uma descoberta desta fase: é a fatura dela.

### Por que não instalamos o plugin mesmo assim

Instalar um plugin de áudio em segundo plano agora significaria:

- uma dependência a mais no `package.json`, com o custo de manutenção que toda
  dependência tem;
- um serviço em primeiro plano declarado no `AndroidManifest.xml`, que o Google
  Play pede para justificar na publicação;
- **nenhum comportamento novo**, porque o vídeo que tocaria é do YouTube.

Isso é dívida com aparência de entrega: o diff fica bonito, o requisito
continua sem cumprir, e quem vier depois tem que desfazer a configuração antes
de fazer a certa. Decisão de Leonardo, 24/12/2026: **não instalar agora**.

### O que precisa acontecer antes

1. **A troca pelo Mux** (ou outro provedor cujos termos permitam reprodução em
   segundo plano). Isso é a decisão P-03 saindo do "começar com YouTube".
2. O painel passar a subir vídeo para esse provedor (F3.5 já prevê: hoje o
   professor cola o link e digita a duração).
3. O catálogo passar a devolver `videoProvedor: 'hls'` ou `'arquivo'` nas
   práticas, e não `'youtube'`.

Enquanto houver prática com `videoProvedor: 'youtube'` no catálogo, o app
precisa continuar **sem** áudio em segundo plano para essas práticas, mesmo
depois que o resto migrar. A capacidade é por prática, não por app.

### Quando chegar a hora

**Plugin:** `@capacitor-community/audio-session` resolve a sessão de áudio
(declarar que o app toca áudio e pedir foco ao sistema), mas não desenha os
controles na tela de bloqueio. Para o conjunto completo — notificação
persistente, controles de mídia, serviço em primeiro plano no Android — o
caminho é `capacitor-video-player` com `MediaSession`, ou um plugin próprio
sobre o `MediaSessionCompat` do Android. Confira as versões contra o Capacitor
do momento antes de escolher: nesta fase o `@aparajita/capacitor-secure-storage`
já nos obrigou a ficar na linha 8 porque a 9 pedia Capacitor 9.

**O que muda no código do app:** `VideoPlayer.vue` ganha um caminho a mais para
o motor de vídeo próprio. O player já separa os dois motores (vídeo nosso com
controles completos, YouTube com os controles deles), então o áudio em segundo
plano entra só no primeiro — que é exatamente onde ele é permitido.

**Roteiro de verificação** (precisa rodar no aparelho, não no navegador):

1. Abra uma prática de **Yoga Nidra** com vídeo do provedor próprio.
2. Toque o play e deixe rodar 30 segundos.
3. **Bloqueie a tela.**
4. O áudio continua. Esperar **20 minutos** e conferir que ainda está tocando —
   é o tempo da prática, e o que se quer provar é que o Android não matou o
   processo no meio.
5. Na tela de bloqueio aparecem **o título da prática** e **play/pause**, e os
   dois funcionam.
6. Pausar pela tela de bloqueio e despausar: o vídeo retoma de onde parou, não
   do começo.
7. Desbloquear: o app volta com o vídeo na posição certa, sem recarregar.

O passo 4 é o que falha quando o serviço em primeiro plano não está declarado:
o áudio toca por um ou dois minutos e some. É por isso que ele leva 20 minutos
e não 20 segundos.

---

## F4.11 / PRA-03 — player de vídeo

### O que já existe

O player está pronto e funcionando desde o F5.1c, para os dois motores:

- **Vídeo nosso** (MP4 hoje): controles completos — ±10s, velocidade, volume,
  tela cheia, retomada de onde parou, progresso salvo sozinho, conclusão
  automática a 90%.
- **YouTube**: os controles deles. Sobrepor a nossa barra à do player do
  YouTube vai contra os Termos, e foi decidido em 23/12 não fazer isso.

A retomada, o progresso e o selo de concluída funcionam nos dois.

### O que falta

Só o streaming do provedor definitivo. Hoje o motor de vídeo próprio toca
**arquivo MP4 direto**. O que entra com o Mux é **HLS**: o mesmo elemento
`<video>`, a mesma barra de controles, a mesma retomada — muda a fonte.

### O que muda quando o Mux entrar

- `videoProvedor` passa a aceitar `'hls'`, e o motor próprio carrega a playlist
  `.m3u8` em vez do arquivo. No Safari e no WebView do iOS isso é nativo; no
  Android precisa de `hls.js` ou do player nativo via plugin.
- O painel sobe o arquivo para o Mux e guarda o *playback ID*, em vez do link
  colado à mão (F3.5).
- A **duração** passa a vir do provedor, e não digitada pelo professor — é o
  que a linha do F3.5 já promete.

### O que **não** muda

- A ficha da prática, a estrutura em blocos (PRA-07), a capa que segura o play.
- A retomada, o progresso e a conclusão a 90% — eles leem segundos, e não
  sabem de onde o vídeo veio.
- O caminho do YouTube, que continua existindo enquanto houver prática
  catalogada com link do YouTube.

### Os vídeos de teste

O seed usa MP4 públicos conferidos respondendo — o bucket do Google, o mais
citado em exemplo, hoje devolve 403. São **conteúdo de teste**: não servem para
demonstrar o app ao Marcos.

---

## Resumo para o plano

| Tarefa | Situação | Destrava com |
|---|---|---|
| F4.11 / PRA-03 | Player pronto; falta o streaming definitivo | P-03 → Mux |
| F4.12 / PRA-04 | Não iniciada, de propósito | P-03 → Mux, e aí o plugin + o roteiro acima |
