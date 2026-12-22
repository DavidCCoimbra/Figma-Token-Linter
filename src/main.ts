import { createFigmaHost, PANEL_WIDTH } from './host/figmaHost'
import type { PanelMessage } from './messages'
import { createSession } from './plugin/session'

figma.showUI(__html__, { width: PANEL_WIDTH, height: 600, themeColors: true })

const session = createSession({
  host: createFigmaHost(),
  send: (message) => {
    figma.ui.postMessage(message)
  },
})

figma.ui.onmessage = (message: PanelMessage) => {
  session.receive(message).catch((error: unknown) => {
    console.error(error)
    figma.notify(`Token linter ran into a problem: ${String(error)}`, { error: true, timeout: 10_000 })
  })
}
