import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { makeFinding } from '../../../tests/panelSamples'
import type { Finding } from '../../messages'
import FindingRow from './FindingRow.vue'

const mountRow = (changes: Partial<Finding> = {}, state = { isSelected: false, isTabStop: false }) =>
  mount(FindingRow, { props: { finding: makeFinding('a', changes), ...state } }).get('[data-testid="finding-row"]')

describe('FindingRow', () => {
  it('names the layer, the property and the token', () => {
    expect(mountRow({ property: 'stroke' }).text()).toBe('Layer aStrokegreen/600')
  })

  it('quotes the words of mixed text, and shows the hex of a raw colour', () => {
    expect(mountRow({ words: ' 5 pm', tokenName: null, hex: '1B1E25' }).text()).toBe('Layer a“5 pm”1B1E25')
  })

  it('lets the layer name set its own direction', () => {
    expect(mountRow({ layerName: 'שם השכבה' }).get('[title="שם השכבה"]').attributes('dir')).toBe('auto')
  })

  it('marks the selected finding and the tab stop', () => {
    expect(mountRow({}, { isSelected: true, isTabStop: true }).attributes()).toMatchObject({ 'aria-current': 'true', tabindex: '0' })
    expect(mountRow().attributes()).toMatchObject({ 'aria-current': 'false', tabindex: '-1' })
  })

  it('says which finding was clicked', async () => {
    const wrapper = mount(FindingRow, { props: { finding: makeFinding('a'), isSelected: false, isTabStop: true } })
    await wrapper.get('[data-testid="finding-row"]').trigger('click')

    expect(wrapper.emitted('click:finding')).toEqual([['a']])
  })
})
