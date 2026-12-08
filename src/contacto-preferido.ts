/**
 * Cómo y cuándo contactar a una persona por WhatsApp según las etiquetas que puso el equipo
 * (Bot 360, fase B1, Carlos 2026-12-08). Lo usan Vicenta, que guarda la franja al poner la
 * etiqueta, y el portal, el único emisor de WhatsApp, que la respeta al mandar.
 *
 * - «Prefiere llamada»: solo salen por WhatsApp la cita y su recordatorio (datos que necesita).
 *   El seguimiento no sale: el equipo le llama. Si además tiene «Prefiere WhatsApp», gana WhatsApp.
 * - «Contactar en su horario»: días (L–V o todos) y franja (mañana 9–13 o tarde 13–18, hora de
 *   CDMX). Fuera de la franja no sale: el que manda lo intenta en su siguiente corrida o reprograma.
 *   Las franjas caben en el horario en que CENT manda WhatsApp (8 a 18 h).
 * - Un horario que no se puede leer (texto libre de antes) no frena nada: mejor salir que perderse.
 */

export const FRANJAS = {
  manana: { etiqueta: 'Mañana (9 a 13 h)', desde: 9, hasta: 13 },
  tarde: { etiqueta: 'Tarde (13 a 18 h)', desde: 13, hasta: 18 },
} as const
export type Franja = keyof typeof FRANJAS

export const DIAS = {
  lv: { etiqueta: 'Lunes a viernes' },
  todos: { etiqueta: 'Todos los días' },
} as const
export type Dias = keyof typeof DIAS

/** Tipos que salen aunque prefiera llamada: la cita y su recordatorio. */
export const TIPOS_SIEMPRE_WHATSAPP: ReadonlySet<string> = new Set(['beneficio_cita', 'beneficio_recordatorio_cita'])

/** El texto que se guarda en `persona_etiquetas.detalle` (máx. 80). Se lee con `leerHorario`. */
export function detalleHorario(dias: Dias, franja: Franja): string {
  return `${DIAS[dias].etiqueta} · ${FRANJAS[franja].etiqueta}`
}

export function leerHorario(detalle: string | null | undefined): { dias: Dias; franja: Franja } | null {
  for (const d of Object.keys(DIAS) as Dias[]) for (const f of Object.keys(FRANJAS) as Franja[]) {
    if (detalle === detalleHorario(d, f)) return { dias: d, franja: f }
  }
  return null
}

/** Hora y día de la semana en CDMX (UTC−6 todo el año desde 2022). */
function enCdmx(ahora: Date): { hora: number; diaSemana: number } {
  const t = new Date(ahora.getTime() - 6 * 3_600_000)
  return { hora: t.getUTCHours() + t.getUTCMinutes() / 60, diaSemana: t.getUTCDay() }
}

export function enSuHorario(detalle: string | null | undefined, ahora: Date): boolean {
  const h = leerHorario(detalle)
  if (!h) return true
  const { hora, diaSemana } = enCdmx(ahora)
  if (h.dias === 'lv' && (diaSemana === 0 || diaSemana === 6)) return false
  return hora >= FRANJAS[h.franja].desde && hora < FRANJAS[h.franja].hasta
}

export interface EtiquetaContacto { etiqueta: string; detalle: string | null }

export type DecisionWhatsApp =
  | { sale: true }
  | { sale: false; motivo: 'prefiere_llamada' | 'fuera_de_su_horario'; aviso: string }

/** ¿Sale este WhatsApp a esta persona ahora? Pura. */
export function decidirWhatsApp(etiquetas: readonly EtiquetaContacto[], tipo: string, ahora: Date): DecisionWhatsApp {
  const tiene = (k: string) => etiquetas.find(e => e.etiqueta === k)
  if (tiene('prefiere_llamada') && !tiene('prefiere_whatsapp') && !TIPOS_SIEMPRE_WHATSAPP.has(tipo)) {
    return { sale: false, motivo: 'prefiere_llamada', aviso: 'Prefiere llamada: este mensaje no salió por WhatsApp. Quien lleva el caso le llama.' }
  }
  const horario = tiene('contactar_en_horario')
  if (horario && !enSuHorario(horario.detalle, ahora)) {
    return { sale: false, motivo: 'fuera_de_su_horario', aviso: `Fuera de su horario (${horario.detalle}): sale en la siguiente corrida dentro de su franja.` }
  }
  return { sale: true }
}
