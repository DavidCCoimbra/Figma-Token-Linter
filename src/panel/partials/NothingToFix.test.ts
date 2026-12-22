import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import NothingToFix from './NothingToFix.vue'

describe('NothingToFix', () => {
  it('says how many layers were checked', () => {
    expect(mount(NothingToFix, { props: { checkedLayers: 1 } }).text()).toContain('Checked 1 layer.')
  })
})
