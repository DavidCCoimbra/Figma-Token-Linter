import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PanelIcon from './PanelIcon.vue'

describe('PanelIcon', () => {
  it('draws the named icon at its size, hidden from screen readers', () => {
    const wrapper = mount(PanelIcon, { props: { name: 'chevron' } })

    expect(wrapper.attributes()).toMatchObject({ width: '12', height: '12', 'aria-hidden': 'true' })
  })
})
