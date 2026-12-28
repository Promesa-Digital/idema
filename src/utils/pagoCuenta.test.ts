import { describe, expect, it } from 'vitest'
import { agruparEstadoPagoPorCuenta, estadoPagoCuenta } from './pagoCuenta'
import type { OrdenPagoEstado } from '@/types/backend'

const orden = (alumno_id: string, estado: OrdenPagoEstado) => ({ alumno_id, estado })

describe('estadoPagoCuenta', () => {
  it('sin órdenes: creó la cuenta y no pagó', () => {
    expect(estadoPagoCuenta([])).toBe('sin_pago')
  })

  it('una orden pagada o conciliada cuenta como pagó, aunque haya intentos fallidos', () => {
    expect(estadoPagoCuenta([orden('a', 'fallida'), orden('a', 'pagada')])).toBe('pagado')
    expect(estadoPagoCuenta([orden('a', 'conciliada')])).toBe('pagado')
  })

  it('un Yape o transferencia sin confirmar queda por confirmar', () => {
    expect(estadoPagoCuenta([orden('a', 'pendiente_confirmacion')])).toBe('por_confirmar')
    expect(estadoPagoCuenta([orden('a', 'pendiente')])).toBe('por_confirmar')
  })

  it('solo intentos fallidos o anulados: intentó pagar y no pudo', () => {
    expect(estadoPagoCuenta([orden('a', 'fallida'), orden('a', 'anulada')])).toBe('fallido')
  })
})

describe('agruparEstadoPagoPorCuenta', () => {
  it('calcula el estado de cada cuenta con sus propias órdenes', () => {
    const estados = agruparEstadoPagoPorCuenta([orden('a', 'pagada'), orden('b', 'fallida')])
    expect(estados.get('a')).toBe('pagado')
    expect(estados.get('b')).toBe('fallido')
    expect(estados.get('c')).toBeUndefined()
  })
})
