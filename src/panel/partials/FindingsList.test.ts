import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubLayout } from '../../../tests/panelLayout'
import { makeFinding, makeManyFindings } from '../../../tests/panelSamples'
import type { Finding } from '../../messages'
import FindingsList from './FindingsList.vue'

async function mountList(findings: readonly Finding[], selectedId = findings[0]?.id ?? null) {
  const wrapper = mount(FindingsList, { props: { findings, selectedId }, attachTo: document.body })
  await flushPromises()
  const rows = () => wrapper.findAll<HTMLElement>('[data-testid="finding-row"]')
  const row = (name: string) => rows().find((candidate) => candidate.text().startsWith(`Layer ${name}Fill`))
  const press = async (key: string) => {
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    await flushPromises()
  }
  const focus = (name: string) => {
    row(name)?.element.focus()
  }
  return { wrapper, rows, row, press, focus, scroller: wrapper.get('[data-testid="findings-list"]') }
}

const focused = () => document.activeElement?.textContent

beforeEach(() => {
  stubLayout()
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('FindingsList', () => {
  it('lists each kind under its heading and passes clicks on', async () => {
    const { wrapper, row } = await mountList([makeFinding('a'), makeFinding('b', { kind: 'raw' })])
    await row('b')?.trigger('click')

    expect(wrapper.text()).toMatch(/^Base tokens1.*Raw colours1/)
    expect(wrapper.emitted('click:finding')).toEqual([['b']])
  })

  it('moves the focus with the arrows, across headings, without selecting', async () => {
    const { wrapper, press, focus } = await mountList([makeFinding('a'), makeFinding('b', { kind: 'raw' })])
    focus('a')
    await press('ArrowDown')
    expect(focused()).toContain('Layer b')
    await press('ArrowUp')

    expect(focused()).toContain('Layer a')
    expect(wrapper.emitted('click:finding')).toBeUndefined()
  })

  it('moves the focus to the selected row when the focused one leaves the list', async () => {
    const findings = [makeFinding('a'), makeFinding('b'), makeFinding('c')]
    const { wrapper, focus } = await mountList(findings)
    focus('b')
    await wrapper.setProps({ findings: findings.filter(({ id }) => id !== 'b'), selectedId: 'c' })
    await flushPromises()

    expect(focused()).toContain('Layer c')
  })

  it('leaves the focus alone when the selection changes from elsewhere', async () => {
    const { wrapper } = await mountList([makeFinding('a'), makeFinding('b')])
    await wrapper.setProps({ selectedId: 'b' })
    await flushPromises()

    expect(document.activeElement).toBe(document.body)
  })
})

describe('FindingsList with 10,000 findings', () => {
  const findings = makeManyFindings(10_000)

  it('draws only the rows in view, wherever it is scrolled', async () => {
    const { rows, row, scroller } = await mountList(findings)
    expect(rows().length).toBeGreaterThanOrEqual(9)
    expect(rows().length).toBeLessThan(30)

    scroller.element.scrollTop = 4000 * 28
    await scroller.trigger('scroll')
    await flushPromises()

    expect(row('f4001')).toBeDefined()
    expect(rows().length).toBeLessThan(30)
  })

  it('reaches a row that was off screen with the keyboard, and goes on from there', async () => {
    const { rows, press, focus, scroller } = await mountList(findings)
    focus('f0')
    await press('End')
    expect(focused()).toContain('Layer f9999')
    expect(scroller.element.scrollTop).toBeGreaterThan(9000 * 28)
    await press('ArrowUp')
    expect(focused()).toContain('Layer f9998')
    await press('Home')
    for (let step = 0; step < 40; step++) await press('ArrowDown')

    expect(focused()).toContain('Layer f40')
    expect(rows().length).toBeLessThan(30)
  })

  it('keeps the focused row while it is scrolled out of view', async () => {
    const { focus, scroller } = await mountList(findings)
    focus('f0')
    scroller.element.scrollTop = 4000 * 28
    await scroller.trigger('scroll')
    await flushPromises()

    expect(focused()).toContain('Layer f0')
  })

  it('focuses a selected row that was off screen', async () => {
    const { wrapper, rows, scroller } = await mountList(findings)
    await wrapper.setProps({ findings: findings.slice(1), selectedId: 'f7000' })
    await wrapper.vm.focusSelected()

    expect(focused()).toContain('Layer f7000')
    expect(scroller.element.scrollTop).toBeGreaterThan(6900 * 28)
    expect(rows().length).toBeLessThan(40)
  })
})
