/**
 * O que o ambiente vale durante os testes.
 *
 * As suítes sobem a aplicação de verdade, e o `ConfigModule` lê o `.env` da
 * máquina. Isso deixava um ajuste de conveniência em desenvolvimento derrubar
 * o portão: com `EXIGIR_EMAIL_VERIFICADO=0` no `.env` local, 25 testes de
 * AUTH-02 falhavam, porque o cadastro passava a devolver sessão na hora.
 *
 * Pior do que falhar: o caminho contrário passaria despercebido. Uma suíte que
 * lê o `.env` do desenvolvedor não diz o que o código faz, diz o que a máquina
 * dele está configurada para fazer.
 *
 * Por isso o teste fixa aqui o que importa para as regras de segurança. O
 * `dotenv` não sobrescreve o que já existe em `process.env`, então o valor
 * definido aqui vence o do arquivo. Um teste que precise do comportamento
 * oposto troca a variável dentro dele mesmo.
 */
process.env.EXIGIR_EMAIL_VERIFICADO = '1';
