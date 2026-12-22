import { apiRequest } from '@/services/apiClient'
import type { ConceptoPagoTarjeta } from '@/types'

export interface OrdenPago {
  id: string
  concepto_id: string
  estado: 'pendiente' | 'pagada' | 'fallida' | 'anulada' | 'conciliada' | 'pendiente_confirmacion'
  motivo_anulacion: string | null
}

export interface AlumnoRegistro {
  nombres: string
  apellido_paterno: string
  dni: string
  correo: string
  telefono: string
  password: string
  consentimiento: boolean
}

interface ProgramaPublico {
  id: string
  slug: string
  nombre: string
  tipo: string
}

interface ConceptoPublico {
  id: string
  programa_id: string | null
  tipo: string
  monto: string
  monto_final?: string | null
  descripcion: string | null
  matricula_automatica?: boolean | null
}

export function loginAlumno(correo: string, password: string): Promise<{ access_token: string }> {
  return apiRequest('/api/v1/auth/login/alumno', { method: 'POST', body: { correo, password } })
}

export function registrarAlumno(data: AlumnoRegistro): Promise<unknown> {
  return apiRequest('/api/v1/auth/registro/alumno', { method: 'POST', body: data })
}

export function solicitarRecuperacion(correo: string): Promise<{ mensaje: string }> {
  return apiRequest('/api/v1/auth/password/solicitar', { method: 'POST', body: { correo } })
}

export function restablecerPassword(token: string, passwordNueva: string): Promise<{ mensaje: string }> {
  return apiRequest('/api/v1/auth/password/restablecer', { method: 'POST', body: { token, password_nueva: passwordNueva } })
}

export function verificarCorreo(token: string): Promise<{ mensaje: string }> {
  return apiRequest('/api/v1/auth/correo/verificar', { method: 'POST', body: { token } })
}

export function obtenerOrden(id: string, token: string): Promise<OrdenPago> {
  return apiRequest(`/api/v1/ordenes/${encodeURIComponent(id)}`, { token })
}

/** Pago de este concepto que quedó sin resolver, aunque se haya hecho en otra ventana o equipo. */
export async function buscarOrdenSinResolver(conceptoId: string, token: string): Promise<OrdenPago | undefined> {
  const ordenes = await apiRequest<OrdenPago[]>('/api/v1/ordenes/', { token })
  return ordenes.find((orden) => orden.concepto_id === conceptoId
    && (orden.estado === 'pendiente' || orden.estado === 'pendiente_confirmacion'))
}

export type MedioCulqi = 'tarjeta' | 'yape'

export function crearOrdenTarjeta(concepto: ConceptoPagoTarjeta, tokenCulqi: string, token: string, medioPago: MedioCulqi = 'tarjeta'): Promise<OrdenPago> {
  return apiRequest('/api/v1/ordenes/', {
    method: 'POST',
    body: { concepto_id: concepto.id, medio_pago: medioPago, token_culqi: tokenCulqi, monto_esperado: concepto.monto },
    token,
  })
}

/** Cursos que se pueden pagar con tarjeta, por slug. */
export async function cargarConceptosTarjeta(): Promise<Record<string, ConceptoPagoTarjeta>> {
  const [programas, conceptos] = await Promise.all([
    apiRequest<ProgramaPublico[]>('/api/v1/programas/publicos'),
    apiRequest<ConceptoPublico[]>('/api/v1/conceptos-cobro/publicos'),
  ])
  const porSlug: Record<string, ConceptoPagoTarjeta> = {}
  for (const programa of programas) {
    if (programa.tipo !== 'curso') continue
    const propios = conceptos.filter((concepto) => concepto.programa_id === programa.id)
    // Con matrícula aparte hay dos cobros; este pago cubre solo uno.
    if (propios.some((concepto) => concepto.tipo === 'matricula')) continue
    const curso = propios.find((concepto) => concepto.tipo === 'curso')
    if (!curso) continue
    porSlug[programa.slug] = {
      id: curso.id,
      monto: Number(curso.monto_final || curso.monto),
      descripcion: curso.descripcion || programa.nombre,
      // Without an LMS mapping the payment is still accepted; staff enrolls by hand.
      matriculaAutomatica: curso.matricula_automatica === true,
    }
  }
  return porSlug
}
