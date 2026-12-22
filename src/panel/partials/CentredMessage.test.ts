import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CentredMessage from './CentredMessage.vue'

describe('CentredMessage', () => {
  it('shows the title, then its content', () => {
    expect(mount(CentredMessage, { props: { title: 'Title' }, slots: { default: '<p>Content</p>' } }).text()).toBe('TitleContent')
  })
})
