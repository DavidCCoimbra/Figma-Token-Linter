import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { legacyCollection } from '../../../tests/panelSamples'
import CollectionsView from './CollectionsView.vue'

const unknownTokens = [{ id: 'highlight', name: 'highlight', collectionName: 'Legacy' }]

describe('CollectionsView', () => {
  it('starts on the back button and goes back', async () => {
    const wrapper = mount(CollectionsView, { props: { collections: [legacyCollection], unknownTokens }, attachTo: document.body })
    const back = wrapper.get('[data-testid="collections-back-button"]')
    expect(document.activeElement).toBe(back.element)
    await back.trigger('click')

    expect(wrapper.emitted('click:back')).toHaveLength(1)
    wrapper.unmount()
  })

  it('sends a choice with the key of its collection', async () => {
    const wrapper = mount(CollectionsView, { props: { collections: [legacyCollection], unknownTokens } })
    await wrapper.get('[data-testid="collection-choice"]').trigger('click')
    await wrapper.get('[data-testid="choice-base"]').trigger('click')

    expect(wrapper.emitted('click:choice')).toEqual([['legacy', 'base']])
  })

  it('lists the tokens that are not classified, if any', async () => {
    const wrapper = mount(CollectionsView, { props: { collections: [legacyCollection], unknownTokens } })
    expect(wrapper.findAll('[data-testid="unknown-token"]')).toHaveLength(1)
    await wrapper.setProps({ unknownTokens: [] })

    expect(wrapper.text()).not.toContain('Not classified')
  })
})
