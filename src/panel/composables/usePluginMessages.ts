import { onMounted, onUnmounted } from 'vue'
import type { PanelMessage, PluginMessage } from '../../messages'

export interface UsePluginMessagesReturn {
  send: (message: PanelMessage) => void
}

export function usePluginMessages(onMessage: (message: PluginMessage) => void): UsePluginMessagesReturn {
  function send(pluginMessage: PanelMessage) {
    parent.postMessage({ pluginMessage }, '*')
  }

  function receive(event: MessageEvent<{ pluginMessage?: PluginMessage }>) {
    if (event.data.pluginMessage) onMessage(event.data.pluginMessage)
  }

  onMounted(() => {
    window.addEventListener('message', receive)
    send({ type: 'open' })
  })
  onUnmounted(() => {
    window.removeEventListener('message', receive)
  })

  return { send }
}
