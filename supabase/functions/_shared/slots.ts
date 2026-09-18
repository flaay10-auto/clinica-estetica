import { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export interface SlotInfo {
  hora: string; // "14:00"
  isoInicio: string; // "2026-09-15T14:00:00-03:00"
  isoFim: string; // "2026-09-15T15:00:00-03:00"
}

export interface SlotsResult {
  agendaAberta: boolean;
  slotsDisponiveis: SlotInfo[];
  todosSlotsDia: string[];
}

const WEEKDAY_MAP: Record<string, string> = {
  Sun: "domingo",
  Mon: "segunda",
  Tue: "terca",
  Wed: "quarta",
  Thu: "quinta",
  Fri: "sexta",
  Sat: "sabado",
};

export function getDiaSemanaSaoPaulo(dateStr: string): string {
  const dt = new Date(`${dateStr}T12:00:00-03:00`);
  const weekdayShort = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
  }).format(dt);
  return WEEKDAY_MAP[weekdayShort] || "domingo";
}

export function getNowSaoPaulo(): {
  dateStr: string;
  timeStr: string;
  nowMs: number;
} {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  const dateStr = `${get("year")}-${get("month")}-${get("day")}`;
  const timeStr = `${get("hour")}:${get("minute")}`;
  return { dateStr, timeStr, nowMs: now.getTime() };
}

export function isValidDateFormat(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const [y, m, d] = data.split("-").map(Number);
  const dt = new Date(`${data}T12:00:00-03:00`);
  return dt.getFullYear() === y && dt.getMonth() + 1 === m && dt.getDate() === d;
}

export function isValidTimeFormat(hora: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);
}

export function isDatePast(data: string): boolean {
  const { dateStr } = getNowSaoPaulo();
  return data < dateStr;
}

export function formatToSaoPauloIso(dateInput: string | Date): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}-03:00`;
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(m: number): string {
  const hours = Math.floor(m / 60)
    .toString()
    .padStart(2, "0");
  const mins = (m % 60).toString().padStart(2, "0");
  return `${hours}:${mins}`;
}

export async function calcularSlotsDisponiveis(
  supabase: SupabaseClient,
  agenda_id: string,
  data: string,
  ignorar_agendamento_id?: string | null
): Promise<SlotsResult> {
  // 1. Buscar dia da semana da data (timezone São Paulo)
  const diaSemana = getDiaSemanaSaoPaulo(data);

  // 2. Buscar agenda_hours onde agenda_id e dia correspondem
  const { data: agendaHour, error: hourError } = await supabase
    .from("agenda_hours")
    .select("aberto, hora_inicio, hora_fim")
    .eq("agenda_id", agenda_id)
    .eq("dia", diaSemana)
    .maybeSingle();

  // 3. Se aberto = false → retornar situação AGENDA_FECHADA
  if (
    hourError ||
    !agendaHour ||
    !agendaHour.aberto ||
    !agendaHour.hora_inicio ||
    !agendaHour.hora_fim
  ) {
    return {
      agendaAberta: false,
      slotsDisponiveis: [],
      todosSlotsDia: [],
    };
  }

  // 4. Gerar slots de hora_inicio até hora_fim com intervalo de 60 minutos
  const inicioMin = timeToMinutes(agendaHour.hora_inicio);
  const fimMin = timeToMinutes(agendaHour.hora_fim);

  const todosSlots: string[] = [];
  for (let m = inicioMin; m + 60 <= fimMin; m += 60) {
    todosSlots.push(minutesToTime(m));
  }

  // 5. Buscar agendamentos do dia onde status NOT IN ('cancelado') e agenda_id corresponde
  // Cobrindo todo o período do dia em São Paulo
  const inicioDiaIso = `${data}T00:00:00-03:00`;
  const fimDiaIso = `${data}T23:59:59-03:00`;

  let query = supabase
    .from("agendamentos_estetica")
    .select("id, data_hora_inicio, data_hora_fim, status")
    .eq("agenda_id", agenda_id)
    .neq("status", "cancelado")
    .gte("data_hora_fim", inicioDiaIso)
    .lte("data_hora_inicio", fimDiaIso);

  if (ignorar_agendamento_id) {
    query = query.neq("id", ignorar_agendamento_id);
  }

  const { data: agendamentos, error: agendamentosError } = await query;
  if (agendamentosError) {
    throw new Error(`Erro ao buscar agendamentos: ${agendamentosError.message}`);
  }

  const activeAppointments = (agendamentos || []).map((a) => ({
    start: new Date(a.data_hora_inicio).getTime(),
    end: new Date(a.data_hora_fim).getTime(),
  }));

  const { dateStr: todayStr, nowMs } = getNowSaoPaulo();
  const isToday = data === todayStr;

  const slotsDisponiveis: SlotInfo[] = [];

  for (const horaSlot of todosSlots) {
    const isoInicio = `${data}T${horaSlot}:00-03:00`;
    const slotInicioMs = new Date(isoInicio).getTime();
    const slotFimMs = slotInicioMs + 60 * 60 * 1000;
    const isoFim = formatToSaoPauloIso(new Date(slotFimMs));

    // 7. Se data = hoje → remover slots com horário passado
    if (isToday && slotInicioMs <= nowMs) {
      continue;
    }

    // 6. Para cada slot verificar conflito: slot_inicio < agendamento_fim AND slot_fim > agendamento_inicio
    const conflito = activeAppointments.some(
      (app) => slotInicioMs < app.end && slotFimMs > app.start
    );

    if (!conflito) {
      slotsDisponiveis.push({
        hora: horaSlot,
        isoInicio,
        isoFim,
      });
    }
  }

  return {
    agendaAberta: true,
    slotsDisponiveis,
    todosSlotsDia: todosSlots,
  };
}

export function obterSugestoesProximas(
  slotsDisponiveis: SlotInfo[],
  horaSolicitada: string,
  limite = 3
): string[] {
  // Próximos horários livres após a hora solicitada
  const posteriores = slotsDisponiveis
    .filter((s) => s.hora > horaSolicitada)
    .map((s) => s.isoInicio);

  if (posteriores.length >= limite) {
    return posteriores.slice(0, limite);
  }

  // Se houver menos que o limite após o horário, complementa com outros horários livres do dia
  const restantes = slotsDisponiveis
    .map((s) => s.isoInicio)
    .filter((iso) => !posteriores.includes(iso));

  return [...posteriores, ...restantes].slice(0, limite);
}
