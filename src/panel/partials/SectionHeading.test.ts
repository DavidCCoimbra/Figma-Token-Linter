import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SectionHeading from './SectionHeading.vue'

describe('SectionHeading', () => {
  it('shows the title and the count', () => {
    expect(mount(SectionHeading, { props: { title: 'Raw colours', count: 1200 } }).text()).toBe('Raw colours1,200')
  })
})
