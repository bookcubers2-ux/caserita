/** Mientras se escribe solo con números, pone las barras: «05081998» → «05/08/1998». También acepta «1998-08-05». */
export function fechaEscrita(texto: string): string {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto)
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`
  // «5/8/1998», escrito con sus barras, es el día 05 del mes 08.
  const n = texto.replace(/(^|\D)(\d)(?=[/\-. ])/g, '$10$2').replace(/\D/g, '').slice(0, 8)
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/')
}

/** De «05/08/1998» a «1998-08-05». '' si está vacía; null si le falta algo o ese día no existe. */
export function fechaIso(texto: string): string | null {
  if (!texto.trim()) return ''
  const p = /^(\d{2})\/(\d{2})\/((?:19|20)\d{2})$/.exec(texto)
  if (!p) return null
  const iso = `${p[3]}-${p[2]}-${p[1]}`
  const dia = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 10) === iso && dia.getTime() <= Date.now() ? iso : null
}
