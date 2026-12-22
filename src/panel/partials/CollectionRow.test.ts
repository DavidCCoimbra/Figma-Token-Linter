import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { legacyCollection } from '../../../tests/panelSamples'
import CollectionRow from './CollectionRow.vue'

describe('CollectionRow', () => {
  it('describes the collection and sends the choice', async () => {
    const wrapper = mount(CollectionRow, { props: { collection: legacyCollection } })
    const select = wrapper.get('[data-testid="collection-choice"]')
    expect(wrapper.text()).toContain('3 base, 1 role, 2 not classified')
    expect(select.attributes('aria-label')).toBe('Auto, Kind of tokens in Legacy')
    await select.trigger('click')
    await wrapper.get('[data-testid="choice-role"]').trigger('click')

    expect(wrapper.emitted('click:choice')).toEqual([['role']])
  })
})
