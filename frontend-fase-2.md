# Prompt — Frontend Fase 2

## Páginas Operacionais

### Sistema de Gestão — Clínica de Estética

Você vai construir as páginas operacionais do sistema de gestão para clínica de estética. A estrutura base já está criada (Fase 1) — sidebar, header, autenticação, design system e contextos globais já existem. Use tudo que foi criado na Fase 1 como base.

Você tem acesso ao Supabase via MCP. Siga **exatamente** as especificações abaixo. Não simplifique, não pule etapas, não invente padrões diferentes dos definidos.

----------

## DESIGN SYSTEM

Use **exatamente** o design system definido na Fase 1:

-   Fontes: `Cormorant Garamond` (títulos) + `DM Sans` (corpo)
-   Ícones: Lucide React (traço fino)
-   Bordas: `12px` cards, `8px` inputs/botões, `999px` badges
-   Cores: sempre usar os tokens CSS `--primary`, `--bg-card`, `--text-main`, etc.
-   Componentes: usar sempre `Button`, `Input`, `Card`, `Badge`, `Modal` criados na Fase 1

----------

## DEPENDÊNCIAS A INSTALAR

```bash
npm install @fullcalendar/react @fullcalendar/timegrid @fullcalendar/interaction @fullcalendar/core
npm install @hello-pangea/dnd
npm install date-fns

```

----------

## PÁGINA 1 — DASHBOARD

**Rota:** `/dashboard`

### Estrutura da página

```
┌─ Filtro de datas ──────────────────────────────────┐
│  [Hoje] [Ontem] [7 dias] [14 semanas] [Mês] [Ano] │
│  [Calendário: de ______ até ______]                │
└────────────────────────────────────────────────────┘

┌─ Cards de métricas (4 cards em linha) ─────────────────────────────┐
│  Agendamentos do período │ Comparecimentos │ Novos leads │ Novos clientes │
└────────────────────────────────────────────────────────────────────┘

┌─ Gráfico 1 — linha (100%) ─────────────────────────┐
│  Atendimentos no WhatsApp por dia                  │
└────────────────────────────────────────────────────┘

┌─ Gráfico 2 — barras (60%) ─┐  ┌─ Gráfico 3 — pizza (40%) ──┐
│  Dias com mais movimento   │  │  Horário dos contatos      │
└────────────────────────────┘  └────────────────────────────┘

┌─ Gráfico 4 — barras horiz. (60%) ──┐  ┌─ Card procedimentos (40%) ──┐
│  Procedimentos mais procurados     │  │  Procedimentos em destaque  │
└────────────────────────────────────┘  └─────────────────────────────┘

┌─ Aviso automático agente IA ───────────────────────┐
│  Copy nova                                         │
└────────────────────────────────────────────────────┘

┌─ Próximos agendamentos ────────────────────────────┐
│  lista                                             │
└────────────────────────────────────────────────────┘

```

### Filtro de datas

-   Filtros rápidos: `Hoje`, `Ontem`, `Últimos 7 dias`, `Últimas 14 semanas`, `Este mês`, `Este ano`
-   Filtro manual: dois inputs de data (de / até) com calendário — datas futuras bloqueadas
-   O filtro selecionado fica destacado com `--primary`
-   Todos os dados da página reagem ao filtro selecionado
-   Filtro padrão ao entrar na página: `Hoje`

### Cards de métricas

4 cards lado a lado com borda sutil e fundo `--bg-card`:

-   **Agendamentos do período** — buscar em `agendamentos_estetica` com `data_hora_inicio` no período filtrado
-   **Comparecimentos** — buscar em `agendamentos_estetica` com `status = 'compareceu'` no período
-   **Novos leads** — buscar em `leads_estetica` com `inicio_atendimento` no período
-   **Novos clientes** — buscar em `clientes_estetica` com `created_at` no período

Cada card tem: ícone Lucide, número em destaque (`Cormorant Garamond` 36px), label abaixo em DM Sans

### Gráfico 1 — Atendimentos no WhatsApp

-   **Título:** "Atendimentos no WhatsApp"
-   **Subtítulo:** "Total de leads atendidos pelo agente de IA por dia no período selecionado"
-   Tipo: linha | Biblioteca: Recharts `LineChart`
-   Dados: quantidade de leads agrupados por `inicio_atendimento` por dia no período filtrado
-   Cor da linha: `--primary`
-   Ponto destacado ao hover com tooltip mostrando valor exato
-   Eixo X: datas formatadas (DD/MM), Eixo Y: quantidade
-   Largura: 100%

### Gráfico 2 — Dias com mais movimento

-   **Título:** "Dias com mais movimento"
-   **Subtítulo:** "Veja em quais dias da semana sua clínica recebe mais contatos"
-   Tipo: barras verticais | Biblioteca: Recharts `BarChart`
-   Dados: quantidade de leads agrupados por dia da semana (seg a dom) no período filtrado
-   Cor das barras: `--primary-light` com opacidade
-   Eixo X: dias da semana (Seg, Ter, Qua, Qui, Sex, Sáb, Dom)
-   Largura: 60%

### Gráfico 3 — Horário dos contatos

-   **Título:** "Horário dos contatos"
-   **Subtítulo:** "Quantos leads chegaram dentro e fora do seu horário de funcionamento"
-   Tipo: pizza | Biblioteca: Recharts `PieChart`
-   Dados: leads cujo `inicio_atendimento` (hora) está dentro ou fora do horário de `clinic_hours`
-   Exibir **números absolutos** — ex: "15 dentro / 20 fora"
-   Cores: `--success` (dentro) e `--warning` (fora)
-   Legenda abaixo com os números
-   Largura: 40%

**Rodapé dinâmico do card:**

-   Exibir o horário comercial considerado no cálculo a partir do `ClinicContext`
-   Texto: `⚙️ Horário considerado: seg a sex 08:00–18:00, sáb 08:00–12:00` (exemplo)
-   Agrupar dias consecutivos com mesmo horário
-   Atualiza em tempo real quando admin salvar novos horários — sem reload

### Gráfico 4 — Procedimentos mais procurados

-   **Título:** "Procedimentos mais procurados"
-   **Subtítulo:** "Os serviços mais solicitados pelos seus leads no período"
-   Tipo: barras horizontais | Biblioteca: Recharts `BarChart` com `layout="vertical"`
-   Dados: agrupamento de `agendamentos_estetica.procedimento_nome` no período, ordenado por quantidade decrescente, top 8
-   Exibir o nome do procedimento no eixo Y
-   Cor das barras: `--primary`
-   Largura: 60%

### Card — Procedimentos em destaque

-   **Título:** "Procedimentos em destaque"
-   Largura: 40% — fica ao lado do Gráfico 4
-   Lista os mesmos procedimentos em formato de ranking visual
-   Cada item: posição (1º, 2º, 3º...), nome, quantidade, barra de progresso relativa ao maior valor
-   Cor da barra: `--primary` com opacidade decrescente conforme posição

### Aviso automático — Agente de IA

-   Calcular: quantidade de leads com `inicio_atendimento` fora do horário comercial no período
-   Estilo: card com borda esquerda `--primary`, ícone `Bot` do Lucide, fundo `--primary-light`
-   **Texto:**
    
    > _"{X} pessoas tentaram falar com sua clínica fora do horário de atendimento. Sem o agente de IA no WhatsApp, esses contatos teriam ido embora sem resposta — e provavelmente procurado a concorrência."_
    
-   Se `X = 0` no período filtrado: ocultar o aviso completamente

### Próximos agendamentos

-   Lista dos próximos 5 agendamentos a partir de agora
-   Exibir: nome do lead/cliente, procedimento (`procedimento_nome`), horário, agenda, status (badge)
-   Ordenado por `data_hora_inicio` crescente
-   Empty state se não houver agendamentos futuros

----------

## PÁGINA 2 — AGENDA

**Rota:** `/agenda`

### Estrutura da página

```
┌─ Header da página ─────────────────────────────────┐
│  [← Semana anterior]  10/03 - 16/03  [Semana →]   │
│  [+ Nova agenda]                                   │
└────────────────────────────────────────────────────┘

┌─ Agenda: Dra. Ana ─────────────────────────────────┐  ← cor da agenda
│  [Calendário semanal FullCalendar]                 │
└────────────────────────────────────────────────────┘

┌─ Agenda: Sala 2 ───────────────────────────────────┐  ← cor da agenda
│  [Calendário semanal FullCalendar]                 │
└────────────────────────────────────────────────────┘

```

### Bibliotecas

-   **FullCalendar** com plugins: `@fullcalendar/timegrid` e `@fullcalendar/interaction`
-   Visualização: `timeGridWeek` (semana)
-   Locale: português brasileiro

### Múltiplas agendas empilhadas

-   Buscar todas as agendas ativas da tabela `agendas`
-   Renderizar um bloco de calendário por agenda, empilhados verticalmente
-   Cada bloco tem:
    -   Header com nome da agenda (`Cormorant Garamond` 18px bold)
    -   Barra colorida com `agenda.cor`
    -   FullCalendar com os agendamentos daquela agenda
    -   Botões de editar e excluir agenda (somente admin)

### Configuração do FullCalendar por agenda

```typescript
<FullCalendar
  plugins={[timeGridPlugin, interactionPlugin]}
  initialView="timeGridWeek"
  locale={ptBrLocale}
  headerToolbar={false}
  slotMinTime="06:00:00"
  slotMaxTime="22:00:00"
  slotDuration="00:60:00"
  allDaySlot={false}
  height="auto"
  events={agendamentosDestaAgenda}
  dateClick={handleSlotClick}
  eventClick={handleEventClick}
  businessHours={horarioDestaAgenda}
  eventColor={agenda.cor}
/>

```

### Navegação de semana (global)

-   Botões `←` e `→` no topo navegam **todas as agendas simultaneamente**
-   Exibir intervalo: ex: `10/03 - 16/03/2025`
-   Todas as instâncias do FullCalendar atualizam juntas via ref

### Criar novo agendamento — clicar em slot vazio

Modal com:

-   Campo: Lead ou Cliente (busca por nome ou WhatsApp — autocomplete em `leads_estetica` e `clientes_estetica`)
-   Campo: Procedimento (texto livre — campo `procedimento_nome`)
-   Campo: Data e hora (pré-preenchidos com o slot clicado)
-   Campo: Agenda (pré-preenchida com a agenda clicada)
-   Campo: Observações (textarea opcional)
-   Ao salvar:
    1.  Validar que o slot está disponível (sem conflito na agenda)
    2.  Inserir em `agendamentos_estetica` — `data_hora_fim` é calculada automaticamente pelo banco (+60 min)
    3.  Atualizar o calendário em tempo real sem reload

### Visualizar/editar agendamento — clicar em evento existente

**Informações exibidas:**

-   Nome do lead/cliente
-   Procedimento (`procedimento_nome`)
-   Data e hora início/fim
-   Status atual (badge)
-   Agenda
-   Observações

**Ações disponíveis:**

-   **Alterar status** — select: `agendado`, `confirmado`, `compareceu`, `faltou`, `cancelado`
    -   Ao marcar `compareceu` → trigger do banco converte lead em cliente automaticamente
-   **Reagendar** — abre modal para escolher nova data/hora
-   **Cancelar agendamento** — botão vermelho com confirmação → `status = 'cancelado'`

### Criar nova agenda — botão "+ Nova agenda"

Modal com:

-   Campo: Nome da agenda (obrigatório)
-   Campo: Cor (color picker com paleta pré-definida)
-   Ao salvar:
    1.  Inserir em `agendas`
    2.  O trigger do banco cria as 7 linhas em `agenda_hours` automaticamente
    3.  Novo bloco aparece na página imediatamente

### Editar agenda

Modal com:

-   Campo: Nome
-   Campo: Cor
-   **Seção: Horários de funcionamento** — 7 dias com toggle aberto/fechado + hora início e fim
    -   Ao salvar → atualizar `agenda_hours`

### Excluir agenda

-   Modal de confirmação
-   Ao confirmar → `ativo = false` em `agendas` (soft delete)

----------

## PÁGINA 3 — CRM KANBAN

**Rota:** `/crm`

### Estrutura da página

```
┌─ Header ───────────────────────────────────────────┐
│  CRM — Funil de Atendimento    [+ Novo lead]       │
└────────────────────────────────────────────────────┘

┌─────────┐ ┌──────────┐ ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│ Iniciou │ │Conversando│ │Agendado │ │Compareceu│ │ Cancelou │ │Follow Up │ │Abandonou │
│   (3)  │ │    (5)   │ │   (2)   │ │   (1)    │ │   (2)    │ │   (4)    │ │   (1)    │
└─────────┘ └──────────┘ └─────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘

```

### Biblioteca

-   **@hello-pangea/dnd** para drag-and-drop
-   Animações suaves ao arrastar e soltar
-   Visual de "fantasma" (ghost) ao arrastar o card

### Colunas do Kanban

7 colunas fixas:

Coluna

Status no banco

Cor do header

Iniciou o Atendimento

`iniciou_atendimento`

`--primary` suave

Conversando

`conversando`

azul suave

Agendado

`agendado`

`--success` suave

Compareceu

`compareceu`

`--success`

Cancelou o Agendamento

`cancelou_agendamento`

`--warning` suave

Follow Up

`follow_up`

laranja suave

Abandonou a Conversa

`abandonou_conversa`

cinza suave

Cada coluna exibe a quantidade de cards entre parênteses no header.

### Cards do Kanban

Cada card exibe:

-   Nome do lead (ou "Lead sem nome" se `nome_lead` for null)
-   WhatsApp
-   Procedimento de interesse (se existir)
-   Tempo desde a última mensagem — ex: "há 2h", "há 3 dias" (calculado de `minutos_ultima_mensagem`)
-   Badge do status atual

**Comportamento ao arrastar:**

-   Ao soltar em nova coluna → `UPDATE leads_estetica SET status = 'novo_status' WHERE id = lead_id`
-   Atualizar a UI imediatamente (optimistic update)
-   Em caso de erro → reverter o card e exibir toast de erro

**Regra especial — coluna "Compareceu":**

-   Ao mover para "Compareceu" → exibir modal de confirmação: _"Confirmar que este lead compareceu à clínica? Ele será promovido para Cliente."_
-   Ao confirmar → atualizar status. O trigger converte automaticamente para cliente.
-   Ao cancelar → reverter card para coluna anterior

### Criar novo lead — botão "+ Novo lead"

Modal com:

-   Campo: WhatsApp (obrigatório)
-   Campo: Nome
-   Campo: Procedimento de interesse
-   Campo: Motivo do contato
-   Status inicial: `iniciou_atendimento`
-   Ao salvar → inserir em `leads_estetica` e adicionar card na primeira coluna

### Clicar em um card

Abre drawer lateral com todos os dados do lead:

-   Nome, WhatsApp, status, procedimento de interesse, motivo do contato
-   Resumo da conversa
-   Data de início do atendimento (`inicio_atendimento`)
-   Última mensagem (timestamp)
-   Follow ups 1, 2 e 3 (se preenchidos, mostrar data/hora)
-   Data do agendamento (se existir)
-   Valor pago (se existir — exibir formatado como R$)
-   Data de nascimento e gênero (se existir)
-   Observações (se existir)
-   Botão "Ver agendamento" (se `id_agendamento` existir — redireciona para a agenda)
-   Botão "Editar" — abre campos editáveis inline
-   **Campos Chatwoot NÃO devem aparecer em nenhum lugar**

----------

## PÁGINA 4 — LEADS / CLIENTES

**Rota:** `/leads-clientes`

### Estrutura da página

```
┌─ Explicação visual ────────────────────────────────┐
│  LEAD: entrou em contato, ainda não compareceu     │
│  CLIENTE: agendou e compareceu pelo menos 1x       │
└────────────────────────────────────────────────────┘

┌─ Filtro de datas ──────────────────────────────────┐
│  [Hoje] [Ontem] [7 dias] [14 semanas] [Mês] [Ano] │
│  [Calendário manual]                               │
└────────────────────────────────────────────────────┘

[Aba: Leads]  [Aba: Clientes]

┌─ Tabela ───────────────────────────────────────────┐
│  Busca por nome ou WhatsApp                        │
│  ...linhas da tabela...                            │
└────────────────────────────────────────────────────┘

```

### Explicação visual no topo

Dois cards lado a lado, sempre visíveis:

-   **Lead** — ícone `UserSearch`, cor `--primary`, texto explicativo
-   **Cliente** — ícone `UserCheck`, cor `--success`, texto explicativo

### Filtro de datas

Mesmo padrão do Dashboard: filtros rápidos + calendário manual com datas futuras bloqueadas.

### Aba: Leads

**Query:** `SELECT * FROM leads_estetica WHERE id NOT IN (SELECT lead_id FROM clientes_estetica)` + filtro de datas por `inicio_atendimento`

**Colunas da tabela:**

Coluna

Dados

Nome

`nome_lead` ou "Sem nome"

WhatsApp

`whatsapp_lead`

Procedimento

`procedimento_interesse`

Status

Badge do status Kanban

Última mensagem

tempo relativo de `ultima_mensagem`

Agendamento

data de `data_agendamento` formatada (se existir)

Iniciou em

`inicio_atendimento` formatado

-   Campo de busca: filtrar por nome ou WhatsApp em tempo real
-   Clicar na linha → abrir drawer com todos os dados do lead (mesmo drawer do CRM)
-   **Campos Chatwoot nunca devem aparecer**

### Aba: Clientes

**Query:** `SELECT clientes_estetica.*, leads_estetica.* FROM clientes_estetica JOIN leads_estetica ON clientes_estetica.lead_id = leads_estetica.id` + filtro de datas por `clientes_estetica.created_at`

**Colunas da tabela:**

Coluna

Dados

Nome

`nome_lead`

WhatsApp

`whatsapp_lead`

Procedimentos realizados

quantidade de `agendamentos_estetica` com `status = 'compareceu'`

Próximo agendamento

próximo agendamento futuro do cliente

Cliente desde

`data_primeira_visita` formatada

-   Campo de busca: filtrar por nome ou WhatsApp
-   Clicar na linha → drawer com:
    -   Dados básicos do cliente
    -   Campos extras: `data_nascimento`, `genero`, `valor_pago` (R$), `observacoes`
    -   Histórico de procedimentos realizados (lista de `agendamentos_estetica` com `status = 'compareceu'`)
    -   Próximo agendamento (se existir)
    -   Botão "Ver no CRM" — redireciona para o card no Kanban

----------

## REGRAS GERAIS OBRIGATÓRIAS

1.  **Design system:** usar sempre os tokens CSS e componentes da Fase 1
2.  **Loading states:** todo carregamento deve ter skeleton ou spinner
3.  **Feedback visual:** toda ação deve ter toast de sucesso ou erro
4.  **Campos Chatwoot:** NUNCA exibir `id_conta_chatwoot`, `id_conversa_chatwoot`, `id_lead_chatwoot` ou `inbox_id_chatwoot` em nenhum lugar
5.  **Tempo relativo:** usar `date-fns` para tempos relativos (ex: "há 2h")
6.  **Datas:** sempre no formato brasileiro (DD/MM/YYYY HH:mm)
7.  **Timezone:** sempre `America/Sao_Paulo`
8.  **Responsividade:** todas as páginas devem funcionar em desktop, tablet e mobile
9.  **Optimistic update:** Kanban atualiza UI antes de confirmar no banco — reverter em erro
10.  **Busca em tempo real:** sem precisar pressionar Enter
11.  **Paginação:** tabelas com mais de 20 linhas devem ter paginação
12.  **Empty states:** ícone + mensagem amigável quando não houver dados
13.  **Confirmar ações destrutivas:** cancelar agendamento, mover para "Compareceu" — sempre pedir confirmação
14.  **Valor pago:** sempre exibir formatado como moeda brasileira (R$)
15.  **Procedimento:** campo texto livre em agendamentos — sem select de procedimentos cadastrados