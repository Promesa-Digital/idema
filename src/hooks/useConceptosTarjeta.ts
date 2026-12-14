import { useEffect, useState } from 'react'
import { cargarConceptosTarjeta } from '@/services/pagosApi'
import type { ConceptoPagoTarjeta } from '@/types'

type Conceptos = Record<string, ConceptoPagoTarjeta>

let carga: Promise<Conceptos> | null = null

/** Si el sistema de pagos no responde, devuelve vacío y la web ofrece los medios de pago de siempre. */
export function useConceptosTarjeta(activo = true): Conceptos {
  const [conceptos, setConceptos] = useState<Conceptos>({})

  useEffect(() => {
    if (!activo) return
    let vigente = true
    carga ??= cargarConceptosTarjeta()
    carga.then(
      (data) => { if (vigente) setConceptos(data) },
      () => { carga = null },
    )
    return () => { vigente = false }
  }, [activo])

  return conceptos
}
