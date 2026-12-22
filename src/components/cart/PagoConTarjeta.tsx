import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { useCulqi } from '@/hooks/useCulqi'
import { useToast } from '@/hooks/useToast'
import { ApiError } from '@/services/apiClient'
import { buscarOrdenSinResolver, crearOrdenTarjeta, loginAlumno, obtenerOrden, registrarAlumno, solicitarRecuperacion } from '@/services/pagosApi'
import type { MedioCulqi, OrdenPago } from '@/services/pagosApi'
import type { ConceptoPagoTarjeta } from '@/types'

interface PagoConTarjetaProps {
  concepto: ConceptoPagoTarjeta
  onClose: () => void
  onPaid?: () => void
}

const MENSAJE_INCIERTO = 'No pudimos confirmar si el pago se realizó. No vuelvas a pagar: escríbenos por WhatsApp al 973 166 018 para verificarlo.'
// Culqi no acepta pagos con Yape por encima de S/ 2000.
const YAPE_MAXIMO = 2000
const MENSAJE_SESION = 'Tu sesión venció. Vuelve a ingresar para continuar.'
const MENSAJE_APROBADO = 'Pago aprobado. En unos minutos te llega a tu correo el acceso al aula virtual.'
const MENSAJE_APROBADO_MANUAL = 'Pago aprobado. Un asesor te enviará a tu correo el acceso al aula virtual en un plazo de 24 horas hábiles.'

export default function PagoConTarjeta({ concepto, onClose, onPaid }: PagoConTarjetaProps) {
  const mensajeAprobado = concepto.matriculaAutomatica ? MENSAJE_APROBADO : MENSAJE_APROBADO_MANUAL
  const { openCheckout } = useCulqi()
  const { addToast } = useToast()
  const [modo, setModo] = useState<'nuevo' | 'existente'>('nuevo')
  const [form, setForm] = useState({
    nombres: '', apellido_paterno: '', dni: '', correo: '', telefono: '', password: '', consentimiento: false,
  })
  const [token, setToken] = useState('')
  const [medio, setMedio] = useState<MedioCulqi>('tarjeta')
  const [autenticando, setAutenticando] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [aprobado, setAprobado] = useState(false)
  const [pendiente, setPendiente] = useState<OrdenPago | null>(null)
  const [incierto, setIncierto] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const autenticandoRef = useRef(false)
  const procesandoRef = useRef(false)
  const montadoRef = useRef(false)
  const tokensEnviados = useRef(new Set<string>())
  const mensajeRef = useRef<HTMLParagraphElement>(null)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const ocupado = autenticando || procesando

  useEffect(() => {
    montadoRef.current = true
    return () => { montadoRef.current = false }
  }, [])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  useEffect(() => {
    if (aprobado) mensajeRef.current?.focus()
  }, [aprobado])

  const mostrarResultado = (orden: OrdenPago) => {
    if (orden.estado === 'pagada' || orden.estado === 'conciliada') {
      setPendiente(null)
      setAprobado(true)
      addToast('success', 'Pago aprobado', mensajeAprobado)
      onPaid?.()
    } else if (orden.estado === 'pendiente' || orden.estado === 'pendiente_confirmacion') {
      setPendiente(orden)
      setError(orden.motivo_anulacion || 'Tu pago está pendiente de confirmación. Consulta su estado antes de volver a pagar.')
    } else if (orden.estado === 'fallida' || orden.estado === 'anulada') {
      setPendiente(null)
      setError(orden.motivo_anulacion || 'El pago no fue aprobado. Puedes intentarlo nuevamente.')
    } else {
      setIncierto(true)
      setError(MENSAJE_INCIERTO)
    }
  }

  const sesionVencida = (caughtError: unknown) => {
    if (!(caughtError instanceof ApiError) || caughtError.status !== 401) return false
    setToken('')
    setModo('existente')
    setError(MENSAJE_SESION)
    return true
  }

  const cobrar = async (tokenAlumno: string, tokenCulqi: string, medioPago: MedioCulqi) => {
    if (procesandoRef.current || tokensEnviados.current.has(tokenCulqi)) return
    tokensEnviados.current.add(tokenCulqi)
    procesandoRef.current = true
    setProcesando(true)
    setError('')
    try {
      mostrarResultado(await crearOrdenTarjeta(concepto, tokenCulqi, tokenAlumno, medioPago))
    } catch (caughtError) {
      if (sesionVencida(caughtError)) return
      // Sin respuesta clara el cargo pudo hacerse: reintentar cobraría dos veces.
      if (caughtError instanceof ApiError && caughtError.status >= 400 && caughtError.status < 500) {
        setError(caughtError.message)
      } else {
        setIncierto(true)
        setError(MENSAJE_INCIERTO)
      }
    } finally {
      procesandoRef.current = false
      setProcesando(false)
    }
  }

  const abrirCheckout = (tokenAlumno: string) => {
    if (procesandoRef.current || aprobado || pendiente) return
    setError('')
    const amount = Math.round(concepto.monto * 100)
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError('El monto del curso no está disponible. Vuelve a cargar la página.')
      return
    }
    try {
      openCheckout({
        title: concepto.descripcion,
        description: concepto.descripcion,
        currency: 'PEN',
        amount,
        metodo: medio,
        onSuccess: (culqiToken) => { void cobrar(tokenAlumno, culqiToken.id, medio) },
        onError: setError,
      })
    } catch {
      setError(`No se pudo abrir el pago con ${medio === 'yape' ? 'Yape' : 'tarjeta'}. Inténtalo nuevamente.`)
    }
  }

  const autenticar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (autenticandoRef.current) return
    setError('')
    if (modo === 'nuevo' && (!/[0-9]/.test(form.password) || !/[^\p{L}\p{N}]/u.test(form.password))) {
      setError('La contraseña debe incluir al menos un número y un símbolo.')
      return
    }
    autenticandoRef.current = true
    setAutenticando(true)
    const correo = form.correo.trim().toLowerCase()
    try {
      if (modo === 'nuevo') {
        await registrarAlumno({
          nombres: form.nombres.trim(),
          apellido_paterno: form.apellido_paterno.trim(),
          dni: form.dni,
          correo,
          telefono: form.telefono.trim(),
          password: form.password,
          consentimiento: form.consentimiento,
        })
        setModo('existente')
      }
      const session = await loginAlumno(correo, form.password)
      setToken(session.access_token)
      setForm((current) => ({ ...current, password: '' }))
      const previa = pendiente
        ? await obtenerOrden(pendiente.id, session.access_token)
        : await buscarOrdenSinResolver(concepto.id, session.access_token)
      if (!montadoRef.current) return
      if (previa) mostrarResultado(previa)
      else abrirCheckout(session.access_token)
    } catch (caughtError) {
      setError(caughtError instanceof ApiError ? caughtError.message : 'No se pudo iniciar sesión. Inténtalo nuevamente.')
    } finally {
      autenticandoRef.current = false
      setAutenticando(false)
    }
  }

  const recuperarPassword = async () => {
    if (autenticandoRef.current) return
    const correo = form.correo.trim().toLowerCase()
    setAviso('')
    if (!correo) {
      setError('Escribe tu correo para enviarte el enlace.')
      return
    }
    setError('')
    autenticandoRef.current = true
    setAutenticando(true)
    try {
      setAviso((await solicitarRecuperacion(correo)).mensaje)
    } catch (caughtError) {
      setError(caughtError instanceof ApiError ? caughtError.message : 'No se pudo enviar el enlace. Inténtalo nuevamente.')
    } finally {
      autenticandoRef.current = false
      setAutenticando(false)
    }
  }

  const consultarEstado = async () => {
    if (!pendiente || procesandoRef.current) return
    procesandoRef.current = true
    setProcesando(true)
    setError('')
    try {
      mostrarResultado(await obtenerOrden(pendiente.id, token))
    } catch (caughtError) {
      if (sesionVencida(caughtError)) return
      setError(caughtError instanceof ApiError ? caughtError.message : 'No se pudo consultar el pago. Inténtalo nuevamente.')
    } finally {
      procesandoRef.current = false
      setProcesando(false)
    }
  }

  return (
    <Modal isOpen title={medio === 'yape' ? 'Pagar con Yape' : 'Pagar con tarjeta'} onClose={() => { if (!ocupado) onClose() }} closeOnBackdrop={!ocupado}>
      <div className="space-y-5 text-deep">
        <div>
          <p className="font-semibold">{concepto.descripcion}</p>
          <p className="text-lg font-bold">S/ {concepto.monto.toFixed(2)}</p>
          <p className="text-sm text-slate-600">Pago de un curso para un alumno.</p>
        </div>
        {!aprobado && !pendiente && (
          <div className="flex gap-2" role="group" aria-label="Medio de pago">
            <Button variant={medio === 'tarjeta' ? 'secondary' : 'ghost'} aria-pressed={medio === 'tarjeta'} disabled={ocupado} onClick={() => setMedio('tarjeta')}>Tarjeta</Button>
            <Button variant={medio === 'yape' ? 'secondary' : 'ghost'} aria-pressed={medio === 'yape'} disabled={ocupado || concepto.monto > YAPE_MAXIMO} onClick={() => setMedio('yape')}>Yape</Button>
          </div>
        )}
        {aprobado ? (
          <>
            <p ref={mensajeRef} tabIndex={-1} role="status" className="rounded-lg bg-green-50 p-4 text-green-800">{mensajeAprobado}</p>
            <Button fullWidth onClick={onClose}>Cerrar</Button>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold">{token ? `2. Pago con ${medio === 'yape' ? 'Yape' : 'tarjeta'}` : '1. Datos del alumno'}</p>
            {error && <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {!token ? (
              <form onSubmit={autenticar} className="space-y-4" aria-busy={autenticando}>
                <fieldset disabled={autenticando} className="space-y-4">
                  <legend className="sr-only">Datos del alumno</legend>
                  <div className="flex gap-2">
                    <Button variant={modo === 'nuevo' ? 'secondary' : 'ghost'} aria-pressed={modo === 'nuevo'} onClick={() => { setModo('nuevo'); setError('') }}>Soy nuevo</Button>
                    <Button variant={modo === 'existente' ? 'secondary' : 'ghost'} aria-pressed={modo === 'existente'} onClick={() => { setModo('existente'); setError('') }}>Ya tengo cuenta</Button>
                  </div>
                  {modo === 'nuevo' && (
                    <>
                      <Input label="Nombres" autoComplete="given-name" required minLength={2} maxLength={255} value={form.nombres} onChange={(e) => setForm({ ...form, nombres: e.target.value })} />
                      <Input label="Apellido paterno" autoComplete="family-name" required minLength={1} maxLength={100} value={form.apellido_paterno} onChange={(e) => setForm({ ...form, apellido_paterno: e.target.value })} />
                      <Input label="DNI" inputMode="numeric" pattern="[0-9]{8}" minLength={8} maxLength={8} hint="8 dígitos" required value={form.dni} onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\D/g, '') })} />
                      <Input label="Teléfono" type="tel" autoComplete="tel" minLength={6} maxLength={20} required value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
                    </>
                  )}
                  <Input label="Correo electrónico" type="email" autoComplete="email" required value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} />
                  <Input label="Contraseña" type="password" autoComplete={modo === 'nuevo' ? 'new-password' : 'current-password'} minLength={modo === 'nuevo' ? 8 : undefined} hint={modo === 'nuevo' ? 'Mínimo 8 caracteres, un número y un símbolo.' : undefined} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  {modo === 'existente' && (
                    <button type="button" onClick={() => void recuperarPassword()} className="text-sm font-semibold text-primary underline">Olvidé mi contraseña</button>
                  )}
                  {aviso && <p role="status" className="text-sm text-slate-700">{aviso}</p>}
                  {modo === 'nuevo' && (
                    <label className="flex items-start gap-3 text-sm text-slate-700">
                      <input type="checkbox" required checked={form.consentimiento} onChange={(e) => setForm({ ...form, consentimiento: e.target.checked })} className="mt-1 h-4 w-4 accent-primary" />
                      <span>Acepto el tratamiento de mis datos personales según la <a href="/politica-privacidad" target="_blank" rel="noopener noreferrer" className="font-semibold underline">política de privacidad</a>.</span>
                    </label>
                  )}
                </fieldset>
                <Button type="submit" fullWidth isLoading={autenticando}>{autenticando ? 'Validando datos...' : 'Continuar al pago'}</Button>
              </form>
            ) : !incierto && (
              <div className="space-y-4" aria-busy={procesando}>
                <p className="text-sm">{pendiente ? 'Consulta el estado de tu pago.' : `${medio === 'yape' ? 'Ingresa tu celular y el código de aprobación de tu app Yape' : 'Ingresa los datos de tu tarjeta'} en la ventana de Culqi. Si la cerraste, puedes volver a abrirla.`}</p>
                <Button fullWidth isLoading={procesando} onClick={() => { if (pendiente) void consultarEstado(); else abrirCheckout(token) }}>
                  {procesando ? 'Procesando pago...' : pendiente ? 'Consultar estado' : medio === 'yape' ? 'Pagar con Yape' : 'Pagar con tarjeta'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
