/** El sonido de "pedido nuevo" en el panel del negocio. Dos notas cortas, sin archivo que descargar. */
let audio: AudioContext | null = null

/** El navegador solo deja sonar después de que la persona tocó algo: esto se llama en ese toque. */
export function prepararSonido() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
  } catch {
    // Sin sonido: queda el aviso en pantalla y la vibración.
  }
}

export function sonar() {
  prepararSonido()
  if (!audio || audio.state !== 'running') return
  const inicio = audio.currentTime
  ;[880, 1175].forEach((hz, i) => {
    const nota = audio!.createOscillator()
    const volumen = audio!.createGain()
    const t = inicio + i * 0.18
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
