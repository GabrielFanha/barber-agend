# ARQUITETURA TÉCNICA — Sistema de Agenda para Barbearia

**Versão:** 1.0  
**Data:** 01/12/2026  
**Status:** Aprovada

---

## 1. Objetivo

Este documento registra a arquitetura técnica aprovada para o Barber Agenda.

Ele substitui, na diretriz de hospedagem, a menção a “Vercel ou outra plataforma” da seção 11 do [PRD.md](PRD.md). As demais diretrizes do PRD permanecem: Vue 3, Vite, Tailwind CSS, PostgreSQL via Supabase, autenticação administrativa no Supabase Auth e PWA com `vite-plugin-pwa`.

O documento orienta o desenho do banco, o acesso, os ambientes e o backup. A aplicação em si não faz parte desta etapa.

Complementa:

- [PRD.md](PRD.md)
- [REGRA-DE-NEGOCIO](REGRA-DE-NEGOCIO)
- [FLUXOS-E-NAVEGACAO.MD](FLUXOS-E-NAVEGACAO.MD)
- [DESIGN-SYSTEM](DESIGN-SYSTEM)

## 2. Decisão

| Camada | Tecnologia |
|---|---|
| Interface | Vue 3, Vue Router, Pinia, Vite |
| Estilo | Tailwind CSS, com os tokens do design system |
| PWA | `vite-plugin-pwa` |
| Hospedagem do frontend | Cloudflare Pages, plano gratuito |
| Banco, login e regras críticas | Supabase (PostgreSQL, Auth e funções SQL) |
| Backup dos dados | GitHub Actions + dump da CLI do Supabase + bucket privado no Cloudflare R2 |

Não há servidor de aplicação próprio. O Vite gera um site estático. O Cloudflare Pages publica esses arquivos, com HTTPS. A integridade da agenda e dos créditos fica no Postgres.

Vue permanece porque o PRD já fechou essa escolha, o plugin de PWA do Vite cobre a instalação no celular e um site estático cabe no Pages gratuito. A confirmação do agendamento acontece na própria tela, então o MVP não precisa de renderização no servidor.

## 3. Visão

```text
Celular ou computador
        |
        v
Cloudflare Pages  ---- site estático + PWA
        |
        |  chave anônima (página pública)
        |  sessão do administrador (área /admin)
        v
Supabase
  Auth          um administrador, cadastro público desligado
  Postgres      dados, RLS e funções transacionais
  R2            cópia diária do banco de produção, fora do Supabase
```

Dois projetos Supabase ativos, que é o teto do plano gratuito:

- `barber-agenda-homolog`
- `barber-agenda-prod`

O ambiente local, nesta etapa, é um PostgreSQL na máquina, com as migrações em `supabase/migrations`. A ida para o Supabase usa esses mesmos arquivos. O Docker da CLI do Supabase fica para quando a nuvem entrar.

Região dos projetos na nuvem: `sa-east-1` (São Paulo). Horários persistidos em `timestamptz` e exibidos em `America/Sao_Paulo`.

## 4. Frontend

Aplicação de página única, mobile first, como no design system.

Rotas, conforme [FLUXOS-E-NAVEGACAO.MD](FLUXOS-E-NAVEGACAO.MD):

| Área | Rota |
|---|---|
| Pública | `/agendar`, `/agendar/confirmacao` |
| Administrativa | `/login`, `/admin/dashboard`, `/admin/agenda`, `/admin/clientes`, `/admin/clientes/:id`, `/admin/clientes/:id/carteira`, `/admin/servicos`, `/admin/pacotes`, `/admin/configuracoes` |

Enquanto a aplicação Vue não existe, o Pages publica a pasta `site` sem comando de build. Essa pasta só reserva o endereço do ambiente. Na construção do aplicativo, o comando passa a ser `npm run build` e o diretório de saída `dist`.

O fallback de SPA fica em `public/_redirects`:

```text
/*    /index.html   200
```

Assim, um acesso direto a `/admin/agenda` continua na aplicação.

Variáveis expostas no build, apenas estas:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

A chave `service_role` e a senha do banco não entram no frontend.

### 4.1 PWA

O aplicativo pode ser instalado. O service worker guarda a casca da interface (HTML, CSS, JS e ícones).

Chamadas ao Supabase usam rede. Consulta de horário e gravação de reserva não funcionam offline: uma reserva gravada sem revalidar o banco violaria a RN-070.

Não usar Cloudflare Pages Functions neste MVP. Código de servidor dentro do Pages entra na cota de Workers e não é necessário para o desenho acima.

## 5. Banco e regras críticas

A chave anônima vai no navegador. Com ela, o visitante da página pública não lê clientes, telefones, créditos nem a agenda interna.

Leituras públicas e toda gravação que não pode ficar pela metade passam por funções SQL `security definer`, executadas numa transação. O papel `anon` recebe `execute` só nessas funções de agendamento. O papel `authenticated` do administrador acessa o restante pelas políticas de RLS, e as operações de crédito e de agenda também passam por função, para o saldo e o horário mudarem juntos.

### 5.1 Funções

| Função | Quem chama | O que garante |
|---|---|---|
| `list_public_services` | anônimo | Devolve só serviços disponíveis, sem dados internos |
| `list_public_slots` | anônimo | Calcula horários com expediente, pausas, bloqueios, duração e antecedência |
| `create_public_booking` | anônimo | Revalida o horário, acha ou cria o cliente pelo telefone, grava preço e duração históricos |
| `create_admin_booking` | administrador | Permite horário fora do expediente e marca a exceção |
| `update_admin_booking` | administrador | Respeita conflito e a trava de edição depois do consumo |
| `cancel_admin_booking` | administrador | Marca cancelado e libera o horário, sem apagar o registro |
| `sell_package` | administrador | Cria a aquisição e os créditos iniciais |
| `grant_credits` | administrador | Lança concessão manual, com ou sem validade |
| `consume_credits` | administrador | Valida saldo e vencimento e grava o consumo |
| `reverse_credit_movement` | administrador | Cria o lançamento inverso e mantém o original |

### 5.2 Conflito de horário

A reserva ocupa um intervalo `[starts_at, ends_at)`. Uma restrição de exclusão impede sobreposição entre agendamentos que não estão cancelados:

```sql
alter table appointments
  add constraint appointments_no_overlap
  exclude using gist (
    tstzrange(starts_at, ends_at, '[)') with &&
  )
  where (status <> 'cancelled');
```

A extensão necessária é `btree_gist`. A validação da tela não substitui essa restrição. Duas confirmações simultâneas disputam a mesma trava no banco (RN-070).

O administrador pode gravar fora do expediente. Esse registro entra na mesma restrição de sobreposição e não altera o expediente usado pela função pública (RN-023, RN-024).

### 5.3 Créditos

Cada aquisição de pacote tem saldo, valor, data e validade próprios (RN-044).

O saldo não é uma coluna editável. É a soma de um livro-razão:

- concessão e venda entram com quantidade positiva;
- consumo entra com quantidade negativa;
- estorno entra com quantidade positiva e aponta para o lançamento original.

Nada é apagado nem reescrito (RN-065, RN-066, RN-072). A função de consumo trava a aquisição (`select ... for update`) antes de inserir o lançamento, para duas operações não consumirem a mesma unidade (RN-071).

Quando houver mais de uma aquisição elegível para o mesmo serviço, a função escolhe a de vencimento mais próximo. Aquisição sem validade fica por último (RN-057).

A validade, quando existir, começa no primeiro consumo daquela aquisição (RN-046).

### 5.4 Histórico

`appointment_services` guarda nome, preço em centavos e duração do serviço no momento da reserva. Alterar o cadastro do serviço não mexe nesses campos (RN-011, RN-032).

Cliente removido não apaga agendamento, aquisição nem movimentação. As referências históricas permanecem (RN-008).

Telefone é a identidade do cliente (RN-002). A coluna usada na unicidade guarda só dígitos, com DDD. O agendamento público reutiliza o cadastro quando o telefone já existe (RN-003, RN-004).

## 6. Modelo lógico

Uma única barbearia no MVP. A tabela `barbershop` tem uma linha: nome, telefone, informações públicas e o fuso `America/Sao_Paulo`.

| Tabela | Papel |
|---|---|
| `profiles` | Liga o usuário do Auth ao papel `admin` |
| `clients` | Nome e telefone |
| `services` | Nome, descrição, preço, duração e disponibilidade |
| `appointments` | Intervalo, status (`confirmed` ou `cancelled`), origem (`public` ou `admin`), marca de exceção |
| `appointment_services` | Serviços da reserva, com cópia de preço e duração |
| `business_hours` | Abertura e fechamento por dia da semana |
| `breaks` | Pausas recorrentes por dia da semana |
| `blocks` | Bloqueio em data e horário, com motivo |
| `booking_settings` | Antecedência mínima (60 minutos) e máxima (30 dias) |
| `package_models` | Modelo comercial do pacote |
| `package_model_items` | Serviço e quantidade de créditos do modelo |
| `package_purchases` | Venda ou concessão para um cliente, com valor e validade |
| `credit_ledger` | Venda, concessão, consumo e estorno |

Indicadores do dashboard leem essas tabelas. Não existe tabela paralela de métricas.

## 7. Acesso

- O administrador entra com e-mail e senha.
- O cadastro público do Auth fica desligado nos dois projetos. Não há tela de criar conta.
- A política de RLS da área administrativa exige sessão e uma linha em `profiles` com papel `admin`.
- Encerrou a sessão, o cliente do Supabase descarta o token e a rota administrativa volta para `/login`.
- Operações administrativas gravam `created_by` com o `auth.uid()` do administrador (RN-073).

## 8. Ambientes

```text
Local (Vite + Supabase em Docker)
        |  pull request
        v
GitHub privado
        |                         |
        | branch homolog          | branch main
        v                         v
Pages de homologação           Pages de produção
        |                         |
        v                         v
Supabase homolog               Supabase produção
                                  |
                                  | dump diário
                                  v
                               R2 privado
```

| Ambiente | Frontend | Banco | Dados |
|---|---|---|---|
| Local | `npm run dev` | PostgreSQL na máquina (`barber_agenda`) | Seed de horário e barbearia |
| GitHub | Código e migrações | Não hospeda banco | Sem dump |
| Homologação | Branch `homolog` no Pages | Projeto `barber-agenda-homolog` | Dados fictícios |
| Produção | Branch `main` no Pages | Projeto `barber-agenda-prod` | Dados reais da barbearia |

### 8.1 Local

- PostgreSQL 17 instalado na máquina, banco `barber_agenda`.
- Migrações em `supabase/migrations`, que são a fonte da estrutura e o que sobe depois para o Supabase.
- `scripts/db-local.sh` recria o banco, aplica as migrações, o seed e a conferência das regras.
- Seed com a barbearia, a grade de 30 minutos e o expediente de segunda a sábado, 09:00–19:00.
- `npm run dev` sobe o Vue e uma API local, no mesmo endereço, que chama as funções deste PostgreSQL. Essa API existe só na máquina de desenvolvimento. Na nuvem, a página passa a chamar o Supabase.

### 8.2 GitHub

Repositório privado.

- `main` publica produção.
- `homolog` é o ambiente estável de teste.
- Branches de funcionalidade geram preview no Pages.

O merge em `main` publica o frontend. Não aplica SQL em produção.

### 8.3 Homologação

O Pages mantém um alias estável da branch `homolog`. Quando houver domínio, o endereço previsto é `homolog.seudominio`.

As variáveis de **Preview** do Pages apontam para o Supabase de homologação. Preview de branch de funcionalidade usa o mesmo banco. Nenhuma preview recebe a URL nem a chave de produção.

A homologação pode pausar se ficar uma semana sem uso. Retomar pelo painel do Supabase é suficiente.

### 8.4 Produção

A branch `main` publica o site e, quando houver domínio, o endereço definitivo da barbearia.

As variáveis de **Production** apontam somente para o Supabase de produção.

### 8.5 Promoção de uma mudança de banco

1. A migração é criada no local e conferida com `supabase db reset`.
2. Sobe na branch e é aplicada no projeto de homologação.
3. O fluxo é testado no endereço de homologação.
4. Depois do merge, a mesma migração é aplicada em produção por um workflow manual (`workflow_dispatch`), não pelo push da `main`.

Antes dessa aplicação manual, o backup do dia (ou um backup disparado na hora) precisa estar no R2.

## 9. Segredos

| Segredo | Onde fica | Onde não fica |
|---|---|---|
| URL e chave anônima | Variável do Pages e `.env.local` | — |
| Chave `service_role` | Máquina local e segredo do GitHub, se um workflow precisar | Build, repositório, Pages |
| Senha do banco e URL do session pooler | Segredo do GitHub usado pelo backup | Repositório e frontend |
| Chave de API do R2 | Segredo do GitHub | Repositório |

Arquivos ignorados pelo Git: `.env`, `.env.local`, `.env.*.local`, `dist/`, `.supabase/` local quando contiver estado, e qualquer `*.sql` de dump.

## 10. Backup e restauração

O plano gratuito do Supabase não faz backup automático. A exportação é feita pela CLI, como a documentação do plano gratuito orienta.

### 10.1 Rotina

- Workflow `.github/workflows/db-backup.yml`.
- Agenda diária, 03:00 UTC, mais disparo manual.
- Alvo padrão: produção. Homologação só quando o disparo manual pedir.
- Três dumps: papéis (`--role-only`), estrutura e dados (`--data-only --use-copy`).
- Conexão pelo **session pooler**, porta **5432**, usuário `postgres.<ref>`.
- A conexão direta (`db.<ref>.supabase.co`) é só IPv6; o runner do GitHub não a alcança.
- A porta 6543 é pooler de transação e não serve para `pg_dump`.
- O arquivo compactado sobe para o bucket privado `barber-agenda-backups`, no prefixo `prod/AAAA/`.
- Regra de ciclo de vida do bucket: apagar objetos com mais de 30 dias.
- O dump não entra no Git. Contém nome e telefone de clientes.

A cota gratuita do R2 (10 GB de armazenamento e saída sem cobrança) cobre 30 cópias diárias deste banco, que no plano gratuito tem teto de 500 MB e, na prática, fica bem abaixo disso.

A saída do dump conta nos 5 GB mensais de egress do Supabase. Uma cópia diária deste sistema permanece dentro dessa cota.

O dump diário também gera atividade no banco e reduz a chance de pausa por inatividade. A garantia oficial contra pausa continua sendo o plano pago. O e-mail de aviso do Supabase deve ser lido.

### 10.2 Restauração

Ensaio previsto antes de usar o sistema com cliente real, e repetido quando a rotina de backup mudar.

1. Gerar o dump da origem (produção, ou homologação neste ensaio).
2. Confirmar que o arquivo está no R2 e que abre localmente.
3. Restaurar num projeto vazio, nesta ordem: papéis, estrutura, dados.
4. Conferir três pontos:
   - o administrador consegue autenticar;
   - um agendamento de teste existe com preço e duração gravados;
   - um segundo agendamento no mesmo intervalo é recusado pela restrição `appointments_no_overlap`.
5. Encerrar o ensaio. Se o destino era produção, remover os dados de teste e deixar o projeto pronto para a migração real. Homologação pode permanecer com dados fictícios.

Com dois projetos gratuitos ativos, o ensaio usa a homologação como destino enquanto a produção ainda não tem cliente real. Não se abre um terceiro projeto na nuvem.

Comandos de referência, com a URL do session pooler:

```bash
supabase db dump --db-url "$SUPABASE_DB_URL" --role-only -f roles.sql
supabase db dump --db-url "$SUPABASE_DB_URL" -f schema.sql
supabase db dump --db-url "$SUPABASE_DB_URL" --data-only --use-copy -f data.sql
```

A restauração segue a ordem da documentação do Supabase: papéis, estrutura, dados, aplicados com `psql` no projeto de destino. O ensaio feito neste repositório fica registrado em [docs/ensaio-restauracao.md](docs/ensaio-restauracao.md) quando for executado.

## 11. Limites que orientam a operação

**Supabase gratuito**

- 500 MB de banco por projeto.
- 2 projetos ativos na conta. Projeto pausado não entra na conta.
- Pausa automática após cerca de 1 semana com pouca atividade. A retomada fica disponível por até 1 ano.
- 5 GB de egress e 50 mil usuários ativos por mês. O cliente público não cria usuário no Auth; só o administrador conta como usuário do Auth.
- Sem backup automático e sem point-in-time recovery.

**Cloudflare Pages gratuito**

- Tráfego de arquivo estático sem cobrança por visita.
- 500 builds por mês, um por vez, timeout de 20 minutos.
- Previews incluídos. Deploy com mais de 30 dias sai da lista, exceto os 100 mais recentes e a produção atual.
- Até 20 mil arquivos por site e 25 MiB por arquivo.

**GitHub**

- Repositório privado.
- Os minutos gratuitos de Actions cobrem um dump diário deste tamanho.

**R2 gratuito**

- 10 GB-mês de armazenamento Standard.
- 1 milhão de operações de escrita e 10 milhões de leitura por mês.
- Saída sem cobrança. O bucket de backup permanece privado.

## 12. Fora desta arquitetura

- API Node, Cloudflare Workers ou Edge Functions no MVP.
- Terceiro projeto Supabase na nuvem para desenvolvimento.
- Backup versionado no Git.
- Agendamento offline.
- Itens já fora do MVP no PRD: WhatsApp, lembrete automático, pagamento online, login de cliente, aplicativo nativo, vários barbeiros, várias unidades, estoque, comissão e financeiro completo.

## 13. Decisões de execução

Definidas em 01/12/2026, depois da leitura do PRD e das regras de negócio:

- A página pública oferece inícios de horário **a cada 30 minutos**. O horário só aparece se a duração total couber antes do fim do expediente, fora de pausa, bloqueio e agendamento existente, e dentro da antecedência de 1 hora a 30 dias.
- Se apenas parte dos serviços de um agendamento já teve crédito consumido, **só esses serviços ficam travados**. Os demais ainda podem ser alterados, desde que o novo intervalo não conflite com outra reserva.

Leitura adotada para pontos que os documentos não detalham:

- Telefone já cadastrado reutiliza o cliente e mantém o nome gravado. A página pública não substitui o nome.
- Cancelar um agendamento não devolve crédito. Se o consumo já aconteceu, a devolução é o estorno manual.
- A antecedência de 1 hora e o limite de 30 dias valem para o cliente. O administrador pode agendar no passado, no mesmo dia e além de 30 dias, sem sobrepor outro horário.
- Indicadores: clientes cadastrados no total; serviços mais usados entre agendamentos não cancelados, sem filtro de período nesta versão. A agenda do dia continua sendo a tela inicial.

## 14. O que esta etapa entrega

1. Este documento.
2. Os projetos Supabase de homologação e produção, com cadastro público desligado.
3. O repositório no GitHub e o projeto no Cloudflare Pages, com `main` em produção, `homolog` em preview e variáveis separadas.
4. O bucket privado no R2, o workflow diário de dump da produção e o ensaio de restauração.

A construção das telas começa depois disso.

---

**Fim da Arquitetura Técnica v1.0**
