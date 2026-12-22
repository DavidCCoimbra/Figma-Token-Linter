import { afterEach, expect, it, vi } from 'vitest'
import { createFigmaHost } from './figmaHost'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('shows one message at a time when following changes keeps failing', async () => {
  const logged = vi.spyOn(console, 'error').mockReturnValue(undefined)
  const notify = vi.fn<(message: string, options: NotificationOptions) => void>()
  const reports: ((event: { nodeChanges: [] }) => void)[] = []
  const currentPage = { on: (_type: string, report: (event: { nodeChanges: [] }) => void) => reports.push(report) }
  vi.stubGlobal('figma', { notify, on: vi.fn(), currentPage })
  createFigmaHost().onLayersChange(() => Promise.reject(new Error('Layer not available')))
  const change = () => { reports.forEach((report) => { report({ nodeChanges: [] }) }) }

  change()
  change()
  await vi.waitFor(() => { expect(logged).toHaveBeenCalledTimes(2) })
  expect(notify).toHaveBeenCalledOnce()
  expect(notify.mock.calls[0]?.[0]).toContain('Layer not available')

  notify.mock.calls[0]?.[1].onDequeue?.('timeout')
  change()
  await vi.waitFor(() => { expect(notify).toHaveBeenCalledTimes(2) })
})
