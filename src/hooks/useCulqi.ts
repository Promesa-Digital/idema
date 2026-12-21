import { useCallback, useEffect, useRef } from 'react'
import { useToast } from './useToast'

declare global {
  interface Window {
    Culqi: {
      publicKey: string
      settings: (config: Record<string, unknown>) => void
      options: (config: Record<string, unknown>) => void
      open: () => void
      close: () => void
      token: { id: string; email: string } | null
      order: Record<string, unknown> | null
      error: { merchant_message: string; user_message: string } | null
    }
    culqi: () => void
  }
}

interface CulqiPaymentConfig {
  title: string
  currency?: string
  amount: number // in cents (S/.150 = 15000)
  description?: string
  metodo?: 'tarjeta' | 'yape'
  onSuccess?: (token: { id: string; email: string }) => void
  onError?: (error: string) => void
}

const CULQI_PUBLIC_KEY = import.meta.env.VITE_CULQI_PUBLIC_KEY as string | undefined

export const culqiConfigurado = Boolean(CULQI_PUBLIC_KEY)

export function useCulqi() {
  const { addToast } = useToast()
  const callbackRef = useRef<CulqiPaymentConfig | null>(null)

  useEffect(() => {
    if (!document.getElementById('culqi-script')) {
      const script = document.createElement('script')
      script.id = 'culqi-script'
      script.src = 'https://checkout.culqi.com/js/v4'
      document.head.appendChild(script)
    }

    window.culqi = () => {
      const config = callbackRef.current
      if (!config) return
      if (window.Culqi.token) {
        const token = window.Culqi.token
        callbackRef.current = null
        window.Culqi.close()
        config.onSuccess?.(token)
      } else if (window.Culqi.error) {
        const errorMsg = window.Culqi.error.user_message || 'Error al procesar el pago'
        callbackRef.current = null
        window.Culqi.close()
        addToast('error', 'Error en el pago', errorMsg)
        config.onError?.(errorMsg)
      }
    }

    return () => {
      callbackRef.current = null
      window.Culqi?.close()
      window.culqi = () => {}
    }
  }, [addToast])

  const openCheckout = useCallback((config: CulqiPaymentConfig) => {
    if (!window.Culqi || !CULQI_PUBLIC_KEY) {
      const message = 'El sistema de pagos no está disponible. Recarga la página o usa otro medio de pago.'
      addToast('error', 'Error', message)
      config.onError?.(message)
      return
    }

    callbackRef.current = config

    window.Culqi.publicKey = CULQI_PUBLIC_KEY

    window.Culqi.settings({
      title: 'Instituto IDEMA',
      currency: config.currency || 'PEN',
      amount: config.amount,
      description: config.description || config.title,
    })

    window.Culqi.options({
      lang: 'es',
      paymentMethods: {
        tarjeta: config.metodo !== 'yape',
        yape: config.metodo === 'yape',
        bancaMovil: false,
        agente: false,
        billetera: false,
        cuotealo: false,
      },
      style: {
        logo: 'https://idema.edu.pe/assets/img/idemaNEWLOGO2026.png',
        bannerColor: '#10323F',
        buttonBackground: '#00AFF0',
        menuColor: '#00AFF0',
        linksColor: '#00AFF0',
        buttonText: 'Pagar',
        buttonTextColor: '#ffffff',
        priceColor: '#00AFF0',
      },
    })

    window.Culqi.open()
  }, [addToast])

  return { openCheckout }
}
