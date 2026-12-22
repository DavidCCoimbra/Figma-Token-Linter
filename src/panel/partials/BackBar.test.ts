import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BackBar from './BackBar.vue'

describe('BackBar', () => {
  it('shows the title of the view, and goes back', async () => {
    const wrapper = mount(BackBar, { props: { title: 'Token collections' } })
    await wrapper.get('[data-testid="collections-back-button"]').trigger('click')

    expect(wrapper.text()).toBe('Token collections')
    expect(wrapper.emitted('click:back')).toHaveLength(1)
  })

  it('puts the focus on the back button', () => {
    const wrapper = mount(BackBar, { props: { title: 'Token collections' }, attachTo: document.body })
    wrapper.vm.focus()

    expect(document.activeElement).toBe(wrapper.get('[data-testid="collections-back-button"]').element)
    wrapper.unmount()
  })
})
