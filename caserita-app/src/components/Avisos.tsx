import { useState } from 'react'
import { Bell, BellOff, BellRing, Check, Loader } from 'lucide-react'
import { DONDE_ACTIVARLOS, useAvisos, type EstadoAvisos, type Para } from '../lib/avisos'
import { useStore } from '../store'
import Hoja from './Hoja'
import { DISCRETO } from './estilos'
import { Button } from './ui'

/** Cómo se instala en iPhone: ahí, sin instalar, no hay avisos. */
export function ComoInstalar({ onCerrar, despues }: { onCerrar: () => void; despues?: string }) {
  return (
    <Hoja titulo="Caserita en tu iPhone" onCerrar={onCerrar}>
      <ol className="list-decimal space-y-3 pl-5 text-base text-ink">
        <li>Abre esta página en Safari.</li>
        <li>Toca el botón Compartir, el cuadrado con una flecha hacia arriba.</li>
        <li>Elige «Agregar a inicio».</li>
        {despues && <li>{despues}</li>}
      </ol>
    </Hoja>
  )
}

const PILDORA = 'tap inline-flex h-10 shrink-0 items-center rounded-full px-4 text-sm font-bold disabled:opacity-60'

/** Activa y avisa cómo salió. Sin permiso o sin señal, lo dice corto. */
function useActivar(para: Para) {
  const { estado, activar, apagar } = useAvisos(para)
  const { mostrarToast } = useStore()
  const [ocupado, setOcupado] = useState(false)
  const tocar = async (exito = 'Avisos activados') => {
    setOcupado(true)
    try {
      const e = await activar()
      if (e === 'activos') mostrarToast(exito)
      else if (e === 'bloqueados') mostrarToast(DONDE_ACTIVARLOS)
    } catch {
      mostrarToast('No se pudieron activar. Intenta de nuevo')
    } finally {
      setOcupado(false)
    }
  }
  return { estado, ocupado, tocar, apagar, mostrarToast }
}

/**
 * Tarjeta para activar los avisos. Solo se ve mientras falten: activados, o en un navegador que
 * no puede, no ocupa lugar. Con `conInstalar` también explica el iPhone y el permiso negado.
 */
export function ActivarAvisos({
  para,
  titulo,
  texto,
  conInstalar = false,
  despuesDeInstalar,
  className = '',
}: {
  para: Para
  titulo: string
  texto?: string
  conInstalar?: boolean
  despuesDeInstalar?: string
  className?: string
}) {
  const { estado, ocupado, tocar } = useActivar(para)
  const [instalando, setInstalando] = useState(false)
  const visible: EstadoAvisos[] = conInstalar ? ['apagados', 'instalar', 'bloqueados'] : ['apagados']
  if (!visible.includes(estado)) return null

  const bloqueados = estado === 'bloqueados'
  return (
    <div className={className}>
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-suave">
        <span className={`grid size-10 shrink-0 place-items-center rounded-full ${bloqueados ? 'bg-surface text-muted-foreground' : 'bg-brand-soft text-brand-dark'}`}>
          {bloqueados ? <BellOff className="size-5" aria-hidden /> : <BellRing className="size-5" aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-sm text-ink">{bloqueados ? 'Avisos bloqueados' : titulo}</b>
          {(bloqueados || estado === 'instalar' || texto) && (
            <span className="block text-sm text-muted-foreground">
              {bloqueados ? DONDE_ACTIVARLOS : estado === 'instalar' ? 'En iPhone, primero instala la app.' : texto}
            </span>
          )}
        </span>
        {estado === 'apagados' && (
          <button type="button" disabled={ocupado} onClick={() => void tocar()} className={`${PILDORA} bg-brand text-primary-foreground hover:bg-brand-dark`}>
            {ocupado && <Loader className="-ml-1 mr-1.5 size-4 animate-spin" aria-hidden />}
            Activar
          </button>
        )}
        {estado === 'instalar' && (
          <button type="button" onClick={() => setInstalando(true)} className={`${PILDORA} border border-border bg-card text-ink hover:bg-brand-soft`}>
            Cómo
          </button>
        )}
      </div>
      {instalando && <ComoInstalar despues={despuesDeInstalar} onCerrar={() => setInstalando(false)} />}
    </div>
  )
}

/** Apenas un negocio entra con su código: un solo botón para que le suenen los pedidos. Si ya los tiene, no sale. */
export function PrimerosAvisos({ onCerrar }: { onCerrar: () => void }) {
  const { estado, ocupado, tocar } = useActivar('negocio')
  if (estado !== 'apagados' && !ocupado) return null
  return (
    <Hoja titulo="Que te suene cada pedido" onCerrar={onCerrar}>
      {(cerrar) => (
        <div className="space-y-5 text-center">
          <span className="mx-auto grid size-24 place-items-center rounded-full bg-brand-soft text-brand-dark">
            <BellRing className="size-11" strokeWidth={1.75} aria-hidden />
          </span>
          <p className="text-base text-muted-foreground">Te avisamos aunque tengas la app cerrada.</p>
          <div className="space-y-2">
            <Button full disabled={ocupado} onClick={() => void tocar('Listo: te va a sonar cada pedido').then(cerrar)}>
              {ocupado && <Loader className="size-5 animate-spin" aria-hidden />} Activar avisos
            </Button>
            <button type="button" onClick={cerrar} className={DISCRETO}>
              Ahora no
            </button>
          </div>
        </div>
      )}
    </Hoja>
  )
}

/** «Avísame cuando haya comida», para cuando la tienda está vacía. Si no se puede, no se muestra. */
export function AvisameCuandoHaya() {
  const { estado, ocupado, tocar } = useActivar('novedades')
  if (estado === 'activos') {
    return (
      <p className="flex min-h-12 items-center justify-center gap-2 text-base font-bold text-brand-dark">
        <Check className="size-5" strokeWidth={3} aria-hidden /> Te avisamos cuando haya
      </p>
    )
  }
  if (estado !== 'apagados') return null
  return (
    <Button full disabled={ocupado} onClick={() => void tocar('Listo: te avisamos cuando haya')}>
      {ocupado ? <Loader className="size-5 animate-spin" aria-hidden /> : <BellRing className="size-5" aria-hidden />} Avísame cuando haya comida
    </Button>
  )
}

/** La fila de Perfil: un interruptor. En un iPhone sin instalar no sale: ahí Perfil ya invita a instalar. */
export function FilaAvisos({ className }: { className: string }) {
  const { estado, ocupado, tocar, apagar, mostrarToast } = useActivar('pedidos')
  if (estado === 'no' || estado === 'cargando' || estado === 'instalar') return null

  const activos = estado === 'activos'
  const alTocar = async () => {
    if (estado === 'bloqueados') return mostrarToast(DONDE_ACTIVARLOS)
    if (activos) {
      await apagar()
      return mostrarToast('Avisos apagados')
    }
    await tocar()
  }

  return (
    <button type="button" role="switch" aria-checked={activos} disabled={ocupado} onClick={() => void alTocar()} className={className}>
      <Bell className="size-[1.375rem] shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="flex min-h-14 min-w-0 flex-1 items-center gap-2 pr-4">
        <span className="min-w-0 flex-1">Avisos</span>
        {ocupado ? (
          <Loader className="size-5 shrink-0 animate-spin text-muted-foreground" aria-label="Un momento" />
        ) : (
          <span aria-hidden className={`flex h-[1.875rem] w-[3.125rem] shrink-0 items-center rounded-full p-0.5 transition-colors ${activos ? 'bg-brand' : 'bg-ink/25'}`}>
            <span className={`size-[1.625rem] rounded-full bg-card shadow-suave transition-transform ${activos ? 'translate-x-5' : ''}`} />
          </span>
        )}
      </span>
    </button>
  )
}
