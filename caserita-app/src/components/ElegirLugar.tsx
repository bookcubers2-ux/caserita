import { useState } from 'react'
import { LocateFixed, MapPin, Search } from 'lucide-react'
import { ZONAS } from '../data/zonas'
import { contiene } from '../lib/buscar'
import { useLugar } from '../lugar'
import Hoja from './Hoja'
import { Button } from './ui'

function Selector({ cerrar }: { cerrar: () => void }) {
  const { lugar, usarGps, elegirZona, buscando, error } = useLugar()
  const [texto, setTexto] = useState('')
  const zonas = ZONAS.filter((z) => contiene(z.nombre, texto))

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Te mostramos primero lo que tienes cerca. Tu ubicación se queda en tu celular: no la guardamos nosotros.
      </p>
      <Button full disabled={buscando} onClick={async () => (await usarGps()) && cerrar()}>
        <LocateFixed className={`size-5 ${buscando ? 'animate-spin' : ''}`} aria-hidden />
        {buscando ? 'Buscándote…' : 'Usar mi ubicación'}
      </Button>
      {error && (
        <p role="alert" className="rounded-2xl bg-ambar-soft p-3 text-sm font-semibold text-ambar-ink">
          {error}
        </p>
      )}

      <div>
        <p className="mb-2 text-sm font-bold text-ink">O elige una zona</p>
        <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-border bg-card px-4 focus-within:border-brand">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Equipetrol, Plan 3000, la U…"
            aria-label="Buscar una zona"
            className="min-h-11 w-full bg-transparent text-base text-ink placeholder:text-muted-foreground focus:outline-none"
          />
        </label>
      </div>

      <ul className="-mx-2">
        {zonas.map((z) => {
          const actual = lugar && !lugar.exacto && lugar.nombre === z.nombre
          return (
            <li key={z.nombre}>
              <button
                type="button"
                onClick={() => {
                  elegirZona(z)
                  cerrar()
                }}
                className={`tap flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left text-base ${
                  actual ? 'bg-brand-soft font-bold text-brand-dark' : 'font-semibold text-ink hover:bg-surface'
                }`}
              >
                <MapPin className="size-5 shrink-0 text-ubicacion" aria-hidden />
                {z.nombre}
              </button>
            </li>
          )
        })}
        {zonas.length === 0 && (
          <li className="px-2 py-4 text-sm text-muted-foreground">No tenemos esa zona en la lista. Elige la que te quede más cerca.</li>
        )}
      </ul>
    </div>
  )
}

/** Panel para decir dónde está uno: con el GPS del celular o eligiendo una zona conocida. */
export default function ElegirLugar() {
  const { eligiendo, cerrarSelector } = useLugar()
  if (!eligiendo) return null
  return (
    <Hoja titulo="¿Dónde quieres recoger?" onCerrar={cerrarSelector}>
      {(cerrar) => <Selector cerrar={cerrar} />}
    </Hoja>
  )
}
