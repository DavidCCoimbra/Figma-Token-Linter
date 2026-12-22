import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ActionsBar from './ActionsBar.vue'

const props = { unclassifiedCount: 2, fixedLayerName: null, action: 'apply' } as const

describe('ActionsBar', () => {
  it('links to the tokens that are not classified', async () => {
    const wrapper = mount(ActionsBar, { props, attachTo: document.body })
    const link = wrapper.get('[data-testid="unclassified-link"]')
    await link.trigger('click')

    expect(link.text()).toBe('2 not classified')
    expect(wrapper.emitted('click:unclassified')).toHaveLength(1)
    expect(wrapper.vm.focusUnclassified()).toBe(true)
    expect(document.activeElement).toBe(link.element)
    wrapper.unmount()
  })

  it('shows the fixed layer instead of the link', () => {
    const wrapper = mount(ActionsBar, { props: { ...props, fixedLayerName: 'Pay button' } })

    expect(wrapper.text()).toContain('Fixed Pay button')
    expect(wrapper.find('[title="Fixed Pay button"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="unclassified-link"]').exists()).toBe(false)
    expect(wrapper.vm.focusUnclassified()).toBe(false)
  })

  it('takes a double click as one, because the second would fix the next finding', async () => {
    const wrapper = mount(ActionsBar, { props })
    const button = wrapper.get('[data-testid="apply-button"]')
    await button.trigger('click', { detail: 1 })
    await button.trigger('click', { detail: 2 })

    expect(wrapper.emitted('click:action')).toEqual([['apply']])
  })

  it.each([
    ['apply', 'apply-button', 'Apply'],
    ['retry', 'apply-button', 'Try again'],
    ['remove', 'remove-button', 'Remove from list'],
  ] as const)('offers to %s', async (action, testId, label) => {
    const wrapper = mount(ActionsBar, { props: { ...props, action } })
    await wrapper.get(`[data-testid="${testId}"]`).trigger('click')

    expect(wrapper.get(`[data-testid="${testId}"]`).text()).toBe(label)
    expect(wrapper.emitted('click:action')).toEqual([[action]])
  })
})
