import { useState } from 'react'
import { Bell, BellOff, BellRing, Check, Loader } from 'lucide-react'
import { useAvisos, type EstadoAvisos, type Para } from '../lib/avisos'
import { useStore } from '../store'
import Hoja from './Hoja'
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
      else if (e === 'bloqueados') mostrarToast('Los bloqueaste: actívalos en los ajustes del navegador')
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
              {bloqueados ? 'Actívalos en los ajustes del navegador.' : estado === 'instalar' ? 'En iPhone, primero instala la app.' : texto}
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

/** La fila de Perfil: muestra cómo están y los prende o apaga con un toque. */
export function FilaAvisos({ className }: { className: string }) {
  const { estado, ocupado, tocar, apagar, mostrarToast } = useActivar('pedidos')
  const [instalando, setInstalando] = useState(false)
  if (estado === 'no' || estado === 'cargando') return null

  const etiqueta = { activos: 'Activados', apagados: 'Activar', bloqueados: 'Bloqueados', instalar: 'Instala la app' }[estado]
  const alTocar = async () => {
    if (estado === 'instalar') return setInstalando(true)
    if (estado === 'bloqueados') return mostrarToast('Actívalos en los ajustes del navegador')
    if (estado === 'activos') {
      await apagar()
      return mostrarToast('Avisos apagados')
    }
    await tocar()
  }

  return (
    <>
      <button type="button" disabled={ocupado} onClick={() => void alTocar()} className={className}>
        <span className="shrink-0 text-brand-dark">
          <Bell className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">Avisos</span>
        {ocupado ? (
          <Loader className="size-4 shrink-0 animate-spin text-muted-foreground" aria-label="Activando" />
        ) : (
          <span className={`shrink-0 text-sm font-semibold ${estado === 'activos' ? 'text-brand-dark' : 'text-muted-foreground'}`}>{etiqueta}</span>
        )}
      </button>
      {instalando && <ComoInstalar despues="Ábrela desde tu pantalla de inicio y activa los avisos en Perfil." onCerrar={() => setInstalando(false)} />}
    </>
  )
}
