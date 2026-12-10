/**
 * Clasificación opcional de colaboradores (etiquetas de uso), según la respuesta del abogado a la
 * materia V (2026-12-08) y la decisión de Carlos (2026-12-09): se informa en el aviso integral de
 * CENT y en una tarjeta del hub, y la persona puede decir que no en cualquier momento.
 *
 * - Las etiquetas OPCIONALES (comportamiento) solo se calculan a quien ya vio el aviso que las
 *   describe (acuse de `aviso-cent` con versión `AVISO_CLASIFICACION_DESDE` o posterior) y no se
 *   opuso. Antes de eso, o con oposición, no se calculan y las que tuviera se retiran.
 * - Las de CONTACTO y de atención (baja de WhatsApp, preferencias, horario, solicitud abierta,
 *   teléfono) no dependen de esto: son instrucciones de la persona u obligaciones de atención, y
 *   oponerse a la clasificación NUNCA las borra (defecto que señaló el abogado).
 * Lo usan Vicenta (agente nocturno de etiquetas) y el portal (aviso, tarjeta y registro de clics).
 */

/** Versión del aviso integral de CENT que describe las reglas de la clasificación. */
export const AVISO_CLASIFICACION_DESDE = '2026-12-09.2'

/** Etiquetas de comportamiento: finalidad secundaria, con aviso y oposición. */
export const ETIQUETAS_OPCIONALES: ReadonlySet<string> = new Set(['usa_beneficios', 'sin_uso_90', 'explora_portal', 'no_contesta'])

/** Las versiones son `AAAA-MM-DD.n`; se comparan como texto con el número al final. */
export function versionAlMenos(version: string | null | undefined, minima: string): boolean {
  if (!version) return false
  const [fa, na = '0'] = version.split('.'), [fb, nb = '0'] = minima.split('.')
  return fa !== fb ? fa > fb : Number(na) >= Number(nb)
}

/** ¿Se le pueden calcular las etiquetas opcionales a esta persona? */
export function puedeClasificar(p: { versionAvisoVista: string | null | undefined; seOpuso: boolean }): boolean {
  return !p.seOpuso && versionAlMenos(p.versionAvisoVista, AVISO_CLASIFICACION_DESDE)
}

/** De las etiquetas calculadas, las que sí se le ponen. */
export function etiquetasPermitidas(calculadas: readonly string[], clasificable: boolean): string[] {
  return clasificable ? [...calculadas] : calculadas.filter(e => !ETIQUETAS_OPCIONALES.has(e))
}
