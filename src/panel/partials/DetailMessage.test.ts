import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DetailMessage from './DetailMessage.vue'

const props = { title: 'Title' }
const slots = { default: 'Text' }

describe('DetailMessage', () => {
  it('announces an error, but not a notice', () => {
    expect(mount(DetailMessage, { props, slots }).attributes('role')).toBeUndefined()
    const error = mount(DetailMessage, { props: { ...props, variant: 'error' }, slots })

    expect(error.attributes('role')).toBe('alert')
    expect(error.text()).toBe('TitleText')
  })
})
