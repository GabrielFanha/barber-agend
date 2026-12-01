# PRD — Sistema de Agenda para Barbearia

**Versão:** 1.0  
**Data:** 05/11/2026  
**Status:** Requisitos funcionais consolidados

---

## 1. Visão geral

O projeto consiste no desenvolvimento de uma aplicação web progressiva (PWA) para gerenciamento de uma barbearia.

O sistema permitirá que o proprietário/administre os agendamentos, clientes, serviços, pacotes e créditos, além de disponibilizar uma página pública para que os clientes realizem seus próprios agendamentos.

A aplicação deverá funcionar em computadores e dispositivos móveis, com interface responsiva e instalação como PWA.

O MVP será desenvolvido para atender somente uma barbearia, com um único administrador que também será o barbeiro.

## 2. Problema identificado

O gerenciamento de horários, clientes e pacotes pode se tornar desorganizado quando realizado manualmente ou por ferramentas separadas.

O sistema busca centralizar essas operações, oferecendo:

- Organização da agenda.
- Agendamento online pelos clientes.
- Cadastro e histórico de clientes.
- Gerenciamento de serviços e preços.
- Controle de pacotes e créditos.
- Controle dos horários de funcionamento e bloqueios.
- Consulta rápida das informações da barbearia.

## 3. Objetivos do produto

### 3.1 Objetivo principal

Desenvolver um sistema simples, organizado e confiável para gerenciar a rotina de uma barbearia, reduzindo o trabalho manual e facilitando o agendamento de serviços.

### 3.2 Objetivos específicos

- Permitir que o cliente agende serviços sem precisar criar uma conta.
- Permitir que o administrador gerencie todos os agendamentos.
- Evitar conflitos de horários.
- Manter um cadastro centralizado de clientes.
- Controlar pacotes e créditos de serviços.
- Preservar o histórico de agendamentos e movimentações.
- Oferecer uma experiência responsiva em celular e computador.

## 4. Público e usuários

### 4.1 Administrador

O proprietário da barbearia será o único administrador do sistema.

Responsabilidades:

- Gerenciar a agenda.
- Criar, editar e cancelar agendamentos.
- Cadastrar e editar clientes.
- Cadastrar e editar serviços.
- Criar e vender pacotes.
- Gerenciar créditos e registrar consumos.
- Configurar horários de funcionamento.
- Criar pausas e bloqueios.
- Consultar indicadores e histórico.

### 4.2 Cliente

O cliente utilizará a página pública para consultar os horários disponíveis e realizar agendamentos.

Não será necessário criar uma conta ou realizar login.

Para concluir o agendamento, deverá informar:

- Nome.
- Telefone.

## 5. Escopo do MVP

### 5.1 Área administrativa

O sistema deverá possuir:

- Login administrativo.
- Dashboard com agenda do dia.
- Agenda diária, semanal e em formato de lista.
- Cadastro e gerenciamento de clientes.
- Cadastro e gerenciamento de serviços.
- Gerenciamento de pacotes.
- Carteira de créditos dos clientes.
- Registro de venda de pacotes.
- Registro manual de consumo de créditos.
- Cadastro de horários de funcionamento.
- Configuração de pausas.
- Cadastro de bloqueios de agenda.
- Criação de agendamentos manuais.
- Edição e cancelamento de agendamentos.
- Histórico de agendamentos.
- Indicadores básicos.

### 5.2 Área pública de agendamento

O cliente deverá conseguir:

1. Acessar a página de agendamento.
2. Selecionar um ou mais serviços.
3. Consultar as datas e os horários disponíveis.
4. Selecionar um horário.
5. Informar nome e telefone.
6. Confirmar o agendamento.
7. Visualizar a confirmação na tela.

O sistema deverá validar novamente a disponibilidade antes de gravar a reserva.

### 5.3 Clientes

O cadastro deverá conter:

- Nome.
- Telefone.

O administrador poderá consultar os dados e o histórico de agendamentos do cliente.

O histórico deverá apresentar também os agendamentos cancelados.

### 5.4 Serviços

O administrador poderá cadastrar e gerenciar serviços com:

- Nome.
- Descrição, quando aplicável.
- Preço.
- Duração em minutos.
- Disponibilidade para agendamento.

O preço e a duração utilizados em uma reserva deverão ser preservados como valores históricos, mesmo que o serviço seja alterado posteriormente.

### 5.5 Pacotes e créditos

O sistema deverá permitir a criação de pacotes com diferentes combinações de serviços e quantidades.

Exemplo:

- 4 cortes de cabelo.
- 2 serviços de barba.
- Valor total do pacote: R$ 150,00.

O administrador poderá:

- Cadastrar pacotes.
- Vender pacotes para clientes.
- Ajustar o valor no momento da venda.
- Consultar a carteira de créditos.
- Conceder créditos manualmente.
- Registrar o consumo de créditos.
- Consultar o histórico de movimentações.

Os créditos serão consumidos manualmente pelo administrador quando o serviço for realizado, e não no momento do agendamento.

Cada aquisição de pacote deverá possuir controle independente de saldo e validade.

### 5.6 Agenda e funcionamento

O administrador poderá configurar:

- Dias de funcionamento.
- Horários diferentes para cada dia da semana.
- Pausas.
- Bloqueios específicos com motivo.
- Exceções de horário.

Os horários disponíveis para os clientes serão calculados conforme a duração dos serviços e a disponibilidade da agenda.

O administrador poderá realizar agendamentos em qualquer horário, inclusive fora do funcionamento configurado.

## 6. Requisitos funcionais

### Autenticação e acesso

**RF-001 — Login administrativo**  
O sistema deverá permitir que o administrador acesse a área administrativa por autenticação.

**RF-002 — Proteção da área administrativa**  
As páginas e operações administrativas deverão exigir autenticação válida.

**RF-003 — Encerramento de sessão**  
O administrador deverá conseguir encerrar sua sessão.

### Dashboard e agenda

**RF-004 — Dashboard inicial**  
Após o login, o sistema deverá apresentar a agenda do dia.

**RF-005 — Visualização da agenda**  
O administrador deverá conseguir visualizar a agenda em formato diário, semanal e lista.

**RF-006 — Criação de agendamento manual**  
O administrador deverá conseguir criar agendamentos diretamente pela área administrativa, escolhendo cliente, serviços, data e horário.

**RF-007 — Edição de agendamento**  
O administrador poderá editar os dados permitidos de um agendamento, respeitando as regras de consumo de créditos e integridade.

**RF-008 — Cancelamento de agendamento**  
O administrador deverá conseguir cancelar um agendamento, preservando seu histórico e liberando o horário.

### Clientes

**RF-009 — Cadastro de clientes**  
O sistema deverá permitir cadastrar clientes com nome e telefone.

**RF-010 — Consulta de clientes**  
O administrador deverá conseguir consultar os clientes cadastrados.

**RF-011 — Histórico do cliente**  
O sistema deverá apresentar o histórico de agendamentos do cliente, incluindo os cancelados.

### Serviços

**RF-012 — Cadastro de serviços**  
O administrador deverá conseguir cadastrar serviços com nome, preço e duração.

**RF-013 — Edição de serviços**  
O administrador deverá conseguir editar as informações dos serviços.

**RF-014 — Disponibilidade de serviços**  
O administrador deverá conseguir controlar quais serviços estão disponíveis para agendamento.

### Agendamento online

**RF-015 — Seleção de serviços**  
O cliente deverá conseguir selecionar um ou mais serviços para uma única reserva.

**RF-016 — Consulta de horários**  
O sistema deverá apresentar os horários disponíveis conforme as regras de funcionamento, duração e disponibilidade.

**RF-017 — Identificação do cliente**  
O sistema deverá solicitar nome e telefone na etapa final do agendamento online.

**RF-018 — Confirmação do agendamento**  
O sistema deverá confirmar automaticamente a reserva quando ela for gravada com sucesso e a disponibilidade for validada.

**RF-019 — Limites de antecedência**  
O agendamento online deverá respeitar a antecedência mínima de uma hora e máxima de 30 dias.

### Pacotes e créditos

**RF-020 — Cadastro de pacotes**  
O administrador deverá conseguir cadastrar pacotes com diferentes serviços e quantidades de créditos.

**RF-021 — Venda de pacotes**  
O administrador deverá conseguir registrar a venda de um pacote para um cliente, informando o valor pago.

**RF-022 — Carteira de créditos**  
O sistema deverá apresentar os créditos disponíveis por cliente e por aquisição de pacote.

**RF-023 — Consumo e movimentações**  
O administrador deverá conseguir registrar o consumo de créditos e consultar o histórico de movimentações.

### Configurações e indicadores

**RF-024 — Configuração da agenda**  
O administrador deverá conseguir configurar horários, pausas, bloqueios e demais regras de funcionamento.

**RF-025 — Indicadores**  
O sistema deverá apresentar indicadores básicos de agendamentos, clientes e serviços mais utilizados.

## 7. Requisitos não funcionais

**RNF-001 — Responsividade**  
A aplicação deverá funcionar adequadamente em celulares, tablets e computadores.

**RNF-002 — PWA**  
A aplicação deverá permitir instalação como Progressive Web App em dispositivos compatíveis.

**RNF-003 — Usabilidade**  
A interface deverá priorizar simplicidade, clareza e facilidade de operação.

**RNF-004 — Segurança**  
As operações administrativas deverão ser protegidas por autenticação e autorização.

**RNF-005 — Integridade dos dados**  
O sistema deverá proteger a integridade dos agendamentos, clientes, pacotes e movimentações de créditos.

**RNF-006 — Consistência de horários**  
O sistema deverá impedir reservas online conflitantes, inclusive quando houver tentativas simultâneas.

**RNF-007 — Histórico**  
Operações importantes, como cancelamentos, consumos e estornos, deverão preservar rastreabilidade.

**RNF-008 — Manutenibilidade**  
O código deverá ser organizado em módulos e componentes com responsabilidades claras.

**RNF-009 — Desempenho**  
As telas administrativas e públicas deverão apresentar carregamento adequado para o uso cotidiano.

**RNF-010 — Compatibilidade**  
A aplicação deverá funcionar nos navegadores modernos mais utilizados.

## 8. Regras gerais de produto

- Uma única barbearia será atendida no MVP.
- O proprietário será o único administrador e barbeiro.
- O cliente não precisará criar conta.
- Um agendamento poderá conter vários serviços.
- A duração da reserva será a soma das durações dos serviços selecionados.
- Não haverá intervalo obrigatório entre serviços.
- A confirmação online ocorrerá somente na tela.
- O cliente deverá entrar em contato com a barbearia para solicitar cancelamento.
- O administrador será responsável por efetivar o cancelamento.
- Agendamentos cancelados permanecerão no histórico.
- O preço e a duração originais da reserva deverão ser preservados.
- O consumo de créditos será registrado manualmente pelo administrador quando o serviço for realizado.
- O sistema não terá controle operacional de presença, ausência ou conclusão do atendimento no MVP.

## 9. Fora do escopo do MVP

Não fazem parte da primeira versão:

- Chatbot ou atendimento automatizado por inteligência artificial.
- Integração automática com WhatsApp.
- Envio automático de lembretes.
- Pagamento online.
- Área autenticada para clientes.
- Aplicativo nativo Android ou iOS.
- Gestão de múltiplos barbeiros.
- Gestão de múltiplas unidades.
- Modelo SaaS para várias barbearias.
- Controle financeiro completo.
- Controle de estoque.
- Comissões de funcionários.
- Controle de presença, ausência ou conclusão do atendimento como status operacional.

## 10. Critérios gerais de aceitação

O MVP será considerado funcional quando:

1. O administrador conseguir acessar o sistema com autenticação.
2. O administrador conseguir cadastrar clientes e serviços.
3. O administrador conseguir configurar horários, pausas e bloqueios.
4. O administrador conseguir criar, editar e cancelar agendamentos dentro das regras.
5. O cliente conseguir realizar um agendamento online sem criar conta.
6. O sistema impedir conflitos de horários.
7. O sistema respeitar os limites de antecedência online.
8. O administrador conseguir cadastrar, vender e gerenciar pacotes.
9. O administrador conseguir registrar consumo e consultar o histórico de créditos.
10. Os dados históricos permanecerem consistentes após alterações nos serviços e pacotes.
11. A aplicação funcionar adequadamente em celular e computador.
12. As páginas administrativas permanecerem protegidas.

## 11. Diretrizes técnicas previstas

A stack considerada para o projeto é:

- **Frontend:** Vue 3.
- **Ferramenta de build:** Vite.
- **Estilização:** Tailwind CSS.
- **Banco de dados:** PostgreSQL via Supabase.
- **Autenticação administrativa:** Supabase Auth.
- **Backend e persistência:** Supabase, com regras de acesso e operações transacionais adequadas.
- **PWA:** vite-plugin-pwa.
- **Hospedagem do frontend:** Cloudflare Pages.
- **Backup do banco:** GitHub Actions e bucket privado no Cloudflare R2.

A arquitetura aprovada está em [ARQUITETURA.md](ARQUITETURA.md).

## 12. Decisões consolidadas

- Produto para uma barbearia.
- Um único administrador/barbeiro.
- Agendamentos manuais e online.
- Confirmação automática do agendamento online.
- Antecedência online mínima de uma hora e máxima de 30 dias.
- Sem intervalo obrigatório entre serviços.
- Duração calculada pela soma dos serviços.
- Cliente sem login.
- Identificação por nome e telefone.
- Cancelamento realizado pelo administrador.
- Histórico de cancelamentos preservado.
- Pacotes com serviços e quantidades variados.
- Créditos consumidos manualmente no momento da realização do serviço.
- Carteira de créditos compartilhada pela barbearia.
- PWA responsiva para celular e computador.

---

**Fim do PRD v1.0**