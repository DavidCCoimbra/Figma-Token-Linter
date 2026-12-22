import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { makeSuggestion, suggestions } from '../../../tests/panelSamples'
import SuggestionList from './SuggestionList.vue'

describe('SuggestionList', () => {
  it('shows each token with its reason and marks the chosen one', () => {
    const rows = mount(SuggestionList, { props: { suggestions, chosenTokenId: 'text/link' } }).findAll('[data-testid="suggestion"]')

    expect(rows.map((row) => row.attributes('aria-pressed'))).toEqual(['false', 'true', 'false'])
    expect(rows.map((row) => row.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
    expect(rows[0]?.text()).toBe('action/primaryReason for action/primary')
  })

  it('can be reached with Tab when nothing is chosen', () => {
    const rows = mount(SuggestionList, { props: { suggestions, chosenTokenId: null } }).findAll('[data-testid="suggestion"]')

    expect(rows.map((row) => row.attributes('aria-pressed'))).toEqual(['false', 'false', 'false'])
    expect(rows.map((row) => row.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
  })

  it('names the collection after the reason when it is given', () => {
    const twins = [
      makeSuggestion('action/primary', { tokenId: 'a', reason: 'Same colour on this layer', collectionName: 'Theme' }),
      makeSuggestion('text/link', { reason: 'Same colour on this layer' }),
    ]
    const rows = mount(SuggestionList, { props: { suggestions: twins, chosenTokenId: 'a' } }).findAll('[data-testid="suggestion"]')

    expect(rows.map((row) => row.text())).toEqual([
      'action/primarySame colour on this layer, in Theme',
      'text/linkSame colour on this layer',
    ])
    expect(rows[0]?.find('.reason').attributes('title')).toBe('Same colour on this layer, in Theme')
  })

  it('moves the focus with the arrows and chooses only on a click', async () => {
    const wrapper = mount(SuggestionList, { props: { suggestions, chosenTokenId: 'action/primary' }, attachTo: document.body })
    const rows = wrapper.findAll<HTMLButtonElement>('[data-testid="suggestion"]')
    const [first, second] = rows
    first?.element.focus()
    await first?.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(second?.element)
    expect(rows.map((row) => row.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
    expect(wrapper.emitted('click:suggestion')).toBeUndefined()
    await second?.trigger('click')

    expect(wrapper.emitted('click:suggestion')).toEqual([['text/link']])
    wrapper.unmount()
  })
})
