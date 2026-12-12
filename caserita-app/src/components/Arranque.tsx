import Logotipo from './Logotipo'

/** Lo que se ve el instante en que la app arranca o baja una pantalla pesada. Igual al de index.html. */
export default function Arranque() {
  return (
    <div className="grid min-h-dvh place-items-center bg-brand text-primary-foreground">
      <Logotipo conSimbolo className="text-4xl" />
    </div>
  )
}
