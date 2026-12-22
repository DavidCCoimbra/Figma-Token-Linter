import { readFile } from 'node:fs/promises'
import { expect, type FrameLocator, type Locator, type Page } from '@playwright/test'
import type { PanelMessage, PluginMessage } from '../../../src/messages'

export type Theme = 'light' | 'dark'

declare global {
  interface Window {
    sent: PanelMessage[]
  }
}

export interface Panel {
  frame: FrameLocator
  element: Locator
  get: (testId: string) => Locator
  row: (text: string) => Locator
  sent: () => Promise<PanelMessage[]>
  clearSent: () => Promise<void>
  post: (...messages: PluginMessage[]) => Promise<void>
  tabTo: (target: Locator) => Promise<void>
}

export async function openPanel(page: Page, theme: Theme = 'light'): Promise<Panel> {
  const html = await readFile(new URL('../../../dist/ui.html', import.meta.url), 'utf8')
  await page.setContent('<!doctype html><html lang="en"><title>Figma</title><body style="margin:0"></body></html>')
  await page.evaluate(
    ({ source, className }) => {
      window.sent = []
      const iframe = document.createElement('iframe')
      iframe.title = 'Token linter'
      iframe.style.cssText = 'width:320px;height:600px;border:0;display:block'
      window.addEventListener('message', (event) => {
        const message: PanelMessage = event.data.pluginMessage
        window.sent.push(message)
        if (message.type === 'resize') iframe.style.height = `${String(message.height)}px`
      })
      const panel = new DOMParser().parseFromString(source, 'text/html')
      panel.documentElement.classList.add(className)
      iframe.srcdoc = `<!doctype html>${panel.documentElement.outerHTML}`
      document.body.append(iframe)
    },
    { source: html, className: `figma-${theme}` },
  )

  const frame = page.frameLocator('iframe')
  const get = (testId: string) => frame.getByTestId(testId)
  const sent = () => page.evaluate(() => window.sent)
  await expect.poll(sent).toContainEqual({ type: 'open' })

  return {
    frame,
    element: page.locator('iframe'),
    get,
    row: (text) => get('finding-row').filter({ hasText: text }),
    sent,
    clearSent: () =>
      page.evaluate(() => {
        window.sent = []
      }),
    post: (...messages) =>
      page.evaluate((posted) => {
        const target = document.querySelector('iframe')?.contentWindow
        for (const pluginMessage of posted) target?.postMessage({ pluginMessage }, '*')
      }, messages),
    tabTo: async (target) => {
      for (let step = 0; step < 30; step++) {
        if (await target.evaluate((element) => element === element.ownerDocument.activeElement)) return
        await page.keyboard.press('Tab')
      }
      await expect(target).toBeFocused()
    },
  }
}
