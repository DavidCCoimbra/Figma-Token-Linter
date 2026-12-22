import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import TextLink from './TextLink.vue'

describe('TextLink', () => {
  it('shows its text, passes clicks on and can take the focus', async () => {
    const onClick = vi.fn()
    const wrapper = mount(TextLink, { attrs: { onClick }, slots: { default: '4 not classified' }, attachTo: document.body })
    wrapper.vm.focus()
    await wrapper.trigger('click')

    expect(wrapper.text()).toBe('4 not classified')
    expect(document.activeElement).toBe(wrapper.element)
    expect(onClick).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})
