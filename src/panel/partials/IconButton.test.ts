import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import IconButton from './IconButton.vue'

describe('IconButton', () => {
  it('has an accessible name and a tooltip, and can take the focus', () => {
    const wrapper = mount(IconButton, { props: { icon: 'refresh', label: 'Check again' }, attachTo: document.body })
    wrapper.vm.focus()

    expect(wrapper.attributes()).toMatchObject({ 'aria-label': 'Check again', title: 'Check again' })
    expect(document.activeElement).toBe(wrapper.element)
    wrapper.unmount()
  })
})
