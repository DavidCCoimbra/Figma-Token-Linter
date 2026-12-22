import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import NothingToFix from './NothingToFix.vue'

describe('NothingToFix', () => {
  it('says how many layers were checked', () => {
    expect(mount(NothingToFix, { props: { scope: { kind: 'page', name: 'Checkout' }, checkedLayers: 1 } }).text()).toContain('Checked 1 layer.')
  })

  it('does not call it a clean result when the checked layers were deleted', () => {
    const text = mount(NothingToFix, { props: { scope: { kind: 'selection', layers: 0 }, checkedLayers: 0 } }).text()

    expect(text).toContain('The checked layers are gone')
    expect(text).not.toContain('No colours to fix')
  })
})
