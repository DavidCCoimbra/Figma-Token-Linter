import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ReadyView from './ReadyView.vue'

describe('ReadyView', () => {
  it.each([
    [0, 'so this checks the whole page', 'Check page'],
    [1, 'Checks the layer you selected and everything inside it.', 'Check selection'],
    [1200, 'Checks the 1,200 layers you selected and everything inside them.', 'Check selection'],
  ])('says what a check covers with %i layers selected', (selectedLayers, text, label) => {
    const wrapper = mount(ReadyView, { props: { selectedLayers } })

    expect(wrapper.text()).toContain(text)
    expect(wrapper.get('[data-testid="check-button"]').text()).toBe(label)
  })

  it('asks for a check', async () => {
    const wrapper = mount(ReadyView, { props: { selectedLayers: 0 } })
    await wrapper.get('[data-testid="check-button"]').trigger('click')

    expect(wrapper.emitted('click:check')).toHaveLength(1)
  })
})
