import type { ReservaConBolsa } from '../types'
import Hoja from './Hoja'
import PanelPagoQr from './PanelPagoQr'

/** El cobro de un pedido, en un panel que sube desde abajo. Se abre desde cualquier pedido por pagar. */
export default function ModalPagoQr({ reserva, onCerrar }: { reserva: ReservaConBolsa; onCerrar: () => void }) {
  return (
    <Hoja titulo={`Pagar Bs ${reserva.total} con QR`} onCerrar={onCerrar}>
      {(cerrar) => <PanelPagoQr reserva={reserva} onPagado={cerrar} onPagarAlRecoger={cerrar} />}
    </Hoja>
  )
}
