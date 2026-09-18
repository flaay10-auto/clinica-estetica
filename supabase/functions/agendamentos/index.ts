import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { handleCors, jsonResponse } from "./_shared/errors.ts";
import {
  handleCriarAgendamento,
  handleReagendarAgendamento,
  handleCancelarAgendamento,
  handleConsultarHorarios,
} from "./_shared/handlers.ts";

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  const url = new URL(req.url);

  // Normaliza o caminho removendo prefixos de roteamento do Supabase
  // Ex: /functions/v1/agendamentos/horarios -> subPath = "horarios"
  // Ex: /functions/v1/agendamentos/f47ac10b... -> subPath = "f47ac10b..."
  // Ex: /functions/v1/agendamentos -> subPath = ""
  const pathClean = url.pathname
    .replace(/^\/?(functions\/v1\/)?/, "")
    .replace(/^agendamentos\/?/, "")
    .replace(/\/+$/, "");

  const segments = pathClean.split("/").filter(Boolean);
  const subPath = segments[0] || "";

  // 1. POST /agendamentos -> Marcar Agendamento
  if (req.method === "POST" && subPath === "") {
    return await handleCriarAgendamento(req);
  }

  // 2. GET /agendamentos/horarios -> Consultar Horários
  if (req.method === "GET" && (subPath === "horarios" || subPath === "")) {
    return await handleConsultarHorarios(req);
  }

  // 3. PUT /agendamentos/:id -> Reagendar Agendamento
  if (req.method === "PUT" && subPath) {
    return await handleReagendarAgendamento(req, subPath);
  }

  // 4. DELETE /agendamentos/:id -> Cancelar Agendamento
  if (req.method === "DELETE" && subPath) {
    return await handleCancelarAgendamento(req, subPath);
  }

  return jsonResponse(
    {
      sucesso: false,
      situacao: "FORMATO_INVALIDO",
      mensagem: `Rota não encontrada: ${req.method} ${url.pathname}`,
    },
    404
  );
});
