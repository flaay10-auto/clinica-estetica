# Sistema de Gestão — Clínica de Estética
## API de Agendamento (Supabase Edge Functions)

Este repositório contém a API de Agendamento construída em **TypeScript/Deno** para o **Supabase Edge Functions**, permitindo a integração de sistemas externos (N8N, WhatsApp IA, Chatwoot, etc.) com o sistema da clínica de estética.

---

### 🌐 Endpoints em Produção

- **Base URL:** `${VITE_SUPABASE_URL}/functions/v1/agendamentos` (ver `.env`, nunca commitado)
- **Autenticação:** `Authorization: Bearer <TOKEN_DE_API>` — gere o token em **Configurações → Token de API** no painel; nunca cole o valor real neste arquivo ou em qualquer outro versionado no git.
- **Agenda Principal (ID):** consulte em **Configurações → Agendas** no painel (não versionar IDs reais de produção aqui).

> ⚠️ Este arquivo é público/versionado. Nenhum segredo (token, URL de produção, IDs reais) deve ser colado aqui — use variáveis de ambiente.

| Método | Endpoint | Descrição |
| :---: | :--- | :--- |
| `POST` | `/agendamentos` | Cria um agendamento para lead ou cliente |
| `PUT` | `/agendamentos/:id` | Reagenda horário de compromisso existente |
| `DELETE` | `/agendamentos/:id` | Soft delete (`status = 'cancelado'`) |
| `GET` | `/agendamentos/horarios` | Consulta slots livres do dia ou valida horário específico |

---

### 📁 Estrutura de Arquivos

```text
Projeto Aula Clinica/
├── supabase/
│   └── functions/
│       ├── deno.json
│       ├── _shared/
│       │   ├── auth.ts      # Validação do Bearer Token (SHA-256) e status da agenda
│       │   ├── errors.ts    # Respostas padronizadas, tipos e cabeçalhos CORS
│       │   ├── handlers.ts  # Controladores e regras de negócio de cada endpoint
│       │   └── slots.ts     # Cálculo de slots em America/Sao_Paulo e conflitos
│       ├── agendamentos/
│       │   └── index.ts     # Router principal
│       ├── agendamentos-id/
│       │   └── index.ts     # Endpoint dedicado para operações com ID (:id)
│       └── agendamentos-horarios/
│           └── index.ts     # Endpoint dedicado para consulta de horários
├── test_api.ps1             # Script de teste dos 4 endpoints
└── README.md
```

---

### 🧪 Executar Testes Locais

Para executar os testes com chamadas HTTP reais na API implantada:

```powershell
powershell -ExecutionPolicy Bypass -File .\test_api.ps1
```
