import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { useUndoShortcut } from './useUndoShortcut'

function mountShortcut() {
  const onUndo = vi.fn()
  const component = defineComponent({
    setup: () => {
      useUndoShortcut(onUndo)
    },
    template: '<div><button data-testid="button" /><input data-testid="field" /></div>',
  })
  return { onUndo, wrapper: mount(component, { attachTo: document.body }) }
}

describe('useUndoShortcut', () => {
  it('answers Cmd+Z and Ctrl+Z, but not redo or a plain z', async () => {
    const { onUndo, wrapper } = mountShortcut()
    const button = wrapper.get('[data-testid="button"]')
    await button.trigger('keydown', { key: 'z', metaKey: true })
    await button.trigger('keydown', { key: 'z', ctrlKey: true })
    expect(onUndo).toHaveBeenCalledTimes(2)
    await button.trigger('keydown', { key: 'Z', metaKey: true, shiftKey: true })
    await button.trigger('keydown', { key: 'z' })
    wrapper.unmount()

    expect(onUndo).toHaveBeenCalledTimes(2)
  })

  it('leaves the shortcut to a text field', async () => {
    const { onUndo, wrapper } = mountShortcut()
    await wrapper.get('[data-testid="field"]').trigger('keydown', { key: 'z', metaKey: true })
    wrapper.unmount()

    expect(onUndo).not.toHaveBeenCalled()
  })
})
