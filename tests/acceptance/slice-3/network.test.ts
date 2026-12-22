import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFile(new URL(`../../../${path}`, import.meta.url), 'utf8')

describe('13 no network', () => {
  it('allows no domains, in development either', async () => {
    const manifest: unknown = JSON.parse(await read('manifest.json'))

    expect(manifest).toMatchObject({ main: 'dist/code.js', ui: 'dist/ui.html', networkAccess: { allowedDomains: ['none'] } })
    expect(manifest).not.toHaveProperty('networkAccess.devAllowedDomains')
  })

  it('ships a panel that loads nothing from outside its own file', async () => {
    const html = await read('dist/ui.html')

    expect(html).not.toMatch(/<(script|img|iframe|source|video|audio)\b[^>]*\ssrc\s*=/i)
    expect(html).not.toMatch(/<link\b[^>]*\shref\s*=/i)
    expect(html).not.toMatch(/@import|url\(\s*["']?(https?:)?\/\//i)
  })

  it.each(['dist/ui.html', 'dist/code.js'])('has no network calls in %s', async (path) => {
    expect(await read(path)).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/)
  })
})
