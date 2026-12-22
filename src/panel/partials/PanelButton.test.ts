import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import PanelButton from './PanelButton.vue'

describe('PanelButton', () => {
  it('shows its label and answers a click', async () => {
    const onClick = vi.fn()
    const wrapper = mount(PanelButton, { props: { variant: 'secondary' }, attrs: { onClick }, slots: { default: 'Cancel' } })
    await wrapper.trigger('click')

    expect(wrapper.text()).toBe('Cancel')
    expect(onClick).toHaveBeenCalledOnce()
  })
})
