import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import UnknownTokenRow from './UnknownTokenRow.vue'

const token = { id: 'highlight', name: 'highlight', collectionName: 'Legacy' }

describe('UnknownTokenRow', () => {
  it('names the token and its collection, with a swatch only when the colour is known', async () => {
    const wrapper = mount(UnknownTokenRow, { props: { token } })
    expect(wrapper.text()).toBe('highlightLegacy')
    expect(wrapper.find('[data-testid="swatch"]').exists()).toBe(false)
    await wrapper.setProps({ token: { ...token, hex: 'FFE08A' } })

    expect(wrapper.find('[data-testid="swatch"]').exists()).toBe(true)
  })
})
