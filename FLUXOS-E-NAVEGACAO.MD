# FLUXOS E NAVEGAÇÃO — Sistema de Agenda para Barbearia

**Versão:** 1.0  
**Data:** 05/11/2026  
**Status:** Primeira estrutura de navegação

---

## 1. Objetivo

Este documento define a estrutura de navegação, as telas e os principais fluxos de utilização do sistema de agenda da barbearia.

O objetivo é estabelecer como o administrador e os clientes irão interagir com a aplicação, quais caminhos poderão percorrer e quais ações estarão disponíveis em cada tela.

Este documento será utilizado como referência para:

- Criação dos wireframes.
- Desenvolvimento do protótipo no Figma.
- Organização dos componentes e páginas.
- Definição das rotas da aplicação.
- Implementação das funcionalidades.

## 2. Estrutura geral da aplicação

A aplicação será dividida em duas áreas principais:

1. **Área administrativa:** utilizada exclusivamente pelo proprietário da barbearia.
2. **Área pública:** utilizada pelos clientes para realizar agendamentos.

### 2.1 Área administrativa

A área administrativa exigirá autenticação.

Estrutura principal:

- Dashboard.
- Agenda.
- Clientes.
- Serviços.
- Pacotes.
- Configurações.

### 2.2 Área pública

A área pública não exigirá autenticação.

Estrutura principal:

- Página inicial de agendamento.
- Seleção de serviços.
- Seleção de data e horário.
- Identificação do cliente.
- Confirmação do agendamento.

---

## 3. Mapa de navegação

### 3.1 Área administrativa

```text
LOGIN
  |
  v
DASHBOARD
  |
  +---- AGENDA
  |       |
  |       +---- Visualização diária
  |       +---- Visualização semanal
  |       +---- Visualização em lista
  |       +---- Novo agendamento
  |       +---- Detalhes do agendamento
  |                 |
  |                 +---- Editar
  |                 +---- Cancelar
  |                 +---- Registrar consumo de créditos
  |
  +---- CLIENTES
  |       |
  |       +---- Lista de clientes
  |       +---- Cadastro de cliente
  |       +---- Detalhes do cliente
  |                 |
  |                 +---- Histórico
  |                 +---- Carteira de pacotes
  |                 +---- Nova venda de pacote
  |                 +---- Conceder créditos
  |
  +---- SERVIÇOS
  |       |
  |       +---- Lista de serviços
  |       +---- Novo serviço
  |       +---- Editar serviço
  |
  +---- PACOTES
  |       |
  |       +---- Lista de modelos de pacotes
  |       +---- Novo pacote
  |       +---- Editar pacote
  |
  +---- CONFIGURAÇÕES
          |
          +---- Funcionamento semanal
          +---- Pausas
          +---- Bloqueios
          +---- Limites e disponibilidade
          +---- Dados da barbearia
```

### 3.2 Área pública

```text
PÁGINA DE AGENDAMENTO
  |
  v
SELEÇÃO DE SERVIÇOS
  |
  v
SELEÇÃO DE DATA
  |
  v
SELEÇÃO DE HORÁRIO
  |
  v
IDENTIFICAÇÃO DO CLIENTE
  |
  v
REVISÃO DOS DADOS
  |
  v
CONFIRMAÇÃO
```

---

## 4. Área administrativa

### 4.1 Login

**Objetivo:** permitir o acesso seguro do proprietário ao sistema.

Elementos:

- Campo de e-mail.
- Campo de senha.
- Botão de entrar.
- Mensagem de erro para credenciais inválidas.

Fluxo:

1. O administrador acessa a aplicação.
2. Informa e-mail e senha.
3. O sistema valida as credenciais.
4. Se forem válidas, redireciona para o dashboard.
5. Se forem inválidas, apresenta uma mensagem de erro.

**Rota sugerida:** `/login`

### 4.2 Dashboard

**Objetivo:** apresentar uma visão rápida da operação diária da barbearia.

Elementos:

- Resumo dos agendamentos do dia.
- Agenda do dia.
- Quantidade de clientes.
- Serviços mais utilizados.
- Ação para criar novo agendamento.
- Atalhos para clientes, serviços e pacotes.

Fluxo:

1. O administrador acessa o sistema.
2. O dashboard apresenta os agendamentos da data atual.
3. O administrador pode selecionar um agendamento para consultar seus detalhes.
4. Pode criar um novo agendamento.
5. Pode acessar as demais áreas pelo menu principal.

**Rota sugerida:** `/admin/dashboard`

### 4.3 Agenda

**Objetivo:** centralizar a visualização e o gerenciamento dos horários.

A agenda deverá oferecer três formas de visualização:

- Diária.
- Semanal.
- Lista.

Elementos:

- Navegação entre datas.
- Filtro de visualização.
- Agendamentos.
- Horários livres.
- Botão de novo agendamento.

Cada agendamento deverá apresentar, de forma resumida:

- Nome do cliente.
- Serviços selecionados.
- Horário de início.
- Horário de término.
- Indicação de exceção, quando criado fora do funcionamento configurado.

#### Fluxo: consultar agendamento

1. Administrador acessa a agenda.
2. Seleciona um dia ou período.
3. Visualiza os agendamentos.
4. Seleciona um agendamento.
5. O sistema abre os detalhes.

#### Fluxo: criar agendamento manual

1. Administrador seleciona a opção de novo agendamento.
2. Seleciona um cliente existente ou cadastra um novo.
3. Seleciona um ou mais serviços.
4. Escolhe a data.
5. Define o horário desejado.
6. O sistema apresenta o resumo da reserva.
7. Administrador confirma.
8. O sistema valida conflitos e grava o agendamento.

**Importante:** o administrador poderá escolher qualquer horário, inclusive fora do funcionamento configurado. A validação deverá impedir conflitos com outros agendamentos.

#### Fluxo: visualizar detalhes

Ao selecionar um agendamento, o administrador deverá visualizar:

- Cliente.
- Telefone.
- Serviços.
- Preço registrado.
- Duração registrada.
- Data.
- Horário.
- Informações de consumo de créditos, quando aplicável.

Ações disponíveis:

- Editar agendamento.
- Cancelar agendamento.
- Registrar consumo de créditos, quando o serviço for realizado.

#### Fluxo: editar agendamento

1. Administrador abre os detalhes.
2. Seleciona editar.
3. Altera cliente, serviços, data ou horário.
4. O sistema valida a disponibilidade.
5. O administrador confirma a alteração.
6. O sistema salva os dados.

A edição deverá respeitar a RN-039: serviços de um agendamento não poderão ser editados depois da conclusão do serviço e do consumo dos créditos correspondentes.

#### Fluxo: cancelar agendamento

1. Administrador abre os detalhes.
2. Seleciona cancelar.
3. O sistema solicita confirmação.
4. Administrador confirma.
5. O agendamento é marcado como cancelado.
6. O horário é liberado.
7. O histórico permanece preservado.

**Rota sugerida:** `/admin/agenda`

### 4.4 Clientes

**Objetivo:** centralizar o cadastro e as informações dos clientes.

#### Tela: lista de clientes

Elementos:

- Campo de pesquisa por nome ou telefone.
- Lista de clientes.
- Botão de novo cliente.
- Acesso aos detalhes.

#### Tela: cadastro de cliente

Campos:

- Nome.
- Telefone.

Ações:

- Salvar.
- Cancelar.

#### Tela: detalhes do cliente

Informações:

- Nome.
- Telefone.
- Histórico de agendamentos.
- Carteira de pacotes.
- Histórico de movimentações de créditos.

Ações:

- Editar cadastro.
- Criar agendamento.
- Vender pacote.
- Conceder créditos manualmente.

#### Fluxo: cadastrar cliente

1. Administrador acessa clientes.
2. Seleciona novo cliente.
3. Preenche nome e telefone.
4. Salva.
5. O sistema verifica a identificação e registra o cadastro.

#### Fluxo: consultar histórico

1. Administrador abre um cliente.
2. Acessa a seção de histórico.
3. Visualiza todos os agendamentos, inclusive cancelados.
4. Pode consultar os detalhes de cada registro.

**Rota sugerida:** `/admin/clientes`

**Rota de detalhes sugerida:** `/admin/clientes/:id`

### 4.5 Serviços

**Objetivo:** gerenciar os serviços oferecidos pela barbearia.

#### Tela: lista de serviços

Elementos:

- Nome do serviço.
- Preço.
- Duração.
- Disponibilidade.
- Ação de editar.
- Botão de novo serviço.

#### Tela: cadastro e edição

Campos:

- Nome.
- Descrição (opcional).
- Preço.
- Duração em minutos.
- Disponibilidade.

Fluxo:

1. Administrador acessa serviços.
2. Seleciona novo serviço ou editar.
3. Preenche ou modifica os dados.
4. Salva.
5. O sistema registra as informações.

Alterações não deverão modificar os valores históricos de agendamentos anteriores.

**Rota sugerida:** `/admin/servicos`

### 4.6 Pacotes

**Objetivo:** gerenciar os modelos de pacotes oferecidos pela barbearia.

É importante diferenciar:

- **Modelo de pacote:** definição comercial do pacote, contendo serviços e quantidades.
- **Aquisição de pacote:** registro de uma venda específica para determinado cliente.

#### Tela: lista de pacotes

Elementos:

- Nome do pacote.
- Serviços incluídos.
- Quantidades.
- Preço de referência.
- Disponibilidade.
- Ação de editar.
- Botão de novo pacote.

#### Tela: cadastro de pacote

Campos:

- Nome do pacote.
- Descrição (opcional).
- Serviços incluídos.
- Quantidade de créditos de cada serviço.
- Preço de referência.
- Disponibilidade para venda.

Fluxo:

1. Administrador acessa pacotes.
2. Seleciona novo pacote.
3. Define nome.
4. Adiciona os serviços.
5. Define as quantidades.
6. Define o preço de referência.
7. Salva o modelo.

**Rota sugerida:** `/admin/pacotes`

### 4.7 Carteira e venda de pacotes

A carteira será acessada pelo cadastro do cliente.

Deverá apresentar:

- Aquisições de pacotes.
- Créditos disponíveis por serviço.
- Créditos consumidos.
- Validade, quando configurada.
- Histórico de movimentações.

#### Fluxo: vender pacote

1. Administrador acessa o cliente.
2. Seleciona vender pacote.
3. Escolhe o modelo de pacote.
4. O sistema apresenta sua composição e preço de referência.
5. Administrador informa ou ajusta o valor efetivamente pago.
6. Confirma a venda.
7. O sistema cria uma nova aquisição.
8. A carteira é atualizada.

#### Fluxo: registrar consumo

1. Administrador acessa o cliente ou os detalhes do atendimento.
2. Consulta a carteira.
3. Seleciona a aquisição e o serviço correspondente, quando aplicável.
4. O sistema valida o saldo e a elegibilidade.
5. Administrador confirma o consumo.
6. O sistema registra a movimentação.
7. A carteira é atualizada.

#### Fluxo: renovar pacote durante o atendimento

1. Administrador consulta a carteira do cliente.
2. Identifica que o pacote está vencido ou sem saldo suficiente.
3. Seleciona a opção de abrir um novo pacote.
4. Escolhe o modelo de pacote.
5. Registra o valor da aquisição.
6. Confirma a abertura.
7. O sistema cria uma nova aquisição.
8. O administrador registra o consumo do serviço realizado na nova aquisição, se contemplado.
9. O sistema atualiza a carteira e mantém o histórico da aquisição anterior.

#### Fluxo: conceder créditos manualmente

1. Administrador acessa a carteira do cliente.
2. Seleciona conceder créditos.
3. Escolhe o serviço.
4. Informa a quantidade.
5. Define se haverá validade.
6. Confirma a operação.
7. O sistema registra a concessão no histórico.

**Rota sugerida:** `/admin/clientes/:id/carteira`

### 4.8 Configurações

**Objetivo:** permitir que o administrador defina o funcionamento da agenda.

A área deverá ser dividida em seções.

#### Funcionamento semanal

Campos e ações:

- Selecionar dia da semana.
- Definir horário de abertura.
- Definir horário de encerramento.
- Ativar ou desativar funcionamento naquele dia.
- Salvar configurações.

#### Pausas

Campos e ações:

- Selecionar dia.
- Definir horário inicial.
- Definir horário final.
- Salvar pausa.

#### Bloqueios

Campos e ações:

- Selecionar data.
- Definir horário inicial.
- Definir horário final.
- Informar motivo.
- Salvar bloqueio.

#### Disponibilidade pública

A disponibilidade apresentada ao cliente deverá respeitar:

- Funcionamento configurado.
- Pausas.
- Bloqueios.
- Agendamentos existentes.
- Duração dos serviços.
- Antecedência mínima de uma hora.
- Antecedência máxima de 30 dias.

Os horários administrativos não deverão ser limitados pelas opções públicas.

**Rota sugerida:** `/admin/configuracoes`

---

## 5. Área pública de agendamento

### 5.1 Página inicial

**Objetivo:** apresentar ao cliente o início do processo de agendamento.

Elementos:

- Identidade visual da barbearia.
- Nome da barbearia.
- Informações básicas.
- Botão para iniciar agendamento.

**Rota sugerida:** `/agendar`

### 5.2 Seleção de serviços

O cliente deverá visualizar os serviços disponíveis.

Cada serviço deverá apresentar:

- Nome.
- Descrição, quando disponível.
- Preço.
- Duração.

O cliente poderá selecionar um ou mais serviços.

O sistema deverá apresentar um resumo contendo:

- Serviços selecionados.
- Preço total.
- Duração total.

A duração será calculada pela soma dos serviços.

Ação principal: continuar.

### 5.3 Seleção de data e horário

Após selecionar os serviços, o sistema deverá apresentar as datas disponíveis.

O cliente poderá:

1. Selecionar uma data.
2. Consultar os horários disponíveis.
3. Selecionar um horário.

O sistema deverá apresentar todos os horários possíveis, respeitando a disponibilidade e a duração total dos serviços.

Horários administrativos fora do funcionamento não deverão aparecer para o cliente.

Ação principal: continuar.

### 5.4 Identificação do cliente

Nesta etapa, o cliente deverá informar:

- Nome.
- Telefone.

O cadastro deverá ser realizado ou vinculado automaticamente ao cliente existente, conforme o telefone informado.

Ação principal: continuar.

### 5.5 Revisão do agendamento

Antes de confirmar, o cliente deverá visualizar:

- Serviços selecionados.
- Data.
- Horário.
- Duração total.
- Preço total.
- Nome.
- Telefone.

Ação principal: confirmar agendamento.

### 5.6 Confirmação

Após a confirmação:

1. O sistema revalida a disponibilidade.
2. Registra o agendamento.
3. Vincula o cadastro do cliente.
4. Apresenta uma tela de confirmação.

A tela deverá apresentar:

- Mensagem de agendamento confirmado.
- Serviços.
- Data.
- Horário.
- Duração.
- Informações básicas da barbearia.

Se o horário deixar de estar disponível durante o processo, o sistema deverá informar o cliente e solicitar uma nova seleção.

**Rota sugerida:** `/agendar/confirmacao`

---

## 6. Fluxos complementares

### 6.1 Cliente solicita cancelamento

1. Cliente entra em contato com a barbearia.
2. Administrador localiza o agendamento.
3. Administrador confirma a solicitação.
4. Administrador cancela a reserva.
5. O horário é liberado.
6. O histórico é preservado.

Não haverá cancelamento automático pelo cliente no MVP.

### 6.2 Alteração de preço ou duração de serviço

1. Administrador acessa serviços.
2. Edita o serviço.
3. Salva as alterações.
4. Novos agendamentos passam a utilizar os novos valores.
5. Agendamentos anteriores mantêm seus valores históricos.

### 6.3 Pacote com créditos vencidos

1. Administrador acessa a carteira do cliente.
2. Identifica a aquisição vencida.
3. Consulta os créditos disponíveis.
4. Caso seja necessário atender o cliente por meio de uma nova aquisição, realiza a renovação.
5. Registra o consumo na nova aquisição, quando o serviço estiver contemplado.

A aquisição anterior deverá permanecer no histórico.

---

## 7. Navegação principal

### 7.1 Menu administrativo

O menu deverá conter:

1. Dashboard.
2. Agenda.
3. Clientes.
4. Serviços.
5. Pacotes.
6. Configurações.

O menu deverá estar disponível em todas as páginas administrativas.

Em dispositivos móveis, poderá ser apresentado em formato compacto, menu lateral ou navegação adaptada.

### 7.2 Navegação pública

A área pública deverá utilizar uma navegação simplificada, priorizando o fluxo de agendamento.

O cliente deverá conseguir avançar e retornar entre as etapas sem perder desnecessariamente os dados já informados.

---

## 8. Rotas sugeridas

| Área | Rota | Finalidade |
|---|---|---|
| Pública | `/agendar` | Início do agendamento |
| Pública | `/agendar/confirmacao` | Confirmação |
| Administrativa | `/login` | Autenticação |
| Administrativa | `/admin/dashboard` | Painel inicial |
| Administrativa | `/admin/agenda` | Agenda |
| Administrativa | `/admin/clientes` | Lista de clientes |
| Administrativa | `/admin/clientes/:id` | Detalhes do cliente |
| Administrativa | `/admin/clientes/:id/carteira` | Carteira de créditos |
| Administrativa | `/admin/servicos` | Gerenciamento de serviços |
| Administrativa | `/admin/pacotes` | Gerenciamento de pacotes |
| Administrativa | `/admin/configuracoes` | Configurações |

As rotas são sugestões iniciais e poderão ser refinadas durante a arquitetura técnica.

---

## 9. Diretrizes de navegação e experiência

- A navegação administrativa deverá priorizar agilidade.
- As ações mais utilizadas deverão ser facilmente acessíveis.
- O cadastro de agendamento deverá exigir o mínimo de etapas possível.
- As informações importantes deverão ser apresentadas de maneira clara.
- O sistema deverá apresentar mensagens de sucesso, erro e confirmação.
- Formulários deverão possuir validação.
- Ações críticas, como cancelar agendamentos e registrar consumos, deverão solicitar confirmação.
- A interface deverá ser responsiva.
- A experiência pública deverá ser simples e objetiva.
- O cliente deverá visualizar o resumo do agendamento antes de confirmar.
- A área administrativa deverá diferenciar claramente os agendamentos públicos dos agendamentos criados pelo administrador quando necessário.

---

## 10. Pontos de atenção para o protótipo

Durante a criação do Figma, deverão ser consideradas as seguintes telas:

### Administrador

1. Login.
2. Dashboard.
3. Agenda diária.
4. Agenda semanal.
5. Agenda em lista.
6. Novo agendamento.
7. Detalhes do agendamento.
8. Edição de agendamento.
9. Cancelamento de agendamento.
10. Lista de clientes.
11. Cadastro de cliente.
12. Detalhes do cliente.
13. Carteira de créditos.
14. Venda de pacote.
15. Concessão de créditos.
16. Registro de consumo.
17. Lista de serviços.
18. Cadastro e edição de serviço.
19. Lista de pacotes.
20. Cadastro e edição de pacote.
21. Configuração de funcionamento.
22. Configuração de pausas.
23. Configuração de bloqueios.

### Cliente

1. Página inicial.
2. Seleção de serviços.
3. Seleção de data.
4. Seleção de horário.
5. Identificação.
6. Revisão.
7. Confirmação.

---

## 11. Histórico de versões

| Versão | Data | Alterações |
|---|---|---|
| 1.0 | 05/11/2026 | Primeira estrutura de fluxos, navegação, telas e rotas. |

---

**Fim do documento — FLUXOS-E-NAVEGACAO v1.0**