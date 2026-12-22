import { afterEach, expect, it, vi } from 'vitest'
import { cargarConceptosTarjeta } from './pagosApi'

afterEach(() => { vi.unstubAllGlobals() })

it('ofrece todos los cursos sin matrícula aparte e indica si la matrícula es automática', async () => {
  const programa = (id: string, tipo = 'curso') => ({ id, slug: id, nombre: id, tipo })
  const concepto = (programa_id: string, extra = {}) => ({
    id: `c-${programa_id}`, programa_id, tipo: 'curso', monto: '150.00', monto_final: '120.00', descripcion: null, matricula_automatica: true, ...extra,
  })
  const datos: Record<string, unknown> = {
    '/api/v1/programas/publicos': [programa('listo'), programa('sin-chamilo'), programa('backend-antiguo'), programa('con-matricula'), programa('carrera', 'carrera')],
    '/api/v1/conceptos-cobro/publicos': [
      concepto('listo'), concepto('sin-chamilo', { matricula_automatica: false }), concepto('backend-antiguo', { matricula_automatica: undefined }),
      concepto('con-matricula'), concepto('con-matricula', { id: 'm', tipo: 'matricula' }), concepto('carrera'),
    ],
  }
  vi.stubGlobal('fetch', vi.fn(async (path: string) => new Response(JSON.stringify(datos[path]), { headers: { 'content-type': 'application/json' } })))
  expect(await cargarConceptosTarjeta()).toEqual({
    listo: { id: 'c-listo', monto: 120, descripcion: 'listo', matriculaAutomatica: true },
    'sin-chamilo': { id: 'c-sin-chamilo', monto: 120, descripcion: 'sin-chamilo', matriculaAutomatica: false },
    'backend-antiguo': { id: 'c-backend-antiguo', monto: 120, descripcion: 'backend-antiguo', matriculaAutomatica: false },
  })
})
