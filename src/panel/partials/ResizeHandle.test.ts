import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ResizeHandle from './ResizeHandle.vue'

beforeEach(() => {
  HTMLElement.prototype.setPointerCapture = vi.fn()
  vi.stubGlobal('innerHeight', 600)
  vi.spyOn(window.screen, 'availHeight', 'get').mockReturnValue(900)
})

describe('ResizeHandle', () => {
  it('asks for the height it is dragged to, within limits', async () => {
    const wrapper = mount(ResizeHandle)
    await wrapper.trigger('pointermove', { clientY: 650 })
    expect(wrapper.emitted('resize')).toBeUndefined()
    await wrapper.trigger('pointerdown', { clientY: 597 })
    for (const clientY of [647, 647, 3000, 10]) await wrapper.trigger('pointermove', { clientY })
    await wrapper.trigger('lostpointercapture')
    await wrapper.trigger('pointermove', { clientY: 700 })

    expect(wrapper.emitted('resize')).toEqual([[650], [900], [360]])
  })

  it('resizes with the arrow keys', async () => {
    const wrapper = mount(ResizeHandle)
    await wrapper.trigger('keydown', { key: 'ArrowDown' })
    await wrapper.trigger('keydown', { key: 'ArrowUp' })
    await wrapper.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('resize')).toEqual([[620], [600]])
    expect(wrapper.attributes('aria-valuenow')).toBe('600')
  })
})
