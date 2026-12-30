import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const DISABLE_KEY = 'ga-disable-G-0Y93Y3V0JR'

/** Runs the inline Analytics script of index.html as if the page had been opened at `search`. */
function loadAnalytics(search: string) {
  const html = readFileSync('index.html', 'utf8')
  const script = /<script>([\s\S]*?gtag\('config'[\s\S]*?)<\/script>/.exec(html)?.[1]
  if (!script) throw new Error('Analytics script not found in index.html')
  const fakeWindow: Record<string, unknown> = { location: { search } }
  new Function('window', 'dataLayer', script)(fakeWindow, [])
  return fakeWindow
}

describe('Analytics on email links', () => {
  it.each(['?token=abc', '?utm_source=mail&token=abc', '?token='])('is disabled for %s', (search) => {
    expect(loadAnalytics(search)[DISABLE_KEY]).toBe(true)
  })

  it.each(['', '?curso=token', '?utm_source=mail'])('stays enabled for "%s"', (search) => {
    expect(loadAnalytics(search)[DISABLE_KEY]).toBeUndefined()
  })
})
