# Subir o ambiente de desenvolvimento e testar no celular

Escrito para: Leonardo, no PC dele, antes de abrir a Fase 7.

Todos os comandos abaixo foram rodados nesta máquina em 28/12/2026 e o que
está escrito é o que eles responderam. Rode da raiz do repositório
(`C:\Users\leowi\projetos\projetoYoga`), salvo onde indicado.

> **A letra do drive importa.** O `npm test` da raiz quebra inteiro quando o
> terminal está em `c:\...` minúsculo (`Cannot read properties of undefined`).
> Use `C:\`. Está registrado em [decisoes.md](decisoes.md).

## 1. Banco de pé

```bash
npm run db:up
docker ps --format "{{.Names}} {{.Status}}"
```

Espere ver `projetoyoga-db-1` e `projetoyoga-mailpit-1` como `healthy`. O
banco atende em `localhost:5433`, o Mailpit (que recebe os e-mails do
desenvolvimento) em http://localhost:8025.

## 2. Variáveis de ambiente

Só na primeira vez, ou depois de um `git clean`:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/app/.env.example apps/app/.env
```

O `.env` do app pode ficar vazio: sem `VITE_API_URL`, o app fala com a API no
mesmo endereço pelo qual foi aberto, na porta 3100. É isso que faz o celular
funcionar sem configurar nada.

### Criar conta sem passar pela confirmação de e-mail

No `apps/api/.env` de desenvolvimento, deixe:

```
EXIGIR_EMAIL_VERIFICADO=0
```

Com `1` (o valor do `.env.example`, e o que vale em produção), o cadastro cria
a conta mas **não abre sessão**: a pessoa só entra depois de clicar no link que
chegou por e-mail (AUTH-02). Em desenvolvimento esse e-mail vai para o Mailpit,
em http://localhost:8025 — mas o link dentro dele aponta para o `APP_URL`, que
é `http://localhost:5173`, e **o celular não alcança esse endereço**. Por isso,
para testar no aparelho, a exigência fica desligada: o cadastro já devolve a
sessão e cai direto na Home.

Nada de código muda com isso — o app trata os dois casos desde a Fase 2. O
envio do e-mail continua acontecendo (e aparecendo no Mailpit); o que muda é
só se a confirmação é exigida para entrar.

> Em produção isto volta a `1`. A conta de equipe criada pelo
> `criar-conta-de-equipe` já nasce com o e-mail confirmado, então ela entra nos
> dois modos — foi por isso que a `ana@life.local` sempre funcionou.

Se a API já estiver no ar, reinicie-a: o valor é lido na subida.

## 3. Migração

```bash
cd apps/api
npx prisma migrate deploy
npx prisma migrate status
cd ..\..
```

`migrate status` deve terminar com `Database schema is up to date!`. A última
migração é a `20261226120000_hora_do_aparelho`.

Se você mexeu no `schema.prisma` e quer gerar uma migração nova, aí é
`npx prisma migrate dev` (que também aplica). O `deploy` só aplica o que já
existe — é o comando certo para pôr um banco em dia.

## 4. Seed

```bash
npm run db:seed -w @life/api
```

Ele compila a API e grava o catálogo de teste. É idempotente: usa `upsert` e
não apaga nada. Na última rodada respondeu:

```
Catálogo de teste no banco: 32 conteúdos em 1 trilha(s), 9 curso(s) com 26
aulas, 21 receitas e 7 conteudos de cozinha, 18 orientacoes e 28 dicas de
ayurveda, 1 versoes do motor.
```

Em produção ele não roda sozinho: lá é preciso ligar `SEED_CATALOGO_DE_TESTE=1`
de propósito, porque o catálogo é fictício.

## 5. Conta de equipe

O app só cria aluno. Professor, master e admin saem deste script:

```bash
cd apps/api
npm run build
node dist/criar-conta-de-equipe.js "marcos@life.local" "Marcos Crozetta" MASTER
cd ..\..
```

**Chame o `node` direto, não pelo `npm run conta:equipe`.** Pelo npm, o Windows
come as aspas e o nome entra no banco como `^Marcos^ Crozetta^`. Testei os dois
jeitos hoje.

- Conta nova: o script sorteia a senha e a imprime **uma vez só**. Anote na
  hora.
- Conta que já existe: ele só troca o papel, sem tocar na senha.
- Papéis aceitos: `PROFESSOR`, `MASTER`, `ADMIN` (o padrão é `PROFESSOR`).

Contas que já existem neste banco e cujas senhas são conhecidas:

| Conta | Papel | Senha |
|---|---|---|
| `ana@life.local` | PROFESSOR | `ProfessoraAna!2026` |
| `master-f65@life.local` | MASTER | `MasterTeste!2026` |

A segunda foi criada em 28/12 para percorrer os critérios de saída da Fase 6.5.
Existe só neste banco de desenvolvimento.

## 6. Subir API e app

Dois terminais:

```bash
npm run dev:api
```

```bash
npm run dev -w @life/app -- --host
```

O `--host` **não é opcional para testar no celular**: sem ele o Vite escuta só
em `localhost` e o aparelho não alcança. A API já escuta em `0.0.0.0` por conta
própria.

Repare na forma do segundo comando: é `npm run dev -w @life/app`, e **não**
`npm run dev:app`. O atalho `dev:app` da raiz chama outro `npm` por dentro, e
esse `npm` do meio engole o `--host` antes que ele chegue ao Vite — o que dá
`EUNKNOWNCONFIG Unknown cli flag: --host`, e o Vite sobe só em `localhost`.

Confira antes de pegar o celular:

```bash
curl -s -o /dev/null -w "api %{http_code}\n" http://localhost:3100/health
curl -s -o /dev/null -w "app %{http_code}\n" http://localhost:5173/
```

Os dois devem responder `200`.

## 7. No celular

Com o aparelho na mesma Wi-Fi, abra:

```
http://192.168.0.200:5173
```

Esse é o IP desta máquina na Wi-Fi. Se ele tiver mudado:

```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -eq 'Wi-Fi' } | Select-Object IPAddress
```

Se a página não abrir, é o firewall do Windows pedindo para liberar o Node na
rede privada — ele costuma perguntar na primeira vez que o Vite sobe com
`--host`.

## 8. O que conferir no aparelho

O caminho que percorri em 390×844 antes de apagar o painel. Os seis critérios
de saída da Fase 6.5, em ordem:

1. Entre com `ana@life.local`. Você cai direto na **Área do Professor**, pela
   mesma tela de login do aluno.
2. **Práticas → +** e preencha uma prática. As quatro perguntas de segurança
   nascem **em branco** e salvar exige respondê-las; se você puser blocos na
   Estrutura, os minutos têm de somar a duração.
3. Salve e toque em **Enviar para revisão**.
4. Volte à Área do Professor e toque em **Ver como aluno**. Como a conta da Ana
   nunca fez onboarding, ele abre o onboarding — é o comportamento certo,
   porque o Modo Aluno usa o perfil de verdade, sem dado de demonstração.
5. Vá em **Eu → Área do Professor** para voltar à gestão sem sair da conta.
6. Saia e entre com `master-f65@life.local`. Em **Aguardando revisão**, aprove
   uma e devolva outra (a devolução exige comentário).
7. Ainda como master, digite `/gestao/motor` na barra de endereço. Você deve
   ser **desviado para `/gestao`**: os pesos são só do admin (ADM-08).
8. Abra **Alunos** e confira que não há nada de saúde na tela — nem dosha, nem
   condição (ADM-10, PRIV-02).

## 9. O portão, antes de abrir a Fase 7

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Os cinco em 0. **Confira o total de testes, não só o código de saída**: a suíte
e2e tem **358**. Número menor com saída zero é arquivo que não rodou — o worker
do Vitest ainda cai de vez em quando no Windows. Hoje o portão fecha em **1102
testes**: 8 shared · 285 motor · 109 api unit · 358 e2e · 25 disputa · 317 app.

Rodada vermelha se lê pelo tipo da falha:

- `Worker exited unexpectedly` → repita a rodada.
- Um teste com nome e asserção → falha de verdade, investigue.

## 10. Produção

Pendência aberta: a migração `20261226120000_hora_do_aparelho` ainda **não
rodou em produção**. Lá o comando é `npx prisma migrate deploy`, nunca
`migrate dev`.
