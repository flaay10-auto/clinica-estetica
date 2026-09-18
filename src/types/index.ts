// ─── Enums ────────────────────────────────────────────────────────────────────

export type UserRole = 'admin' | 'user'

export type LeadStatus =
  | 'iniciou_atendimento'
  | 'conversando'
  | 'agendado'
  | 'compareceu'
  | 'cancelou_agendamento'
  | 'follow_up'
  | 'abandonou_conversa'

export type AgendamentoStatus =
  | 'agendado'
  | 'confirmado'
  | 'compareceu'
  | 'faltou'
  | 'cancelado'

export type DiaSemana =
  | 'domingo'
  | 'segunda'
  | 'terca'
  | 'quarta'
  | 'quinta'
  | 'sexta'
  | 'sabado'

export type Genero = 'feminino' | 'masculino' | 'outro' | null

// ─── Auth / Usuário ───────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  role: UserRole
  created_at: string
}

// ─── Clínica ──────────────────────────────────────────────────────────────────

export interface ClinicConfig {
  id: number
  nome: string
  logo_url: string | null
  updated_at: string
}

export interface ClinicHours {
  id: string
  dia: DiaSemana
  aberto: boolean
  hora_inicio: string | null
  hora_fim: string | null
}

// ─── Agenda ───────────────────────────────────────────────────────────────────

export interface Agenda {
  id: string
  nome: string
  cor: string
  ativo: boolean
  created_at: string
}

export interface AgendaHours {
  id: string
  agenda_id: string
  dia: DiaSemana
  aberto: boolean
  hora_inicio: string | null
  hora_fim: string | null
}

// ─── Tokens de API ───────────────────────────────────────────────────────────

export interface ApiToken {
  id: string
  label: string
  token_hash: string
  ativo: boolean
  created_by: string | null
  created_at: string
}

// ─── CRM / Leads ─────────────────────────────────────────────────────────────
// Tabela: leads_estetica
// Campos chatwoot (id_conta_chatwoot, id_conversa_chatwoot, id_lead_chatwoot,
// inbox_id_chatwoot) existem na tabela mas NUNCA devem ser exibidos na UI.

export interface Lead {
  id: string
  nome_lead: string | null
  whatsapp_lead: string
  status: LeadStatus
  procedimento_interesse: string | null
  motivo_contato: string | null
  resumo_conversa: string | null
  inicio_atendimento: string
  ultima_mensagem: string | null
  minutos_ultima_mensagem: number | null
  follow_up_1: string | null
  follow_up_2: string | null
  follow_up_3: string | null
  data_agendamento: string | null
  id_agendamento: string | null
  valor_pago: number | null
  data_nascimento: string | null
  genero: Genero
  observacoes: string | null
}

// ─── Clientes ────────────────────────────────────────────────────────────────
// Tabela: clientes_estetica (registro mínimo — os demais dados do cliente
// vivem em leads_estetica, acessível via join em `lead_id`)

export interface Cliente {
  id: string
  lead_id: string
  data_primeira_visita: string
  created_at: string
}

export interface ClienteComLead extends Cliente {
  lead: Lead
}

// ─── Agendamentos ────────────────────────────────────────────────────────────
// Tabela: agendamentos_estetica

export interface Agendamento {
  id: string
  agenda_id: string
  lead_id: string | null
  cliente_id: string | null
  procedimento_nome: string | null
  nome_lead: string | null
  whatsapp_lead: string | null
  data_hora_inicio: string
  data_hora_fim: string
  status: AgendamentoStatus
  observacoes: string | null
  created_at: string
}
