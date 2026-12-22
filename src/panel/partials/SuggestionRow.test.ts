import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { makeSuggestion } from '../../../tests/panelSamples'
import type { Suggestion } from '../../rule/types'
import SuggestionRow from './SuggestionRow.vue'

const mountRow = (changes: Partial<Suggestion> = {}, state = { isChosen: false, isTabStop: false }) =>
  mount(SuggestionRow, { props: { suggestion: makeSuggestion('text/link', changes), ...state } })

const getButton = (wrapper: ReturnType<typeof mountRow>) => wrapper.get('[data-testid="suggestion"]')

describe('SuggestionRow', () => {
  it('shows the token and its reason', () => {
    const wrapper = mountRow()

    expect(wrapper.text()).toBe('text/linkReason for text/link')
    expect(wrapper.find('[title="Reason for text/link"]').exists()).toBe(true)
  })

  it('names the collection after the reason when it is given', () => {
    const wrapper = mountRow({ reason: 'Same colour', collectionName: 'Theme' })

    expect(wrapper.text()).toBe('text/linkSame colour, in Theme')
    expect(wrapper.find('[title="Same colour, in Theme"]').exists()).toBe(true)
  })

  it('marks the chosen token and the tab stop', () => {
    const chosen = mountRow({}, { isChosen: true, isTabStop: true })
    const other = mountRow()

    expect(getButton(chosen).attributes()).toMatchObject({ 'aria-pressed': 'true', tabindex: '0' })
    expect(chosen.find('[data-icon="check"]').exists()).toBe(true)
    expect(getButton(other).attributes()).toMatchObject({ 'aria-pressed': 'false', tabindex: '-1' })
    expect(other.find('[data-icon="check"]').exists()).toBe(false)
  })

  it('says which token was clicked', async () => {
    const wrapper = mountRow()
    await getButton(wrapper).trigger('click')

    expect(wrapper.emitted('click:suggestion')).toEqual([['text/link']])
  })
})
