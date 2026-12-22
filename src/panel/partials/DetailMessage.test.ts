import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DetailMessage from './DetailMessage.vue'

const props = { title: 'Title', text: 'Text' }

describe('DetailMessage', () => {
  it('announces an error, but not a notice', () => {
    expect(mount(DetailMessage, { props }).attributes('role')).toBeUndefined()
    const error = mount(DetailMessage, { props: { ...props, variant: 'error' } })

    expect(error.attributes('role')).toBe('alert')
    expect(error.text()).toBe('TitleText')
  })
})
