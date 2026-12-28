import type { ConceptoCobroBackend, CuentaAlumnoBackend } from '@/types/backend'

type NombreCuenta = Pick<CuentaAlumnoBackend, 'nombres' | 'apellido_paterno' | 'apellido_materno'>
type DestinoConcepto = Pick<ConceptoCobroBackend, 'programa_id' | 'combo_id' | 'descripcion'>

export function nombreAlumno(cuenta: NombreCuenta): string {
  return [cuenta.nombres, cuenta.apellido_paterno, cuenta.apellido_materno].filter(Boolean).join(' ')
}

/** Name of the course or combo a payment concept charges for. */
export function nombreCurso(
  concepto: DestinoConcepto | undefined,
  programas: Map<string, string>,
  combos: Map<string, string>,
): string | null {
  if (!concepto) return null
  const destino =
    (concepto.programa_id && programas.get(concepto.programa_id)) ||
    (concepto.combo_id && combos.get(concepto.combo_id))
  return destino || concepto.descripcion || null
}

/** wa.me link for a phone number; 9-digit numbers are Peruvian mobiles and get the 51 prefix. */
export function enlaceWhatsApp(telefono: string): string | null {
  const digitos = telefono.replace(/\D/g, '')
  if (digitos.length === 9) return `https://wa.me/51${digitos}`
  if (digitos.length >= 11) return `https://wa.me/${digitos}`
  return null
}
