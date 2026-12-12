/** Centavos a bolivianos: 640 -> "6,40"; 600 -> "6". Sin signo: quién le debe a quién lo dice la frase. */
export function bs(centavos: number): string {
  const n = Math.abs(centavos) / 100
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')
}

export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
