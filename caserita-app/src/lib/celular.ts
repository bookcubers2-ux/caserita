/** Los 8 números de un celular boliviano, escrito con o sin +591 y con espacios o guiones. Null si no lo es. */
export function celularDe(texto: string): string | null {
  const numeros = texto.replace(/\D/g, '').replace(/^591(?=\d{8}$)/, '')
  return /^[67]\d{7}$/.test(numeros) ? numeros : null
}

/** Abre WhatsApp con el mensaje ya escrito. Sin celular, deja elegir el contacto. */
export const enlaceWhatsApp = (celular: string | null, mensaje: string) =>
  `https://wa.me/${celular ? `591${celular}` : ''}?text=${encodeURIComponent(mensaje)}`
