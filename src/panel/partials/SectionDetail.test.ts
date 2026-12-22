import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { makeDetail, makeFinding } from '../../../tests/panelSamples'
import type { Finding, FindingDetail } from '../../messages'
import SectionDetail from './SectionDetail.vue'

interface Options {
  finding?: Partial<Finding>
  detail?: Partial<FindingDetail> | null
  hasColourTokens?: boolean
}

const mountDetail = ({ finding = {}, detail = {}, hasColourTokens = true }: Options) =>
  mount(SectionDetail, {
    props: {
      finding: makeFinding('a', finding),
      detail: detail && makeDetail('a', detail),
      chosenTokenId: 'action/primary',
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

  it.each([
    ['fill', 'Fill panel'],
    ['text', 'Fill panel'],
    ['stroke', 'Stroke panel'],
  ] as const)('points a %s without a match to the %s', (property, panel) => {
    expect(mountDetail({ finding: { property }, detail: { suggestions: [] } }).text()).toContain(panel)
  })

  it('says when the file has no colour tokens', () => {
    expect(mountDetail({ detail: { suggestions: [] }, hasColourTokens: false }).text()).toContain('No colour tokens to suggest')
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
