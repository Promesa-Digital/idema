import type { OrdenPagoBackend, OrdenPagoEstado } from '@/types/backend'

/** Payment status of a student account, derived from its payment orders. */
export type EstadoPagoCuenta = 'pagado' | 'por_confirmar' | 'fallido' | 'sin_pago'

type OrdenResumen = Pick<OrdenPagoBackend, 'alumno_id' | 'estado'>

const PAGADAS: OrdenPagoEstado[] = ['pagada', 'conciliada']
const POR_CONFIRMAR: OrdenPagoEstado[] = ['pendiente', 'pendiente_confirmacion']

export const ESTADO_PAGO_LABELS: Record<EstadoPagoCuenta, string> = {
  pagado: 'Pagó',
  por_confirmar: 'Por confirmar',
  fallido: 'Intento fallido',
  sin_pago: 'Sin pago',
}

// The checkout creates the account before opening Culqi and the order only after
// Culqi returns a token, so an account without orders is a student who stopped
// before paying.
export function estadoPagoCuenta(ordenes: OrdenResumen[]): EstadoPagoCuenta {
  if (ordenes.some((orden) => PAGADAS.includes(orden.estado))) return 'pagado'
  if (ordenes.some((orden) => POR_CONFIRMAR.includes(orden.estado))) return 'por_confirmar'
  if (ordenes.length > 0) return 'fallido'
  return 'sin_pago'
}

export function agruparEstadoPagoPorCuenta(ordenes: OrdenResumen[]): Map<string, EstadoPagoCuenta> {
  const porCuenta = new Map<string, OrdenResumen[]>()
  for (const orden of ordenes) {
    porCuenta.set(orden.alumno_id, [...(porCuenta.get(orden.alumno_id) ?? []), orden])
  }
  return new Map([...porCuenta].map(([cuentaId, propias]) => [cuentaId, estadoPagoCuenta(propias)]))
}
