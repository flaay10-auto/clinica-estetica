# Prompt — Frontend Fase 3

## Documentação da API

### Sistema de Gestão — Clínica de Estética

Você vai construir a página de documentação interativa da API do sistema de gestão para clínica de estética. A estrutura base (Fase 1) e as páginas operacionais (Fase 2) já estão criadas. Use tudo que foi criado nas fases anteriores como base.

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

## PÁGINA — DOCUMENTAÇÃO DA API

**Rota:** `/documentacao-api`

### Visão geral da página

Esta página serve como referência técnica completa para integração com N8N e agentes de IA externos. Ela exibe a documentação de todos os endpoints com cURLs interativos — o token ativo e o agenda_id selecionado preenchem os cURLs automaticamente, sem que o usuário precise editar manualmente.

### Estrutura da página

```
┌─ Header da página ─────────────────────────────────┐
│  Documentação da API                               │
│  "Use os endpoints abaixo para integrar seu        │
│   agente de IA e N8N com o sistema de              │
│   agendamento da clínica."                         │
└────────────────────────────────────────────────────┘

┌─ Painel de configuração rápida ────────────────────┐
│  Token ativo:  [select token]                      │
│  Agenda:       [select agenda]                     │
│  Base URL:     https://projeto.supabase.co/...     │
└────────────────────────────────────────────────────┘

┌─ Navegação lateral ──┐  ┌─ Conteúdo do endpoint ──┐
│  1. Marcar           │  │  Seção detalhada do      │
│  2. Reagendar        │  │  endpoint selecionado    │
│  3. Cancelar         │  │                          │
│  4. Ver horários     │  │                          │
└──────────────────────┘  └──────────────────────────┘

```

----------

### Painel de configuração rápida

Card no topo com fundo `--primary-light` e borda `--primary`.

**Campo: Token ativo**

-   Select com todos os tokens de `api_tokens` onde `ativo = true`
-   Exibir o `label` de cada token
-   Ao selecionar → todos os cURLs atualizam substituindo `{TOKEN}` pelo valor mascarado — ex: `••••••tk_prod` (últimos 8 caracteres)
-   Aviso: _"O token real não é exibido por segurança. Copie o cURL e substitua pelo token completo gerado em Configurações → Token de API."_
-   Se não houver tokens ativos → _"Nenhum token ativo encontrado. Crie um token em Configurações → Token de API."_

**Campo: Agenda**

-   Select com todas as agendas de `agendas` onde `ativo = true`
-   Ao selecionar → todos os cURLs atualizam substituindo `{AGENDA_ID}` pelo UUID real

**Campo: Base URL**

-   Preenchido automaticamente a partir de `VITE_SUPABASE_URL`
-   Formato: `https://seu-projeto.supabase.co/functions/v1`
-   Botão de copiar ao lado

----------

### Navegação lateral (índice)

Menu fixo à esquerda com os 4 endpoints. Smooth scroll ao clicar. Item ativo destacado com `--primary` via `IntersectionObserver`.

```
Endpoints
├── POST   Marcar agendamento
├── PUT    Reagendar agendamento
├── DELETE Cancelar agendamento
└── GET    Consultar horários

```

Badges coloridos por método:

-   `POST` → verde | `PUT` → azul | `DELETE` → vermelho | `GET` → cinza

----------

### Estrutura de cada seção de endpoint

```
┌─ Badge método + título ────────────────────────────┐
│  [POST]  Marcar Agendamento                        │
│  Descrição curta do endpoint                       │
└────────────────────────────────────────────────────┘

┌─ Parâmetros ───────────────────────────────────────┐
│  Tabela: Campo | Tipo | Obrigatório | Descrição    │
└────────────────────────────────────────────────────┘

┌─ cURL ─────────────────────────────────────────────┐
│  [bloco de código com syntax highlight]            │
│  [botão copiar no canto superior direito]          │
└────────────────────────────────────────────────────┘

┌─ Resposta de sucesso ──────────────────────────────┐
│  [bloco de código JSON com syntax highlight]       │
└────────────────────────────────────────────────────┘

┌─ Situações e erros possíveis ──────────────────────┐
│  Tabela: HTTP | situacao | Motivo                  │
└────────────────────────────────────────────────────┘

```

----------

### ENDPOINT 1 — Marcar Agendamento

**Badge:** `POST` (verde) **Título:** Marcar Agendamento **Descrição:** _"Cria um novo agendamento na agenda informada para um lead ou cliente existente no sistema. Duração fixa de 60 minutos."_

**Tabela de parâmetros:**

Campo

Tipo

Obrigatório

Descrição

`agenda_id`

UUID

SIM

ID da agenda — preenchido automaticamente acima

`lead_id`

UUID

CONDICIONAL

Obrigatório se não informar `cliente_id`

`cliente_id`

UUID

CONDICIONAL

Obrigatório se não informar `lead_id`

`data`

String

SIM

Formato `YYYY-MM-DD`

`hora`

String

SIM

Formato `HH:MM`

`procedimento_nome`

String

NÃO

Nome do procedimento (texto livre)

`nome_lead`

String

NÃO

Nome do lead

`whatsapp_lead`

String

NÃO

WhatsApp do lead

`observacoes`

String

NÃO

Observações livres

**cURL (dinâmico):**

```bash
curl -X POST {BASE_URL}/agendamentos \
  -H "Authorization: Bearer {TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "agenda_id": "{AGENDA_ID}",
    "lead_id": "UUID_DO_LEAD",
    "procedimento_nome": "Limpeza de Pele",
    "nome_lead": "Maria Silva",
    "whatsapp_lead": "5548999999999",
    "data": "2025-03-15",
    "hora": "14:00"
  }'

```

**Resposta de sucesso (201):**

```json
{
  "sucesso": true,
  "situacao": "AGENDAMENTO_CRIADO",
  "mensagem": "Agendamento criado com sucesso.",
  "agendamento": {
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "agenda_id": "3d94b8e2-1c7a-4f9d-b123-456789abcdef",
    "lead_id": "a1b2c3d4-1234-5678-abcd-ef0123456789",
    "cliente_id": null,
    "procedimento_nome": "Limpeza de Pele",
    "nome_lead": "Maria Silva",
    "whatsapp_lead": "5548999999999",
    "data_hora_inicio": "2025-03-15T14:00:00-03:00",
    "data_hora_fim": "2025-03-15T15:00:00-03:00",
    "status": "agendado"
  }
}

```

**Tabela de situações e erros:**

HTTP

situacao

Motivo

`201`

`AGENDAMENTO_CRIADO`

Agendamento criado com sucesso

`200`

`HORARIO_OCUPADO`

Slot indisponível — resposta inclui 3 sugestões

`200`

`AGENDA_FECHADA`

Agenda fechada no dia solicitado

`200`

`DATA_PASSADA`

Data anterior a hoje

`401`

`TOKEN_INVALIDO`

Token ausente ou inválido

`401`

`TOKEN_DESABILITADO`

Token desabilitado permanentemente

`403`

`AGENDA_NAO_ENCONTRADA`

agenda_id inválido ou inativo

`404`

`LEAD_NAO_ENCONTRADO`

lead_id não existe

`404`

`CLIENTE_NAO_ENCONTRADO`

cliente_id não existe

`422`

`CAMPO_OBRIGATORIO_AUSENTE`

lead_id e cliente_id ausentes

`422`

`FORMATO_INVALIDO`

Formato de data ou hora inválido

`500`

`ERRO_INTERNO`

Erro inesperado do servidor

----------

### ENDPOINT 2 — Reagendar Agendamento

**Badge:** `PUT` (azul) **Título:** Reagendar Agendamento **Descrição:** _"Altera a data e/ou hora de um agendamento existente. O ID do agendamento é retornado no momento da criação."_

**Tabela de parâmetros:**

Campo

Onde

Obrigatório

Descrição

`:id`

URL

SIM

ID do agendamento a reagendar

`agenda_id`

Body

SIM

ID da agenda — preenchido automaticamente

`data`

Body

SIM

Nova data no formato `YYYY-MM-DD`

`hora`

Body

SIM

Novo horário no formato `HH:MM`

**cURL (dinâmico):**

```bash
curl -X PUT {BASE_URL}/agendamentos/ID_DO_AGENDAMENTO \
  -H "Authorization: Bearer {TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "agenda_id": "{AGENDA_ID}",
    "data": "2025-03-20",
    "hora": "10:00"
  }'

```

**Resposta de sucesso (200):**

```json
{
  "sucesso": true,
  "situacao": "AGENDAMENTO_REAGENDADO",
  "mensagem": "Agendamento reagendado com sucesso.",
  "agendamento": {
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "agenda_id": "3d94b8e2-1c7a-4f9d-b123-456789abcdef",
    "procedimento_nome": "Limpeza de Pele",
    "nome_lead": "Maria Silva",
    "whatsapp_lead": "5548999999999",
    "data_hora_inicio": "2025-03-20T10:00:00-03:00",
    "data_hora_fim": "2025-03-20T11:00:00-03:00",
    "status": "agendado"
  }
}

```

**Tabela de situações e erros:**

HTTP

situacao

Motivo

`200`

`AGENDAMENTO_REAGENDADO`

Reagendado com sucesso

`200`

`HORARIO_OCUPADO`

Novo slot indisponível — inclui 3 sugestões

`200`

`AGENDA_FECHADA`

Agenda fechada no novo dia solicitado

`200`

`DATA_PASSADA`

Nova data anterior a hoje

`401`

`TOKEN_INVALIDO`

Token ausente ou inválido

`401`

`TOKEN_DESABILITADO`

Token desabilitado permanentemente

`403`

`AGENDA_NAO_ENCONTRADA`

agenda_id inválido ou inativo

`403`

`ACESSO_NEGADO`

Agendamento não pertence à agenda informada

`404`

`AGENDAMENTO_NAO_ENCONTRADO`

ID do agendamento não existe

`422`

`CAMPO_OBRIGATORIO_AUSENTE`

Campo obrigatório não informado

`422`

`FORMATO_INVALIDO`

Formato de data ou hora inválido

`422`

`AGENDAMENTO_CANCELADO_NAO_REAGENDAVEL`

Não é possível reagendar um cancelado

`500`

`ERRO_INTERNO`

Erro inesperado do servidor

----------

### ENDPOINT 3 — Cancelar Agendamento

**Badge:** `DELETE` (vermelho) **Título:** Cancelar Agendamento **Descrição:** _"Cancela um agendamento existente. O registro não é deletado — o status é alterado para `cancelado`."_

**Tabela de parâmetros:**

Campo

Onde

Obrigatório

Descrição

`:id`

URL

SIM

ID do agendamento a cancelar

`agenda_id`

Body

SIM

ID da agenda — preenchido automaticamente

**cURL (dinâmico):**

```bash
curl -X DELETE {BASE_URL}/agendamentos/ID_DO_AGENDAMENTO \
  -H "Authorization: Bearer {TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "agenda_id": "{AGENDA_ID}"
  }'

```

**Resposta de sucesso (200):**

```json
{
  "sucesso": true,
  "situacao": "AGENDAMENTO_CANCELADO",
  "mensagem": "Agendamento cancelado com sucesso.",
  "agendamento": {
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "status": "cancelado"
  }
}

```

**Tabela de situações e erros:**

HTTP

situacao

Motivo

`200`

`AGENDAMENTO_CANCELADO`

Cancelado com sucesso

`401`

`TOKEN_INVALIDO`

Token ausente ou inválido

`401`

`TOKEN_DESABILITADO`

Token desabilitado permanentemente

`403`

`AGENDA_NAO_ENCONTRADA`

agenda_id inválido ou inativo

`403`

`ACESSO_NEGADO`

Agendamento não pertence à agenda informada

`404`

`AGENDAMENTO_NAO_ENCONTRADO`

ID do agendamento não existe

`422`

`CAMPO_OBRIGATORIO_AUSENTE`

agenda_id ausente no body

`422`

`AGENDAMENTO_JA_CANCELADO`

Agendamento já está cancelado

`500`

`ERRO_INTERNO`

Erro inesperado do servidor

----------

### ENDPOINT 4 — Consultar Horários Disponíveis

**Badge:** `GET` (cinza) **Título:** Consultar Horários Disponíveis **Descrição:** _"Consulta a disponibilidade de horários em uma agenda. Informe `data` + `hora` para verificar um horário específico, ou apenas `data` para listar todos os slots livres do dia. Slots têm duração fixa de 60 minutos."_

Este endpoint tem dois comportamentos — exibir as duas variações separadas com subtítulos.

----------

**Variação 1 — Verificar horário específico** _"Informe data + hora para verificar se um horário está disponível. Se estiver ocupado, recebe 3 sugestões de horários próximos."_

**Tabela de parâmetros:**

Campo

Onde

Obrigatório

Descrição

`agenda_id`

Query

SIM

ID da agenda — preenchido automaticamente

`data`

Query

SIM

Data no formato `YYYY-MM-DD`

`hora`

Query

SIM

Hora no formato `HH:MM`

**cURL (dinâmico):**

```bash
curl -X GET "{BASE_URL}/agendamentos/horarios?agenda_id={AGENDA_ID}&data=2025-03-15&hora=14:00" \
  -H "Authorization: Bearer {TOKEN}"

```

**Resposta — horário disponível (200):**

```json
{
  "sucesso": true,
  "situacao": "HORARIO_DISPONIVEL",
  "mensagem": "O horário solicitado está disponível.",
  "horario": "2025-03-15T14:00:00-03:00"
}

```

**Resposta — horário ocupado (200):**

```json
{
  "sucesso": false,
  "situacao": "HORARIO_OCUPADO",
  "mensagem": "O horário solicitado não está disponível. Aqui estão os próximos horários livres:",
  "sugestoes": [
    "2025-03-15T15:00:00-03:00",
    "2025-03-15T16:00:00-03:00",
    "2025-03-15T17:00:00-03:00"
  ]
}

```

----------

**Variação 2 — Listar todos os slots livres do dia** _"Informe apenas a data para receber todos os horários disponíveis do dia, respeitando o horário de funcionamento da agenda."_

**Tabela de parâmetros:**

Campo

Onde

Obrigatório

Descrição

`agenda_id`

Query

SIM

ID da agenda — preenchido automaticamente

`data`

Query

SIM

Data no formato `YYYY-MM-DD`

**cURL (dinâmico):**

```bash
curl -X GET "{BASE_URL}/agendamentos/horarios?agenda_id={AGENDA_ID}&data=2025-03-15" \
  -H "Authorization: Bearer {TOKEN}"

```

**Resposta de sucesso (200):**

```json
{
  "sucesso": true,
  "situacao": "HORARIOS_DISPONIVEIS",
  "mensagem": "Horários disponíveis para o dia 15/03/2025.",
  "data": "2025-03-15",
  "duracao_minutos": 60,
  "slots_disponiveis": ["08:00", "09:00", "10:00", "14:00", "15:00", "16:00"]
}

```

**Tabela de situações e erros (ambas as variações):**

HTTP

situacao

Motivo

`200`

`HORARIO_DISPONIVEL`

Horário específico está livre

`200`

`HORARIO_OCUPADO`

Horário ocupado — inclui 3 sugestões

`200`

`HORARIOS_DISPONIVEIS`

Lista de slots do dia retornada

`200`

`AGENDA_FECHADA`

Agenda fechada no dia solicitado

`200`

`DATA_PASSADA`

Data anterior a hoje

`401`

`TOKEN_INVALIDO`

Token ausente ou inválido

`401`

`TOKEN_DESABILITADO`

Token desabilitado permanentemente

`403`

`AGENDA_NAO_ENCONTRADA`

agenda_id inválido ou inativo

`422`

`CAMPO_OBRIGATORIO_AUSENTE`

agenda_id ou data ausentes

`422`

`FORMATO_INVALIDO`

Formato de data ou hora inválido

`500`

`ERRO_INTERNO`

Erro inesperado do servidor

----------

## COMPORTAMENTO DOS cURLs DINÂMICOS

Funcionalidade central da página — implementar com cuidado.

-   cURLs armazenados como templates com placeholders: `{TOKEN}`, `{AGENDA_ID}`, `{BASE_URL}`
-   Ao selecionar token → `{TOKEN}` substituído pelo valor mascarado em **todos** os cURLs simultaneamente
-   Ao selecionar agenda → `{AGENDA_ID}` substituído pelo UUID real em **todos** os cURLs simultaneamente
-   `{BASE_URL}` preenchido automaticamente ao carregar a partir de `VITE_SUPABASE_URL`
-   Substituição reativa — atualiza instantaneamente sem reload

**Placeholders que o usuário preenche manualmente:**

-   `UUID_DO_LEAD` — ID do lead
-   `UUID_DO_CLIENTE` — ID do cliente
-   `ID_DO_AGENDAMENTO` — ID do agendamento
-   `data` e `hora` — valores de exemplo

Esses placeholders ficam visualmente destacados nos blocos de código com cor diferente para indicar que devem ser substituídos.

----------

## ESTILO DOS BLOCOS DE CÓDIGO

-   Fundo escuro (`#1A1218` no light mode, `#0D0A0B` no dark mode) — independente do tema
-   Syntax highlight:
    -   Strings: tom rosado (`--primary` claro)
    -   Chaves/propriedades: branco
    -   Valores que precisam ser substituídos: amarelo âmbar com sublinhado pontilhado + tooltip "Substitua pelo valor real"
    -   Comentários: `--text-muted`
-   Fonte monospace: `'Fira Code', 'Cascadia Code', monospace`
-   Botão "Copiar" no canto superior direito — muda para "Copiado ✓" por 2 segundos
-   Scroll horizontal se o conteúdo for largo

----------

## REGRAS GERAIS OBRIGATÓRIAS

1.  **Design system:** usar sempre os tokens CSS e componentes da Fase 1
2.  **Reatividade dos cURLs:** substituição de `{TOKEN}` e `{AGENDA_ID}` instantânea em todos os endpoints
3.  **Token mascarado:** nunca exibir o token completo
4.  **Campo situacao:** todas as respostas de exemplo devem incluir o campo `situacao`
5.  **Smooth scroll:** navegação lateral com scroll suave até a seção
6.  **Item ativo na nav lateral:** usar `IntersectionObserver`
7.  **Responsividade:** em mobile a nav lateral some e os endpoints ficam empilhados
8.  **Empty states:** avisos claros se não houver tokens ou agendas ativos
9.  **Blocos de código:** sempre com botão copiar funcional
10.  **Placeholders destacados:** visual diferente para valores automáticos vs manuais
11.  **Sem procedimento_id:** a API não usa mais procedimento_id — remover qualquer referência