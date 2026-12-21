import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HelmetProvider } from 'react-helmet-async'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import RestablecerPasswordPage from './RestablecerPasswordPage'
import VerificarCorreoPage from './VerificarCorreoPage'

const enviar = vi.fn()

beforeEach(() => {
  enviar.mockReset().mockImplementation(async () => new Response('{"mensaje":"Hecho."}', { headers: { 'content-type': 'application/json' } }))
  vi.stubGlobal('fetch', enviar)
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const abrir = (pagina: ReactNode, ruta: string) =>
  render(<HelmetProvider><MemoryRouter initialEntries={[ruta]}>{pagina}</MemoryRouter></HelmetProvider>)

it('verifica el correo con el token del enlace', async () => {
  abrir(<VerificarCorreoPage />, '/verificar-correo?token=abc')
  expect(await screen.findByText('Correo verificado')).toBeTruthy()
  expect(enviar.mock.calls[0][0]).toBe('/api/v1/auth/correo/verificar')
  expect(enviar.mock.calls[0][1].body).toBe('{"token":"abc"}')
})

it('cambia la contraseña con el token del enlace', async () => {
  abrir(<RestablecerPasswordPage />, '/restablecer-password?token=abc')
  await userEvent.type(screen.getByLabelText(/Nueva contraseña/), 'Clave123!')
  await userEvent.type(screen.getByLabelText(/Confirmar contraseña/), 'Clave123!')
  await userEvent.click(screen.getByRole('button', { name: 'Actualizar contraseña' }))
  expect(await screen.findByText('Contraseña actualizada')).toBeTruthy()
  expect(enviar.mock.calls[0][0]).toBe('/api/v1/auth/password/restablecer')
  expect(enviar.mock.calls[0][1].body).toBe('{"token":"abc","password_nueva":"Clave123!"}')
})
