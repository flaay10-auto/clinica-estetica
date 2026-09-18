import { jsonResponse } from "./errors.ts";
import { authenticateRequest } from "./auth.ts";
import {
  calcularSlotsDisponiveis,
  formatToSaoPauloIso,
  isDatePast,
  isValidDateFormat,
  isValidTimeFormat,
  obterSugestoesProximas,
} from "./slots.ts";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WHATSAPP_REGEX = /^\d{10,13}$/;
const MAX_NOME_LEN = 150;
const MAX_TEXTO_LEN = 1000;

function validarCamposLivres(fields: {
  nome_lead?: string | null;
  procedimento_nome?: string | null;
  whatsapp_lead?: string | null;
  observacoes?: string | null;
}): string | null {
  if (fields.nome_lead && fields.nome_lead.length > MAX_NOME_LEN) return "nome_lead";
  if (fields.procedimento_nome && fields.procedimento_nome.length > MAX_NOME_LEN)
    return "procedimento_nome";
  if (fields.observacoes && fields.observacoes.length > MAX_TEXTO_LEN) return "observacoes";
  if (fields.whatsapp_lead && !WHATSAPP_REGEX.test(fields.whatsapp_lead)) return "whatsapp_lead";
  return null;
}

// ENDPOINT 1 — Marcar Agendamento (POST /agendamentos)
export async function handleCriarAgendamento(
  req: Request,
  bodyData?: Record<string, unknown>
): Promise<Response> {
  try {
    const body = bodyData ?? (await req.json().catch(() => ({})));

    const agenda_id = typeof body.agenda_id === "string" ? body.agenda_id : "";
    const lead_id = typeof body.lead_id === "string" ? body.lead_id : null;
    const cliente_id = typeof body.cliente_id === "string" ? body.cliente_id : null;
    const data = typeof body.data === "string" ? body.data : "";
    const hora = typeof body.hora === "string" ? body.hora : "";
    const procedimento_nome =
      typeof body.procedimento_nome === "string" ? body.procedimento_nome : null;
    const nome_lead = typeof body.nome_lead === "string" ? body.nome_lead : null;
    const whatsapp_lead =
      typeof body.whatsapp_lead === "string" ? body.whatsapp_lead : null;
    const observacoes = typeof body.observacoes === "string" ? body.observacoes : null;

    // 1. Validar autenticação
    const authResult = await authenticateRequest(req, agenda_id);
    if (!authResult.ok) {
      return authResult.response;
    }
    const { supabase } = authResult;

    // 2. Validar tamanho/formato dos campos livres
    const campoInvalido = validarCamposLivres({
      nome_lead,
      procedimento_nome,
      whatsapp_lead,
      observacoes,
    });
    if (campoInvalido) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "FORMATO_INVALIDO",
          mensagem: `Campo com formato ou tamanho inválido: ${campoInvalido}.`,
          campo: campoInvalido,
        },
        422
      );
    }

    // 2. Validar que lead_id OU cliente_id foi informado
    if (!lead_id && !cliente_id) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "CAMPO_OBRIGATORIO_AUSENTE",
          mensagem: "É necessário informar lead_id ou cliente_id.",
          campo: "lead_id ou cliente_id",
        },
        422
      );
    }

    // 3. Validar formato de data e hora
    if (!data || !hora) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "CAMPO_OBRIGATORIO_AUSENTE",
          mensagem: "Campos obrigatórios data e hora não informados.",
          campo: !data ? "data" : "hora",
        },
        422
      );
    }

    if (!isValidDateFormat(data) || !isValidTimeFormat(hora)) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "FORMATO_INVALIDO",
          mensagem: "Formato de data ou hora inválido.",
        },
        422
      );
    }

    // 4. Verificar se data é passada
    if (isDatePast(data)) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "DATA_PASSADA",
          mensagem: "Não é possível agendar para uma data que já passou.",
        },
        200
      );
    }

    // 5. Verificar se lead_id existe em leads_estetica
    if (lead_id) {
      if (!UUID_REGEX.test(lead_id)) {
        return jsonResponse(
          {
            sucesso: false,
            situacao: "LEAD_NAO_ENCONTRADO",
            mensagem: "lead_id não existe.",
          },
          404
        );
      }
      const { data: leadRecord, error: leadError } = await supabase
        .from("leads_estetica")
        .select("id")
        .eq("id", lead_id)
        .maybeSingle();

      if (leadError || !leadRecord) {
        return jsonResponse(
          {
            sucesso: false,
            situacao: "LEAD_NAO_ENCONTRADO",
            mensagem: "lead_id não existe.",
          },
          404
        );
      }
    }

    // 6. Verificar se cliente_id existe em clientes_estetica
    if (cliente_id) {
      if (!UUID_REGEX.test(cliente_id)) {
        return jsonResponse(
          {
            sucesso: false,
            situacao: "CLIENTE_NAO_ENCONTRADO",
            mensagem: "cliente_id não existe.",
          },
          404
        );
      }
      const { data: clienteRecord, error: clienteError } = await supabase
        .from("clientes_estetica")
        .select("id")
        .eq("id", cliente_id)
        .maybeSingle();

      if (clienteError || !clienteRecord) {
        return jsonResponse(
          {
            sucesso: false,
            situacao: "CLIENTE_NAO_ENCONTRADO",
            mensagem: "cliente_id não existe.",
          },
          404
        );
      }
    }

    // 7. Chamar calcularSlotsDisponiveis
    const slotsInfo = await calcularSlotsDisponiveis(supabase, agenda_id, data);

    // 8. Se agenda fechada → retornar 200 AGENDA_FECHADA
    if (!slotsInfo.agendaAberta) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDA_FECHADA",
          mensagem: "A agenda não tem atendimentos no dia solicitado.",
        },
        200
      );
    }

    // 9. Verificar se slot da hora está disponível → se não: 200 HORARIO_OCUPADO + 3 sugestões
    const slotDisponivel = slotsInfo.slotsDisponiveis.some((s) => s.hora === hora);
    if (!slotDisponivel) {
      const sugestoes = obterSugestoesProximas(slotsInfo.slotsDisponiveis, hora);
      return jsonResponse(
        {
          sucesso: false,
          situacao: "HORARIO_OCUPADO",
          mensagem:
            "O horário solicitado não está disponível. Aqui estão os próximos horários livres:",
          sugestoes,
        },
        200
      );
    }

    // 10. Inserir em agendamentos_estetica
    const dataHoraInicio = `${data}T${hora}:00-03:00`;
    const { data: novoAgendamento, error: insertError } = await supabase
      .from("agendamentos_estetica")
      .insert({
        agenda_id,
        lead_id: lead_id || null,
        cliente_id: cliente_id || null,
        procedimento_nome,
        nome_lead,
        whatsapp_lead,
        observacoes,
        data_hora_inicio: dataHoraInicio,
        status: "agendado",
      })
      .select(
        "id, agenda_id, lead_id, cliente_id, procedimento_nome, nome_lead, whatsapp_lead, data_hora_inicio, data_hora_fim, status"
      )
      .single();

    if (insertError || !novoAgendamento) {
      console.error("Erro ao criar agendamento:", insertError);
      return jsonResponse(
        {
          sucesso: false,
          situacao: "ERRO_INTERNO",
          mensagem: "Erro inesperado do servidor ao criar agendamento.",
        },
        500
      );
    }

    // 11. Retornar 201 AGENDAMENTO_CRIADO
    return jsonResponse(
      {
        sucesso: true,
        situacao: "AGENDAMENTO_CRIADO",
        mensagem: "Agendamento criado com sucesso.",
        agendamento: {
          id: novoAgendamento.id,
          agenda_id: novoAgendamento.agenda_id,
          lead_id: novoAgendamento.lead_id,
          cliente_id: novoAgendamento.cliente_id,
          procedimento_nome: novoAgendamento.procedimento_nome,
          nome_lead: novoAgendamento.nome_lead,
          whatsapp_lead: novoAgendamento.whatsapp_lead,
          data_hora_inicio: formatToSaoPauloIso(novoAgendamento.data_hora_inicio),
          data_hora_fim: formatToSaoPauloIso(novoAgendamento.data_hora_fim),
          status: novoAgendamento.status,
        },
      },
      201
    );
  } catch (error) {
    console.error("Erro inesperado no handler:", error);
    return jsonResponse(
      {
        sucesso: false,
        situacao: "ERRO_INTERNO",
        mensagem: "Erro inesperado do servidor.",
      },
      500
    );
  }
}

// ENDPOINT 2 — Reagendar Agendamento (PUT /agendamentos/:id)
export async function handleReagendarAgendamento(
  req: Request,
  id: string,
  bodyData?: Record<string, unknown>
): Promise<Response> {
  try {
    const body = bodyData ?? (await req.json().catch(() => ({})));
    const agenda_id = typeof body.agenda_id === "string" ? body.agenda_id : "";
    const data = typeof body.data === "string" ? body.data : "";
    const hora = typeof body.hora === "string" ? body.hora : "";

    // 1. Validar autenticação
    const authResult = await authenticateRequest(req, agenda_id);
    if (!authResult.ok) {
      return authResult.response;
    }
    const { supabase } = authResult;

    // 2. Buscar agendamento por :id → se não encontrar: 404 AGENDAMENTO_NAO_ENCONTRADO
    if (!id || !UUID_REGEX.test(id)) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDAMENTO_NAO_ENCONTRADO",
          mensagem: "ID do agendamento não existe.",
        },
        404
      );
    }

    const { data: agendamento, error: findError } = await supabase
      .from("agendamentos_estetica")
      .select(
        "id, agenda_id, lead_id, cliente_id, procedimento_nome, nome_lead, whatsapp_lead, data_hora_inicio, data_hora_fim, status"
      )
      .eq("id", id)
      .maybeSingle();

    if (findError || !agendamento) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDAMENTO_NAO_ENCONTRADO",
          mensagem: "ID do agendamento não existe.",
        },
        404
      );
    }

    // 3. Verificar se agendamento.agenda_id = agenda_id do body → se diferente: 403 ACESSO_NEGADO
    if (agendamento.agenda_id !== agenda_id) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "ACESSO_NEGADO",
          mensagem: "Agendamento não pertence à agenda.",
        },
        403
      );
    }

    // 4. Verificar se status = cancelado → se sim: 422 AGENDAMENTO_CANCELADO_NAO_REAGENDAVEL
    if (agendamento.status === "cancelado") {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDAMENTO_CANCELADO_NAO_REAGENDAVEL",
          mensagem: "Não é possível reagendar um agendamento que foi cancelado.",
        },
        422
      );
    }

    // 5. Validar formato de data e hora → se inválido: 422 FORMATO_INVALIDO
    if (!data || !hora) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "CAMPO_OBRIGATORIO_AUSENTE",
          mensagem: "Campos obrigatórios data e hora não informados.",
          campo: !data ? "data" : "hora",
        },
        422
      );
    }

    if (!isValidDateFormat(data) || !isValidTimeFormat(hora)) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "FORMATO_INVALIDO",
          mensagem: "Formato de data ou hora inválido.",
        },
        422
      );
    }

    // 6. Verificar se data é passada → se sim: 200 DATA_PASSADA
    if (isDatePast(data)) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "DATA_PASSADA",
          mensagem: "Não é possível agendar para uma data que já passou.",
        },
        200
      );
    }

    // 7. Chamar calcularSlotsDisponiveis com ignorar_agendamento_id = :id
    const slotsInfo = await calcularSlotsDisponiveis(supabase, agenda_id, data, id);

    // 8. Se agenda fechada → retornar 200 AGENDA_FECHADA
    if (!slotsInfo.agendaAberta) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDA_FECHADA",
          mensagem: "A agenda não tem atendimentos no dia solicitado.",
        },
        200
      );
    }

    // 9. Verificar disponibilidade do slot → se ocupado: 200 HORARIO_OCUPADO + 3 sugestões
    const slotDisponivel = slotsInfo.slotsDisponiveis.some((s) => s.hora === hora);
    if (!slotDisponivel) {
      const sugestoes = obterSugestoesProximas(slotsInfo.slotsDisponiveis, hora);
      return jsonResponse(
        {
          sucesso: false,
          situacao: "HORARIO_OCUPADO",
          mensagem:
            "O horário solicitado não está disponível. Aqui estão os próximos horários livres:",
          sugestoes,
        },
        200
      );
    }

    // 10. Atualizar data_hora_inicio e status = 'agendado'
    const novaDataHoraInicio = `${data}T${hora}:00-03:00`;
    const { data: agendamentoAtualizado, error: updateError } = await supabase
      .from("agendamentos_estetica")
      .update({
        data_hora_inicio: novaDataHoraInicio,
        status: "agendado",
      })
      .eq("id", id)
      .select(
        "id, agenda_id, lead_id, cliente_id, procedimento_nome, nome_lead, whatsapp_lead, data_hora_inicio, data_hora_fim, status"
      )
      .single();

    if (updateError || !agendamentoAtualizado) {
      console.error("Erro ao reagendar:", updateError);
      return jsonResponse(
        {
          sucesso: false,
          situacao: "ERRO_INTERNO",
          mensagem: "Erro inesperado do servidor ao reagendar.",
        },
        500
      );
    }

    // 11. Retornar 200 AGENDAMENTO_REAGENDADO
    return jsonResponse(
      {
        sucesso: true,
        situacao: "AGENDAMENTO_REAGENDADO",
        mensagem: "Agendamento reagendado com sucesso.",
        agendamento: {
          id: agendamentoAtualizado.id,
          agenda_id: agendamentoAtualizado.agenda_id,
          lead_id: agendamentoAtualizado.lead_id,
          cliente_id: agendamentoAtualizado.cliente_id,
          procedimento_nome: agendamentoAtualizado.procedimento_nome,
          nome_lead: agendamentoAtualizado.nome_lead,
          whatsapp_lead: agendamentoAtualizado.whatsapp_lead,
          data_hora_inicio: formatToSaoPauloIso(agendamentoAtualizado.data_hora_inicio),
          data_hora_fim: formatToSaoPauloIso(agendamentoAtualizado.data_hora_fim),
          status: agendamentoAtualizado.status,
        },
      },
      200
    );
  } catch (error) {
    console.error("Erro inesperado no handler:", error);
    return jsonResponse(
      {
        sucesso: false,
        situacao: "ERRO_INTERNO",
        mensagem: "Erro inesperado do servidor.",
      },
      500
    );
  }
}

// ENDPOINT 3 — Cancelar Agendamento (DELETE /agendamentos/:id)
export async function handleCancelarAgendamento(
  req: Request,
  id: string,
  bodyData?: Record<string, unknown>
): Promise<Response> {
  try {
    const body = bodyData ?? (await req.json().catch(() => ({})));
    const agenda_id = typeof body.agenda_id === "string" ? body.agenda_id : "";

    // 1. Validar autenticação
    const authResult = await authenticateRequest(req, agenda_id);
    if (!authResult.ok) {
      return authResult.response;
    }
    const { supabase } = authResult;

    // 2. Buscar agendamento por :id → se não encontrar: 404 AGENDAMENTO_NAO_ENCONTRADO
    if (!id || !UUID_REGEX.test(id)) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDAMENTO_NAO_ENCONTRADO",
          mensagem: "ID do agendamento não existe.",
        },
        404
      );
    }

    const { data: agendamento, error: findError } = await supabase
      .from("agendamentos_estetica")
      .select("id, agenda_id, status")
      .eq("id", id)
      .maybeSingle();

    if (findError || !agendamento) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDAMENTO_NAO_ENCONTRADO",
          mensagem: "ID do agendamento não existe.",
        },
        404
      );
    }

    // 3. Verificar se agendamento.agenda_id = agenda_id → se diferente: 403 ACESSO_NEGADO
    if (agendamento.agenda_id !== agenda_id) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "ACESSO_NEGADO",
          mensagem: "Agendamento não pertence à agenda.",
        },
        403
      );
    }

    // 4. Verificar se já cancelado → se sim: 422 AGENDAMENTO_JA_CANCELADO
    if (agendamento.status === "cancelado") {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDAMENTO_JA_CANCELADO",
          mensagem: "Este agendamento já foi cancelado anteriormente.",
        },
        422
      );
    }

    // 5. Atualizar status = 'cancelado' (Soft delete)
    const { error: updateError } = await supabase
      .from("agendamentos_estetica")
      .update({ status: "cancelado" })
      .eq("id", id);

    if (updateError) {
      console.error("Erro ao cancelar:", updateError);
      return jsonResponse(
        {
          sucesso: false,
          situacao: "ERRO_INTERNO",
          mensagem: "Erro inesperado do servidor ao cancelar.",
        },
        500
      );
    }

    // 6. Retornar 200 AGENDAMENTO_CANCELADO
    return jsonResponse(
      {
        sucesso: true,
        situacao: "AGENDAMENTO_CANCELADO",
        mensagem: "Agendamento cancelado com sucesso.",
        agendamento: {
          id,
          status: "cancelado",
        },
      },
      200
    );
  } catch (error) {
    console.error("Erro inesperado no handler:", error);
    return jsonResponse(
      {
        sucesso: false,
        situacao: "ERRO_INTERNO",
        mensagem: "Erro inesperado do servidor.",
      },
      500
    );
  }
}

// ENDPOINT 4 — Consultar Horários Disponíveis (GET /agendamentos/horarios)
export async function handleConsultarHorarios(
  req: Request,
  urlParams?: URLSearchParams
): Promise<Response> {
  try {
    const url = new URL(req.url);
    const params = urlParams ?? url.searchParams;

    const agenda_id = params.get("agenda_id") ?? "";
    const data = params.get("data") ?? "";
    const hora = params.get("hora"); // Opcional

    // 1. Validar autenticação
    const authResult = await authenticateRequest(req, agenda_id);
    if (!authResult.ok) {
      return authResult.response;
    }
    const { supabase } = authResult;

    // 2. Validar data obrigatória
    if (!data) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "CAMPO_OBRIGATORIO_AUSENTE",
          mensagem: "Campo obrigatório não informado: data.",
          campo: "data",
        },
        422
      );
    }

    // 3. Validar formato de data
    if (!isValidDateFormat(data)) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "FORMATO_INVALIDO",
          mensagem: "Formato de data ou hora inválido.",
        },
        422
      );
    }

    // Validar hora se informada
    if (hora !== null && hora !== undefined && hora !== "") {
      if (!isValidTimeFormat(hora)) {
        return jsonResponse(
          {
            sucesso: false,
            situacao: "FORMATO_INVALIDO",
            mensagem: "Formato de data ou hora inválido.",
          },
          422
        );
      }
    }

    // 4. Verificar se data é passada → 200 DATA_PASSADA
    if (isDatePast(data)) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "DATA_PASSADA",
          mensagem: "Não é possível agendar para uma data que já passou.",
        },
        200
      );
    }

    // 5. Chamar calcularSlotsDisponiveis
    const slotsInfo = await calcularSlotsDisponiveis(supabase, agenda_id, data);

    // 6. Se agenda fechada → 200 AGENDA_FECHADA
    if (!slotsInfo.agendaAberta) {
      return jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDA_FECHADA",
          mensagem: "A agenda não tem atendimentos no dia solicitado.",
        },
        200
      );
    }

    // Comportamento 1 — Com data + hora:
    if (hora !== null && hora !== undefined && hora !== "") {
      const slotDisponivel = slotsInfo.slotsDisponiveis.some((s) => s.hora === hora);

      if (slotDisponivel) {
        return jsonResponse(
          {
            sucesso: true,
            situacao: "HORARIO_DISPONIVEL",
            mensagem: "O horário solicitado está disponível.",
            horario: `${data}T${hora}:00-03:00`,
          },
          200
        );
      } else {
        const sugestoes = obterSugestoesProximas(slotsInfo.slotsDisponiveis, hora);
        return jsonResponse(
          {
            sucesso: false,
            situacao: "HORARIO_OCUPADO",
            mensagem:
              "O horário solicitado não está disponível. Aqui estão os próximos horários livres:",
            sugestoes,
          },
          200
        );
      }
    }

    // Comportamento 2 — Só com data:
    const [ano, mes, dia] = data.split("-");
    const dataFormatada = `${dia}/${mes}/${ano}`;

    if (slotsInfo.slotsDisponiveis.length === 0) {
      return jsonResponse(
        {
          sucesso: true,
          situacao: "HORARIOS_DISPONIVEIS",
          mensagem: "Não há horários disponíveis para o dia solicitado.",
          data,
          slots_disponiveis: [],
        },
        200
      );
    }

    return jsonResponse(
      {
        sucesso: true,
        situacao: "HORARIOS_DISPONIVEIS",
        mensagem: `Horários disponíveis para o dia ${dataFormatada}.`,
        data,
        duracao_minutos: 60,
        slots_disponiveis: slotsInfo.slotsDisponiveis.map((s) => s.hora),
      },
      200
    );
  } catch (error) {
    console.error("Erro inesperado no handler:", error);
    return jsonResponse(
      {
        sucesso: false,
        situacao: "ERRO_INTERNO",
        mensagem: "Erro inesperado do servidor.",
      },
      500
    );
  }
}
