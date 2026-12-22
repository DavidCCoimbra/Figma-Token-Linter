import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ColourSwatch from './ColourSwatch.vue'

describe('ColourSwatch', () => {
  it('shows the colour, hidden from screen readers', () => {
    const wrapper = mount(ColourSwatch, { props: { hex: '0F7A5F' } })

    expect(wrapper.attributes('style')?.toLowerCase()).toMatch(/#0f7a5f|rgb\(15, 122, 95\)/)
    expect(wrapper.attributes('aria-hidden')).toBe('true')
  })
})
