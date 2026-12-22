import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubLayout } from '../../tests/panelLayout'
import { makeDetail, makeFinding, makeManyFindings, makeResults } from '../../tests/panelSamples'
import type { FindingDetail, PanelMessage, PluginMessage, Results } from '../messages'
import TokenPanel from './TokenPanel.vue'

const results = (changes: Partial<Results> = {}): PluginMessage => ({ type: 'results', results: makeResults(changes) })
const detail = (findingId: string, changes: Partial<FindingDetail> = {}): PluginMessage => ({ type: 'detail', detail: makeDetail(findingId, changes) })
const withoutA = [makeFinding('b'), makeFinding('c')]

async function openPanel(...messages: PluginMessage[]) {
  const sent: PanelMessage[] = []
  vi.spyOn(window.parent, 'postMessage').mockImplementation((message: { pluginMessage: PanelMessage }) => {
    sent.push(message.pluginMessage)
  })
  const wrapper = mount(TokenPanel, { attachTo: document.body })
  const post = async (...posted: PluginMessage[]) => {
    for (const pluginMessage of posted) window.dispatchEvent(new MessageEvent('message', { data: { pluginMessage } }))
    await flushPromises()
  }
  const find = (testId: string) => wrapper.find<HTMLElement>(`[data-testid="${testId}"]`)
  const click = async (testId: string) => {
    find(testId).element.focus()
    await find(testId).trigger('click')
    await flushPromises()
  }
  await post(...messages)
  sent.length = 0
  return { wrapper, sent, post, find, click }
}

const focused = () => document.activeElement

beforeEach(() => {
  stubLayout()
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('focus after a fix', () => {
  it('moves to the next finding', async () => {
    const { post, click } = await openPanel(results(), detail('a'))
    await click('apply-button')
    await post(results({ findings: withoutA, fixedLayerName: 'Layer a' }), detail('b'))

    expect(focused()?.textContent).toContain('Layer b')
  })

  it('moves to a next finding that was off screen, among 10,000', async () => {
    const findings = makeManyFindings(10_000)
    const { wrapper, post, click } = await openPanel(results({ findings }), detail('f0'))
    await click('apply-button')
    await post(results({ findings: findings.slice(1), selectedId: 'f8000', fixedLayerName: 'Layer f0' }), detail('f8000'))

    expect(focused()?.textContent).toContain('Layer f8000')
    expect(wrapper.findAll('[data-testid="finding-row"]').length).toBeLessThan(40)
  })

  it('moves to the panel when nothing is left', async () => {
    const { post, find, click } = await openPanel(results(), detail('a'))
    await click('apply-button')
    await post(results({ findings: [], fixedLayerName: 'Layer a' }))

    expect(focused()).toBe(find('panel').element)
  })

  it('stays on the button when the fix fails and can be tried again', async () => {
    const { post, find, click } = await openPanel(results(), detail('a'))
    await click('apply-button')
    await post(detail('a', { problem: 'font' }))

    expect(find('apply-button').text()).toBe('Try again')
    expect(focused()).toBe(find('apply-button').element)
  })

  it('moves to the finding when no token can be applied, and choosing it again clears the message', async () => {
    const { wrapper, sent, post, find, click } = await openPanel(results(), detail('a'))
    await click('apply-button')
    await post(detail('a', { problem: 'opacity' }))
    expect(find('apply-button').exists()).toBe(false)
    expect(focused()?.textContent).toContain('Layer a')
    await click('finding-row')
    await post(detail('a'))

    expect(sent.at(-1)).toEqual({ type: 'select', findingId: 'a' })
    expect(wrapper.text()).not.toContain('Nothing was changed')
    expect(find('apply-button').exists()).toBe(true)
  })

  it('does not leave a menu that was opened meanwhile', async () => {
    const { post, find, click } = await openPanel(results(), detail('a'))
    await click('apply-button')
    await click('scope-button')
    await post(results({ findings: withoutA, fixedLayerName: 'Layer a' }), detail('b'))

    expect(focused()).toBe(find('scope-page').element)
  })
})

describe('results that nobody asked for', () => {
  it('move the focus to the finding that is now selected when its control is gone', async () => {
    const { wrapper, post } = await openPanel(results(), detail('a'))
    wrapper.find<HTMLElement>('[data-testid="suggestion"]').element.focus()
    await post(results({ findings: withoutA, selectedId: 'b' }), detail('b'))

    expect(focused()?.textContent).toContain('Layer b')
  })

  it('do not take the focus when the panel does not have it', async () => {
    const { wrapper, post } = await openPanel(results(), detail('a'))
    wrapper.find<HTMLElement>('[data-testid="suggestion"]').element.focus()
    vi.spyOn(document, 'hasFocus').mockReturnValue(false)
    await post(results({ findings: withoutA, selectedId: 'b' }), detail('b'))

    expect(focused()).toBe(document.body)
  })

  it('leave the focus where it is', async () => {
    const { post, find } = await openPanel(results({ findings: withoutA }), detail('b'))
    find('check-again-button').element.focus()
    await post(results({ selectedId: 'b' }), detail('b'))

    expect(focused()).toBe(find('check-again-button').element)
  })

  it('leave the collections on screen', async () => {
    const { post, find, click } = await openPanel(results(), detail('a'))
    await click('collections-button')
    await post(results({ findings: withoutA }), detail('b'))

    expect(focused()).toBe(find('collections-back-button').element)
  })
})

describe('a colour from a style', () => {
  const style = { name: 'Brand/Green' }

  it.each([
    ['names it and says what Apply does', {}, { style }, 'Uses the style Brand/Green. Apply replaces it on this layer.'],
    ['says when only some words change', { words: 'Pay' }, { style }, 'Uses the style Brand/Green. Apply replaces it for these words.'],
    ['works without a name', {}, { style: { name: null } }, 'Uses a colour style. Apply replaces it on this layer.'],
    ['does not mention Apply when there is nothing to apply', {}, { style, suggestions: [] }, 'Uses the style Brand/Green.'],
  ])('%s', async (_case, finding, changes, text) => {
    const { find } = await openPanel(results({ findings: [makeFinding('a', finding)] }), detail('a', changes))

    expect(find('style-note').text()).toBe(text)
  })

  it('keeps a right-to-left name apart from the sentence', async () => {
    const { find } = await openPanel(results(), detail('a', { style: { name: 'أخضر' } }))

    expect(find('style-note').find('bdi').text()).toBe('أخضر')
  })

  it('shows no note for a colour without one', async () => {
    const { find } = await openPanel(results(), detail('a'))

    expect(find('style-note').exists()).toBe(false)
  })
})

describe('the collections', () => {
  it('give the focus back to the button that opened them', async () => {
    const { find, click } = await openPanel(results(), detail('a'))
    for (const opener of ['collections-button', 'unclassified-link']) {
      await click(opener)
      await click('collections-back-button')
      expect(focused()).toBe(find(opener).element)
    }
  })

  it('give the focus to the collections button when the link is gone', async () => {
    const { post, find, click } = await openPanel(results(), detail('a'))
    await click('unclassified-link')
    await post(results({ unknownTokens: [] }), detail('a'))
    await click('collections-back-button')

    expect(focused()).toBe(find('collections-button').element)
  })
})

describe('messages to the plugin', () => {
  it('send the chosen suggestion only with Apply', async () => {
    const { wrapper, sent, click } = await openPanel(results(), detail('a'))
    await wrapper.findAll('[data-testid="suggestion"]')[1]?.trigger('click')
    expect(sent).toEqual([])
    await click('apply-button')

    expect(sent).toEqual([{ type: 'apply', findingId: 'a', tokenId: 'text/link' }])
  })

  it('remove a deleted layer from the list', async () => {
    const { sent, click } = await openPanel(results(), detail('a', { problem: 'deleted', suggestions: [] }))
    await click('remove-button')

    expect(sent).toEqual([{ type: 'remove', findingId: 'a' }])
  })

  it('check, cancel and check again', async () => {
    const { sent, post, click } = await openPanel({ type: 'ready', pageName: 'Checkout', selectedLayers: 0 })
    await click('check-button')
    await post({ type: 'progress', scope: { kind: 'page', name: 'Checkout' }, checked: 0, total: 0 })
    await click('cancel-button')
    await post(results(), detail('a'))
    await click('check-again-button')
    await click('scope-button')
    await click('scope-page')

    expect(sent).toEqual([
      { type: 'check', scope: 'current' },
      { type: 'cancel' },
      { type: 'check', scope: 'current' },
      { type: 'check', scope: 'page' },
    ])
  })
})

describe('the fixed layer', () => {
  it('is named until the next action', async () => {
    const { find, click } = await openPanel(results({ fixedLayerName: 'Pay button' }), detail('a'))
    expect(find('unclassified-link').exists()).toBe(false)
    await click('finding-row')

    expect(find('unclassified-link').exists()).toBe(true)
  })
})
