import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ScopeBar from './ScopeBar.vue'

const props = { scope: { kind: 'page', name: 'Checkout' }, findingCount: 8, selectedLayers: 0 } as const
const mountBar = (changes = {}) => {
  const wrapper = mount(ScopeBar, { props: { ...props, ...changes }, attachTo: document.body })
  return { wrapper, get: (testId: string) => wrapper.get(`[data-testid="${testId}"]`) }
}

describe('ScopeBar', () => {
  it('names the scope and counts the findings', async () => {
    const { wrapper } = mountBar()
    expect(wrapper.text()).toBe('Checkout8 findings')
    await wrapper.setProps({ findingCount: 1 })
    expect(wrapper.text()).toContain('1 finding')
    await wrapper.setProps({ findingCount: 0 })
    expect(wrapper.text()).toContain('No findings')
  })

  it('offers the selection only when layers are selected', async () => {
    const { wrapper, get } = mountBar()
    await get('scope-button').trigger('click')
    expect(get('scope-selection').attributes('aria-disabled')).toBe('true')
    await wrapper.setProps({ selectedLayers: 1 })
    expect(get('scope-selection').text()).toBe('Current selection, 1 layer')
    await get('scope-selection').trigger('click')

    expect(wrapper.emitted('click:scope')).toEqual([['selection']])
  })

  it('passes on its two icon buttons', async () => {
    const { wrapper, get } = mountBar()
    await get('collections-button').trigger('click')
    await get('check-again-button').trigger('click')
    wrapper.vm.focusCollections()

    expect(Object.keys(wrapper.emitted())).toEqual(expect.arrayContaining(['click:collections', 'click:check-again']))
    expect(document.activeElement).toBe(get('collections-button').element)
  })
})
