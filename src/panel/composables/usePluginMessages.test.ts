import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { usePluginMessages } from './usePluginMessages'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('usePluginMessages', () => {
  it('says it is open, then passes messages on until it is unmounted', () => {
    const post = vi.spyOn(window.parent, 'postMessage').mockImplementation(() => undefined)
    const onMessage = vi.fn()
    const wrapper = mount(defineComponent({ setup: () => usePluginMessages(onMessage), template: '<i />' }))
    const message = { type: 'selection', selectedLayers: 1 }
    const deliver = (data: object) => window.dispatchEvent(new MessageEvent('message', { data }))

    expect(post.mock.calls).toEqual([[{ pluginMessage: { type: 'open' } }, '*']])
    deliver({ pluginMessage: message })
    deliver({ other: true })
    wrapper.unmount()
    deliver({ pluginMessage: message })
    expect(onMessage.mock.calls).toEqual([[message]])
  })
})
