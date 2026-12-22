import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PagoConTarjeta from './PagoConTarjeta'
import { ToastProvider } from '@/context/ToastContext'

const concepto = { id: 'con-1', monto: 150, descripcion: 'Bioseguridad', matriculaAutomatica: true }
const orden = (estado: string, extra = {}) => ({ id: 'ord-1', concepto_id: 'con-1', estado, motivo_anulacion: null, ...extra })

type Respuesta = [status: number, body: unknown]
let respuestas: Record<string, Respuesta[]>
let abrir: ReturnType<typeof vi.fn>
let llamadas: { ruta: string; body: unknown }[]

const RUTAS = {
  login: 'POST /api/v1/auth/login/alumno',
  listar: 'GET /api/v1/ordenes/',
  crear: 'POST /api/v1/ordenes/',
  consultar: 'GET /api/v1/ordenes/ord-1',
}

beforeEach(() => {
  llamadas = []
  respuestas = { [RUTAS.login]: [[200, { access_token: 'jwt' }]], [RUTAS.listar]: [[200, []]] }
  vi.stubGlobal('fetch', vi.fn(async (path: string, init: RequestInit = {}) => {
    const ruta = `${init.method ?? 'GET'} ${path}`
    llamadas.push({ ruta, body: init.body ? JSON.parse(init.body as string) : null })
    const cola = respuestas[ruta]
    if (!cola) throw new Error(`Ruta inesperada: ${ruta}`)
    const [status, body] = cola.length > 1 ? cola.shift()! : cola[0]
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
  }))
  abrir = vi.fn()
  window.Culqi = { publicKey: '', settings: vi.fn(), options: vi.fn(), open: abrir, close: vi.fn(), token: null, order: null, error: null }
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const montar = (onPaid = vi.fn(), datos = concepto) => ({
  onPaid,
  ...render(<ToastProvider><PagoConTarjeta concepto={datos} onClose={vi.fn()} onPaid={onPaid} /></ToastProvider>),
})

async function ingresar() {
  const boton = screen.queryByRole('button', { name: 'Ya tengo cuenta' })
  if (boton) await userEvent.click(boton)
  await userEvent.clear(screen.getByLabelText(/Correo/))
  await userEvent.type(screen.getByLabelText(/Correo/), 'ana@example.com')
  await userEvent.type(screen.getByLabelText(/Contraseña/), 'Clave123!')
  await userEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }))
}

async function pagarEnCulqi(id = 'tkn_1') {
  await waitFor(() => expect(abrir).toHaveBeenCalled())
  window.Culqi.token = { id, email: 'ana@example.com' }
  await act(async () => { window.culqi() })
}

describe('PagoConTarjeta', () => {
  it('cobra enviando el precio que vio el alumno', async () => {
    respuestas[RUTAS.crear] = [[201, orden('pagada')]]
    const { onPaid } = montar()
    await ingresar()
    await pagarEnCulqi()
    expect(await screen.findByRole('status')).toHaveProperty('textContent', expect.stringContaining('Pago aprobado'))
    expect(onPaid).toHaveBeenCalledOnce()
    expect(llamadas.find((l) => l.ruta === RUTAS.crear)?.body).toEqual({
      concepto_id: 'con-1', medio_pago: 'tarjeta', token_culqi: 'tkn_1', monto_esperado: 150,
    })
  })

  it('sin matrícula automática avisa que un asesor envía el acceso', async () => {
    respuestas[RUTAS.crear] = [[201, orden('pagada')]]
    montar(vi.fn(), { ...concepto, matriculaAutomatica: false })
    await ingresar()
    await pagarEnCulqi()
    const mensaje = await screen.findByRole('status')
    expect(mensaje.textContent).toContain('Un asesor te enviará a tu correo el acceso')
    expect(mensaje.textContent).not.toContain('En unos minutos')
  })

  it('al volver a abrir la ventana recupera el pago pendiente y no abre Culqi', async () => {
    respuestas[RUTAS.listar] = [[200, [orden('fallida', { id: 'x' }), orden('pendiente', { concepto_id: 'otro' }), orden('pendiente')]]]
    montar()
    await ingresar()
    expect(await screen.findByRole('button', { name: 'Consultar estado' })).toBeTruthy()
    expect(abrir).not.toHaveBeenCalled()
  })

  it('una orden conciliada cuenta como pagada', async () => {
    respuestas[RUTAS.listar] = [[200, [orden('pendiente')]]]
    respuestas[RUTAS.consultar] = [[200, orden('conciliada')]]
    montar()
    await ingresar()
    await userEvent.click(await screen.findByRole('button', { name: 'Consultar estado' }))
    expect((await screen.findByRole('status')).textContent).toContain('Pago aprobado')
  })

  it.each([
    ['error 502', [502, { detail: 'caído' }]],
    ['respuesta sin estado', [200, { ok: true }]],
  ] as [string, Respuesta][])('con %s no permite volver a pagar', async (_nombre, respuesta) => {
    respuestas[RUTAS.crear] = [respuesta]
    montar()
    await ingresar()
    await pagarEnCulqi()
    expect((await screen.findByRole('alert')).textContent).toContain('No vuelvas a pagar')
    expect(screen.queryByRole('button', { name: /^Pagar con/ })).toBeNull()
  })

  it('muestra el motivo de un pago fallido y permite reintentar', async () => {
    respuestas[RUTAS.crear] = [[201, orden('fallida', { motivo_anulacion: 'Tu tarjeta pide una verificación adicional.' })]]
    montar()
    await ingresar()
    await pagarEnCulqi()
    expect((await screen.findByRole('alert')).textContent).toContain('verificación adicional')
    expect(screen.getByRole('button', { name: 'Pagar con tarjeta' })).toBeTruthy()
  })

  it('si la sesión vence al consultar, pide ingresar y conserva el pago pendiente', async () => {
    respuestas[RUTAS.listar] = [[200, [orden('pendiente')]]]
    respuestas[RUTAS.consultar] = [[401, { detail: 'Token inválido' }], [200, orden('pagada')]]
    montar()
    await ingresar()
    await userEvent.click(await screen.findByRole('button', { name: 'Consultar estado' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Tu sesión venció')
    await ingresar()
    expect((await screen.findByRole('status')).textContent).toContain('Pago aprobado')
    expect(abrir).not.toHaveBeenCalled()
  })

  it('envía el enlace para recuperar la contraseña', async () => {
    const ruta = 'POST /api/v1/auth/password/solicitar'
    respuestas[ruta] = [[200, { mensaje: 'Recibirás las instrucciones.' }]]
    montar()
    await userEvent.click(screen.getByRole('button', { name: 'Ya tengo cuenta' }))
    await userEvent.click(screen.getByRole('button', { name: 'Olvidé mi contraseña' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Escribe tu correo')
    await userEvent.type(screen.getByLabelText(/Correo/), 'Ana@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Olvidé mi contraseña' }))
    expect((await screen.findByRole('status')).textContent).toBe('Recibirás las instrucciones.')
    expect(llamadas.find((l) => l.ruta === ruta)?.body).toEqual({ correo: 'ana@example.com' })
  })

  it('no abre Culqi si el alumno salió durante el inicio de sesión', async () => {
    let responder!: (r: Response) => void
    vi.stubGlobal('fetch', vi.fn((path: string) => path.endsWith('/login/alumno')
      ? new Promise<Response>((resolve) => { responder = resolve })
      : Promise.resolve(new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } }))))
    const { unmount } = montar()
    await ingresar()
    unmount()
    responder(new Response('{"access_token":"jwt"}', { status: 200, headers: { 'content-type': 'application/json' } }))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(abrir).not.toHaveBeenCalled()
  })
})
