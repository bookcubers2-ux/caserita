/** El sonido de "pedido nuevo" en el panel del negocio: dos notas, tres veces, sin archivo que descargar. */
let audio: AudioContext | null = null

/** El navegador solo deja sonar después de que la persona tocó algo: esto se llama en ese toque. */
export function prepararSonido() {
  try {
    audio ??= new AudioContext()
    // El iPhone lo deja «interrupted» después de una llamada o de bloquear la pantalla.
    if (audio.state !== 'running') void audio.resume().catch(() => undefined)
  } catch {
    // Sin sonido: queda el aviso en pantalla y la vibración.
  }
}

export async function sonar() {
  prepararSonido()
  // Despertarlo toma un instante: si no se lo espera, el primer pedido no suena.
  if (audio && audio.state !== 'running') await Promise.race([audio.resume(), new Promise((r) => setTimeout(r, 1000))]).catch(() => undefined)
  if (!audio || audio.state !== 'running') return
  const inicio = audio.currentTime
  // Una sola vez duraba un instante y se perdía en una cocina con ruido.
  const notas = [0, 1, 2].flatMap((vez) => [880, 1175].map((hz, i) => ({ hz, t: inicio + vez * 0.6 + i * 0.18 })))
  notas.forEach(({ hz, t }) => {
    const nota = audio!.createOscillator()
    const volumen = audio!.createGain()
    nota.frequency.value = hz
    nota.connect(volumen)
    volumen.connect(audio!.destination)
    volumen.gain.setValueAtTime(0.0001, t)
    volumen.gain.exponentialRampToValueAtTime(0.3, t + 0.02)
    volumen.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
    nota.start(t)
    nota.stop(t + 0.17)
  })
}
