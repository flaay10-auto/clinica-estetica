export type HttpMethod = 'POST' | 'PUT' | 'DELETE' | 'GET'

export interface ParamRow {
  campo: string
  coluna2: string // "Tipo" ou "Onde", dependendo do endpoint
  obrigatorio: string
  descricao: string
}

export interface ErrorRow {
  http: string
  situacao: string
  motivo: string
}

export interface EndpointVariant {
  titulo: string
  descricao: string
  paramsLabel: string
  params: ParamRow[]
  curl: string
  respostaLabel: string
  resposta: string
}

export interface EndpointSection {
  id: string
  method: HttpMethod
  titulo: string
  descricao: string
  paramsLabel?: string
  params?: ParamRow[]
  curl?: string
  respostaLabel?: string
  resposta?: string
  variants?: EndpointVariant[]
  errors: ErrorRow[]
}

export const ENDPOINTS: EndpointSection[] = [
  {
    id: 'marcar',
    method: 'POST',
    titulo: 'Marcar Agendamento',
    descricao:
      'Cria um novo agendamento na agenda informada para um lead ou cliente existente no sistema. Duração fixa de 60 minutos.',
    paramsLabel: 'Campo | Tipo | Obrigatório | Descrição',
    params: [
      { campo: 'agenda_id', coluna2: 'UUID', obrigatorio: 'SIM', descricao: 'ID da agenda — preenchido automaticamente acima' },
      { campo: 'lead_id', coluna2: 'UUID', obrigatorio: 'CONDICIONAL', descricao: 'Obrigatório se não informar cliente_id' },
      { campo: 'cliente_id', coluna2: 'UUID', obrigatorio: 'CONDICIONAL', descricao: 'Obrigatório se não informar lead_id' },
      { campo: 'data', coluna2: 'String', obrigatorio: 'SIM', descricao: 'Formato YYYY-MM-DD' },
      { campo: 'hora', coluna2: 'String', obrigatorio: 'SIM', descricao: 'Formato HH:MM' },
      { campo: 'procedimento_nome', coluna2: 'String', obrigatorio: 'NÃO', descricao: 'Nome do procedimento (texto livre)' },
      { campo: 'nome_lead', coluna2: 'String', obrigatorio: 'NÃO', descricao: 'Nome do lead' },
      { campo: 'whatsapp_lead', coluna2: 'String', obrigatorio: 'NÃO', descricao: 'WhatsApp do lead' },
      { campo: 'observacoes', coluna2: 'String', obrigatorio: 'NÃO', descricao: 'Observações livres' },
    ],
    curl: `curl -X POST {BASE_URL}/agendamentos \\
  -H "Authorization: Bearer {TOKEN}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agenda_id": "{AGENDA_ID}",
    "lead_id": "[[UUID_DO_LEAD]]",
    "procedimento_nome": "Limpeza de Pele",
    "nome_lead": "Maria Silva",
    "whatsapp_lead": "5548999999999",
    "data": "[[2025-03-15]]",
    "hora": "[[14:00]]"
  }'`,
    respostaLabel: 'Resposta de sucesso (201)',
    resposta: `{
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
}`,
    errors: [
      { http: '201', situacao: 'AGENDAMENTO_CRIADO', motivo: 'Agendamento criado com sucesso' },
      { http: '200', situacao: 'HORARIO_OCUPADO', motivo: 'Slot indisponível — resposta inclui 3 sugestões' },
      { http: '200', situacao: 'AGENDA_FECHADA', motivo: 'Agenda fechada no dia solicitado' },
      { http: '200', situacao: 'DATA_PASSADA', motivo: 'Data anterior a hoje' },
      { http: '401', situacao: 'TOKEN_INVALIDO', motivo: 'Token ausente ou inválido' },
      { http: '401', situacao: 'TOKEN_DESABILITADO', motivo: 'Token desabilitado permanentemente' },
      { http: '403', situacao: 'AGENDA_NAO_ENCONTRADA', motivo: 'agenda_id inválido ou inativo' },
      { http: '404', situacao: 'LEAD_NAO_ENCONTRADO', motivo: 'lead_id não existe' },
      { http: '404', situacao: 'CLIENTE_NAO_ENCONTRADO', motivo: 'cliente_id não existe' },
      { http: '422', situacao: 'CAMPO_OBRIGATORIO_AUSENTE', motivo: 'lead_id e cliente_id ausentes' },
      { http: '422', situacao: 'FORMATO_INVALIDO', motivo: 'Formato de data ou hora inválido' },
      { http: '500', situacao: 'ERRO_INTERNO', motivo: 'Erro inesperado do servidor' },
    ],
  },
  {
    id: 'reagendar',
    method: 'PUT',
    titulo: 'Reagendar Agendamento',
    descricao: 'Altera a data e/ou hora de um agendamento existente. O ID do agendamento é retornado no momento da criação.',
    paramsLabel: 'Campo | Onde | Obrigatório | Descrição',
    params: [
      { campo: ':id', coluna2: 'URL', obrigatorio: 'SIM', descricao: 'ID do agendamento a reagendar' },
      { campo: 'agenda_id', coluna2: 'Body', obrigatorio: 'SIM', descricao: 'ID da agenda — preenchido automaticamente' },
      { campo: 'data', coluna2: 'Body', obrigatorio: 'SIM', descricao: 'Nova data no formato YYYY-MM-DD' },
      { campo: 'hora', coluna2: 'Body', obrigatorio: 'SIM', descricao: 'Novo horário no formato HH:MM' },
    ],
    curl: `curl -X PUT {BASE_URL}/agendamentos/[[ID_DO_AGENDAMENTO]] \\
  -H "Authorization: Bearer {TOKEN}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agenda_id": "{AGENDA_ID}",
    "data": "[[2025-03-20]]",
    "hora": "[[10:00]]"
  }'`,
    respostaLabel: 'Resposta de sucesso (200)',
    resposta: `{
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
}`,
    errors: [
      { http: '200', situacao: 'AGENDAMENTO_REAGENDADO', motivo: 'Reagendado com sucesso' },
      { http: '200', situacao: 'HORARIO_OCUPADO', motivo: 'Novo slot indisponível — inclui 3 sugestões' },
      { http: '200', situacao: 'AGENDA_FECHADA', motivo: 'Agenda fechada no novo dia solicitado' },
      { http: '200', situacao: 'DATA_PASSADA', motivo: 'Nova data anterior a hoje' },
      { http: '401', situacao: 'TOKEN_INVALIDO', motivo: 'Token ausente ou inválido' },
      { http: '401', situacao: 'TOKEN_DESABILITADO', motivo: 'Token desabilitado permanentemente' },
      { http: '403', situacao: 'AGENDA_NAO_ENCONTRADA', motivo: 'agenda_id inválido ou inativo' },
      { http: '403', situacao: 'ACESSO_NEGADO', motivo: 'Agendamento não pertence à agenda informada' },
      { http: '404', situacao: 'AGENDAMENTO_NAO_ENCONTRADO', motivo: 'ID do agendamento não existe' },
      { http: '422', situacao: 'CAMPO_OBRIGATORIO_AUSENTE', motivo: 'Campo obrigatório não informado' },
      { http: '422', situacao: 'FORMATO_INVALIDO', motivo: 'Formato de data ou hora inválido' },
      { http: '422', situacao: 'AGENDAMENTO_CANCELADO_NAO_REAGENDAVEL', motivo: 'Não é possível reagendar um cancelado' },
      { http: '500', situacao: 'ERRO_INTERNO', motivo: 'Erro inesperado do servidor' },
    ],
  },
  {
    id: 'cancelar',
    method: 'DELETE',
    titulo: 'Cancelar Agendamento',
    descricao: 'Cancela um agendamento existente. O registro não é deletado — o status é alterado para cancelado.',
    paramsLabel: 'Campo | Onde | Obrigatório | Descrição',
    params: [
      { campo: ':id', coluna2: 'URL', obrigatorio: 'SIM', descricao: 'ID do agendamento a cancelar' },
      { campo: 'agenda_id', coluna2: 'Body', obrigatorio: 'SIM', descricao: 'ID da agenda — preenchido automaticamente' },
    ],
    curl: `curl -X DELETE {BASE_URL}/agendamentos/[[ID_DO_AGENDAMENTO]] \\
  -H "Authorization: Bearer {TOKEN}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agenda_id": "{AGENDA_ID}"
  }'`,
    respostaLabel: 'Resposta de sucesso (200)',
    resposta: `{
  "sucesso": true,
  "situacao": "AGENDAMENTO_CANCELADO",
  "mensagem": "Agendamento cancelado com sucesso.",
  "agendamento": {
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "status": "cancelado"
  }
}`,
    errors: [
      { http: '200', situacao: 'AGENDAMENTO_CANCELADO', motivo: 'Cancelado com sucesso' },
      { http: '401', situacao: 'TOKEN_INVALIDO', motivo: 'Token ausente ou inválido' },
      { http: '401', situacao: 'TOKEN_DESABILITADO', motivo: 'Token desabilitado permanentemente' },
      { http: '403', situacao: 'AGENDA_NAO_ENCONTRADA', motivo: 'agenda_id inválido ou inativo' },
      { http: '403', situacao: 'ACESSO_NEGADO', motivo: 'Agendamento não pertence à agenda informada' },
      { http: '404', situacao: 'AGENDAMENTO_NAO_ENCONTRADO', motivo: 'ID do agendamento não existe' },
      { http: '422', situacao: 'CAMPO_OBRIGATORIO_AUSENTE', motivo: 'agenda_id ausente no body' },
      { http: '422', situacao: 'AGENDAMENTO_JA_CANCELADO', motivo: 'Agendamento já está cancelado' },
      { http: '500', situacao: 'ERRO_INTERNO', motivo: 'Erro inesperado do servidor' },
    ],
  },
  {
    id: 'horarios',
    method: 'GET',
    titulo: 'Consultar Horários Disponíveis',
    descricao:
      'Consulta a disponibilidade de horários em uma agenda. Informe data + hora para verificar um horário específico, ou apenas data para listar todos os slots livres do dia. Slots têm duração fixa de 60 minutos.',
    variants: [
      {
        titulo: 'Variação 1 — Verificar horário específico',
        descricao:
          'Informe data + hora para verificar se um horário está disponível. Se estiver ocupado, recebe 3 sugestões de horários próximos.',
        paramsLabel: 'Campo | Onde | Obrigatório | Descrição',
        params: [
          { campo: 'agenda_id', coluna2: 'Query', obrigatorio: 'SIM', descricao: 'ID da agenda — preenchido automaticamente' },
          { campo: 'data', coluna2: 'Query', obrigatorio: 'SIM', descricao: 'Data no formato YYYY-MM-DD' },
          { campo: 'hora', coluna2: 'Query', obrigatorio: 'SIM', descricao: 'Hora no formato HH:MM' },
        ],
        curl: `curl -X GET "{BASE_URL}/agendamentos/horarios?agenda_id={AGENDA_ID}&data=[[2025-03-15]]&hora=[[14:00]]" \\
  -H "Authorization: Bearer {TOKEN}"`,
        respostaLabel: 'Resposta — horário disponível (200)',
        resposta: `{
  "sucesso": true,
  "situacao": "HORARIO_DISPONIVEL",
  "mensagem": "O horário solicitado está disponível.",
  "horario": "2025-03-15T14:00:00-03:00"
}

// Se ocupado (200):
{
  "sucesso": false,
  "situacao": "HORARIO_OCUPADO",
  "mensagem": "O horário solicitado não está disponível. Aqui estão os próximos horários livres:",
  "sugestoes": [
    "2025-03-15T15:00:00-03:00",
    "2025-03-15T16:00:00-03:00",
    "2025-03-15T17:00:00-03:00"
  ]
}`,
      },
      {
        titulo: 'Variação 2 — Listar todos os slots livres do dia',
        descricao: 'Informe apenas a data para receber todos os horários disponíveis do dia, respeitando o horário de funcionamento da agenda.',
        paramsLabel: 'Campo | Onde | Obrigatório | Descrição',
        params: [
          { campo: 'agenda_id', coluna2: 'Query', obrigatorio: 'SIM', descricao: 'ID da agenda — preenchido automaticamente' },
          { campo: 'data', coluna2: 'Query', obrigatorio: 'SIM', descricao: 'Data no formato YYYY-MM-DD' },
        ],
        curl: `curl -X GET "{BASE_URL}/agendamentos/horarios?agenda_id={AGENDA_ID}&data=[[2025-03-15]]" \\
  -H "Authorization: Bearer {TOKEN}"`,
        respostaLabel: 'Resposta de sucesso (200)',
        resposta: `{
  "sucesso": true,
  "situacao": "HORARIOS_DISPONIVEIS",
  "mensagem": "Horários disponíveis para o dia 15/03/2025.",
  "data": "2025-03-15",
  "duracao_minutos": 60,
  "slots_disponiveis": ["08:00", "09:00", "10:00", "14:00", "15:00", "16:00"]
}`,
      },
    ],
    errors: [
      { http: '200', situacao: 'HORARIO_DISPONIVEL', motivo: 'Horário específico está livre' },
      { http: '200', situacao: 'HORARIO_OCUPADO', motivo: 'Horário ocupado — inclui 3 sugestões' },
      { http: '200', situacao: 'HORARIOS_DISPONIVEIS', motivo: 'Lista de slots do dia retornada' },
      { http: '200', situacao: 'AGENDA_FECHADA', motivo: 'Agenda fechada no dia solicitado' },
      { http: '200', situacao: 'DATA_PASSADA', motivo: 'Data anterior a hoje' },
      { http: '401', situacao: 'TOKEN_INVALIDO', motivo: 'Token ausente ou inválido' },
      { http: '401', situacao: 'TOKEN_DESABILITADO', motivo: 'Token desabilitado permanentemente' },
      { http: '403', situacao: 'AGENDA_NAO_ENCONTRADA', motivo: 'agenda_id inválido ou inativo' },
      { http: '422', situacao: 'CAMPO_OBRIGATORIO_AUSENTE', motivo: 'agenda_id ou data ausentes' },
      { http: '422', situacao: 'FORMATO_INVALIDO', motivo: 'Formato de data ou hora inválido' },
      { http: '500', situacao: 'ERRO_INTERNO', motivo: 'Erro inesperado do servidor' },
    ],
  },
]

export const METHOD_BADGE: Record<HttpMethod, 'success' | 'info' | 'error' | 'neutral'> = {
  POST: 'success',
  PUT: 'info',
  DELETE: 'error',
  GET: 'neutral',
}
