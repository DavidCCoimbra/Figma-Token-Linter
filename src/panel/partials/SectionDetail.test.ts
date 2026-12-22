import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { makeDetail, makeFinding, makeSuggestion } from '../../../tests/panelSamples'
import type { Finding, FindingDetail } from '../../messages'
import SectionDetail from './SectionDetail.vue'

interface Options {
  finding?: Partial<Finding>
  detail?: Partial<FindingDetail> | null
  hasColourTokens?: boolean
  chosenTokenId?: string | null
}

const closest = makeSuggestion('surface/notice')

const mountDetail = ({ finding = {}, detail = {}, hasColourTokens = true, chosenTokenId = 'action/primary' }: Options) =>
  mount(SectionDetail, {
    props: {
      finding: makeFinding('a', finding),
      detail: detail && makeDetail('a', detail),
      chosenTokenId,
      hasColourTokens,
    },
  })

describe('SectionDetail', () => {
  it('shows the finding and its suggestions, and passes a choice on', async () => {
    const wrapper = mountDetail({})
    await wrapper.findAll('[data-testid="suggestion"]')[1]?.trigger('click')

    expect(wrapper.text()).toMatch(/^Layer aFill, now ?green\/600/)
    expect(wrapper.emitted('click:suggestion')).toEqual([['text/link']])
  })

  it('shows nothing below the finding until its detail arrives', () => {
    expect(mountDetail({ detail: null }).get('[data-testid="suggestions"]').text()).toBe('')
  })

  it('explains a colour without a match', () => {
    const text = mountDetail({ finding: { property: 'stroke' }, detail: { suggestions: [], gap: { owner: null, closest: null } } }).text()

    expect(text).toContain('No role token has this colour')
    expect(text).toContain('Stroke panel')
  })

  it('offers a close token without choosing it, and passes the choice on', async () => {
    const wrapper = mountDetail({ detail: { suggestions: [], gap: { owner: null, closest } }, chosenTokenId: null })
    const rows = wrapper.findAll('[data-testid="suggestion"]')
    expect(rows.map((row) => row.attributes('aria-pressed'))).toEqual(['false'])
    await rows[0]?.trigger('click')

    expect(wrapper.text()).toContain('surface/notice is very close')
    expect(wrapper.emitted('click:suggestion')).toEqual([['surface/notice']])
  })

  it.each([
    ['says what Apply replaces with a close token', closest, 'Uses the style Notice. Apply replaces it on this layer.'],
    ['leaves Apply out with nothing to apply', null, 'Uses the style Notice.'],
  ])('names the style and %s', (_, offered, note) => {
    const wrapper = mountDetail({ detail: { suggestions: [], style: { name: 'Notice' }, gap: { owner: null, closest: offered } } })

    expect(wrapper.get('[data-testid="style-note"]').text()).toBe(note)
  })

  it('says when the file has no colour tokens', () => {
    const text = mountDetail({ detail: { suggestions: [] }, hasColourTokens: false }).text()

    expect(text).toContain('No colour tokens to suggest')
    expect(text).toContain('in this file or its libraries')
  })

  it('does not say there are no colour tokens when a library could not be searched', () => {
    const text = mountDetail({ detail: { suggestions: [], librarySearch: 'failed' }, hasColourTokens: false }).text()

    expect(text).not.toContain('No colour tokens')
    expect(text).toContain("Some libraries couldn't be searched.")
  })

  it.each([true, false])('says that it searches, whether the file has colour tokens or not (%s)', (hasColourTokens) => {
    const text = mountDetail({ detail: { suggestions: [], librarySearch: 'running' }, hasColourTokens }).text()

    expect(text).toContain('Searching libraries')
    expect(text).not.toMatch(/No role token|No colour tokens/)
  })

  it.each<[string, Partial<FindingDetail>, boolean, string]>([
    ['one match', { suggestions: [closest] }, true, '1 suggested token'],
    ['no match', { suggestions: [], gap: { owner: null, closest: null } }, true, 'No role token has this colour'],
    ['a close token', { suggestions: [], gap: { owner: null, closest } }, true, 'No role token has this colour. surface/notice is very close'],
    ['a failed search', { suggestions: [], librarySearch: 'failed' }, false, "No role token has this colour. Some libraries couldn't be searched. Check again to retry."],
    ['no colour tokens', { suggestions: [] }, false, 'No colour tokens to suggest'],
    ['a deleted layer', { suggestions: [], problem: 'deleted' }, true, ''],
  ])('announces the end of a search with %s, once', async (_, answer, hasColourTokens, announced) => {
    const wrapper = mountDetail({ detail: { suggestions: [], librarySearch: 'running' }, hasColourTokens })
    const status = wrapper.get('[data-testid="search-answer"]')
    expect([status.attributes('role'), status.text()]).toEqual(['status', ''])
    await wrapper.setProps({ detail: makeDetail('a', answer) })
    expect(status.text()).toBe(announced)
    await wrapper.setProps({ finding: makeFinding('b'), detail: makeDetail('b') })

    expect(status.text()).toBe('')
  })

  it('announces that a search started', async () => {
    const wrapper = mountDetail({ detail: null })
    await wrapper.setProps({ detail: makeDetail('a', { suggestions: [], librarySearch: 'running' }) })

    expect(wrapper.get('[data-testid="search-answer"]').text()).toBe('Searching libraries')
  })

  it('announces nothing when another colour is selected during a search', async () => {
    const wrapper = mountDetail({ detail: { suggestions: [], librarySearch: 'running' } })
    await wrapper.setProps({ finding: makeFinding('b'), detail: makeDetail('b') })

    expect(wrapper.get('[data-testid="search-answer"]').text()).toBe('')
  })

  it('says when the layer was deleted, in the past tense', () => {
    const text = mountDetail({ detail: { suggestions: [], problem: 'deleted' } }).text()

    expect(text).toContain('Fill, was')
    expect(text).toContain('This layer was deleted')
    expect(text).not.toContain('No role token')
  })

  it.each([
    ['font', "Figma couldn't load this layer's font."],
    ['opacity', "Figma can't keep this colour's opacity on part of a text. Change it by hand."],
    ['refused', "Figma didn't allow this change."],
  ] as const)('explains a %s failure below the suggestions and brings it into view', async (problem, reason) => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    const wrapper = mountDetail({ detail: { problem } })
    await nextTick()

    expect(wrapper.text()).toMatch(/surface\/success.*Nothing was changed/)
    expect(wrapper.text()).toContain(reason)
    expect(scrollIntoView).toHaveBeenCalled()
    scrollIntoView.mockRestore()
  })
})
