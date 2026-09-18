import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { handleCors, jsonResponse } from "./_shared/errors.ts";
import {
  handleReagendarAgendamento,
  handleCancelarAgendamento,
} from "./_shared/handlers.ts";

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  const url = new URL(req.url);

  // Normaliza o caminho extraindo o ID
  // Ex: /functions/v1/agendamentos-id/f47ac10b... -> id = "f47ac10b..."
  const pathClean = url.pathname
    .replace(/^\/?(functions\/v1\/)?/, "")
    .replace(/^agendamentos-id\/?/, "")
    .replace(/\/+$/, "");

  const segments = pathClean.split("/").filter(Boolean);
  const id = segments[0] || "";

  if (!id) {
    return jsonResponse(
      {
        sucesso: false,
        situacao: "CAMPO_OBRIGATORIO_AUSENTE",
        mensagem: "ID do agendamento não informado na URL.",
        campo: "id",
      },
      422
    );
  }

  // PUT /agendamentos-id/:id -> Reagendar
  if (req.method === "PUT") {
    return await handleReagendarAgendamento(req, id);
  }

  // DELETE /agendamentos-id/:id -> Cancelar
  if (req.method === "DELETE") {
    return await handleCancelarAgendamento(req, id);
  }

  return jsonResponse(
    {
      sucesso: false,
      situacao: "FORMATO_INVALIDO",
      mensagem: `Método não suportado: ${req.method} ${url.pathname}`,
    },
    405
  );
});
