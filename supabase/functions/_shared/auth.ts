import { createClient, SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { jsonResponse } from "./errors.ts";

export interface Agenda {
  id: string;
  nome: string;
  cor: string;
  ativo: boolean;
}

export interface ApiTokenRecord {
  id: string;
  label: string;
  ativo: boolean;
}

export interface AuthSuccess {
  ok: true;
  supabase: SupabaseClient;
  agenda: Agenda;
  tokenRecord: ApiTokenRecord;
}

export interface AuthFailure {
  ok: false;
  response: Response;
}

export type AuthResult = AuthSuccess | AuthFailure;

export async function hashToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token.trim());
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function getSupabaseAdmin(): SupabaseClient {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function authenticateRequest(
  req: Request,
  agenda_id?: string | null
): Promise<AuthResult> {
  // 1. Extrair token do header Authorization: Bearer <token>
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      response: jsonResponse(
        {
          sucesso: false,
          situacao: "TOKEN_INVALIDO",
          mensagem: "Token ausente ou inválido.",
        },
        401
      ),
    };
  }

  const rawToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!rawToken) {
    return {
      ok: false,
      response: jsonResponse(
        {
          sucesso: false,
          situacao: "TOKEN_INVALIDO",
          mensagem: "Token ausente ou inválido.",
        },
        401
      ),
    };
  }

  // 2. Gerar hash SHA-256 do token
  const tokenHash = await hashToken(rawToken);

  const supabase = getSupabaseAdmin();

  // 3. Buscar em api_tokens onde token_hash = hash
  const { data: tokenRecord, error: tokenError } = await supabase
    .from("api_tokens")
    .select("id, label, ativo")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  // 4. Se não encontrar → retornar 401 TOKEN_INVALIDO
  if (tokenError || !tokenRecord) {
    return {
      ok: false,
      response: jsonResponse(
        {
          sucesso: false,
          situacao: "TOKEN_INVALIDO",
          mensagem: "Token ausente ou inválido.",
        },
        401
      ),
    };
  }

  // 5. Se ativo = false → retornar 401 TOKEN_DESABILITADO
  if (!tokenRecord.ativo) {
    return {
      ok: false,
      response: jsonResponse(
        {
          sucesso: false,
          situacao: "TOKEN_DESABILITADO",
          mensagem: "Token desabilitado permanentemente.",
        },
        401
      ),
    };
  }

  // 6. Verificar agenda_id na requisição
  if (!agenda_id) {
    return {
      ok: false,
      response: jsonResponse(
        {
          sucesso: false,
          situacao: "CAMPO_OBRIGATORIO_AUSENTE",
          mensagem: "Campo obrigatório não informado: agenda_id.",
          campo: "agenda_id",
        },
        422
      ),
    };
  }

  if (!UUID_REGEX.test(agenda_id)) {
    return {
      ok: false,
      response: jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDA_NAO_ENCONTRADA",
          mensagem: "agenda_id inválido ou inativo.",
        },
        403
      ),
    };
  }

  // 7. Buscar em agendas onde id = agenda_id e ativo = true
  const { data: agenda, error: agendaError } = await supabase
    .from("agendas")
    .select("id, nome, cor, ativo")
    .eq("id", agenda_id)
    .eq("ativo", true)
    .maybeSingle();

  // 8. Se não encontrar → retornar 403 AGENDA_NAO_ENCONTRADA
  if (agendaError || !agenda) {
    return {
      ok: false,
      response: jsonResponse(
        {
          sucesso: false,
          situacao: "AGENDA_NAO_ENCONTRADA",
          mensagem: "agenda_id inválido ou inativo.",
        },
        403
      ),
    };
  }

  // 9. Retornar dados da agenda
  return {
    ok: true,
    supabase,
    agenda,
    tokenRecord,
  };
}
