import { afterEach, expect, it, vi } from 'vitest'
import type { PanelMessage } from './messages'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('tells the user when a check breaks', async () => {
  vi.spyOn(console, 'error').mockReturnValue(undefined)
  const notify = vi.fn()
  const ui: { onmessage?: (message: PanelMessage) => void; postMessage: () => void } = { postMessage: vi.fn() }
  vi.stubGlobal('__html__', '')
  vi.stubGlobal('figma', {
    showUI: vi.fn(),
    notify,
    ui,
    on: vi.fn(),
    currentPage: { name: 'Checkout', children: [], selection: [], on: vi.fn() },
    variables: {
      getLocalVariableCollectionsAsync: () => Promise.reject(new Error('Library not available')),
      getLocalVariablesAsync: () => Promise.resolve([]),
    },
  })
  await import('./main')

  ui.onmessage?.({ type: 'check', scope: 'page' })

  await vi.waitFor(() => { expect(notify).toHaveBeenCalledOnce() })
  expect(notify).toHaveBeenCalledWith(expect.stringContaining('Library not available'), expect.objectContaining({ error: true }))
})
