import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TokenName from './TokenName.vue'

describe('TokenName', () => {
  it('reads and explains the whole name, whatever is cut on screen', () => {
    const wrapper = mount(TokenName, { props: { name: 'brand/green/600' } })

    expect(wrapper.text()).toBe('brand/green/600')
    expect(wrapper.attributes('title')).toBe('brand/green/600')
  })
})
