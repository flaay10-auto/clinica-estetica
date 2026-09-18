import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { handleCors, jsonResponse } from "./_shared/errors.ts";
import { handleConsultarHorarios } from "./_shared/handlers.ts";

Deno.serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method === "GET") {
    return await handleConsultarHorarios(req);
  }

  return jsonResponse(
    {
      sucesso: false,
      situacao: "FORMATO_INVALIDO",
      mensagem: `Método não suportado: ${req.method}`,
    },
    405
  );
});
