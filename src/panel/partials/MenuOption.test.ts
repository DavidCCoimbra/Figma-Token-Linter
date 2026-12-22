import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { MenuItem } from '../menuItem'
import MenuOption from './MenuOption.vue'

const mountOption = (changes: Partial<MenuItem<string>> = {}, isChecked = false) =>
  mount(MenuOption, { props: { item: { value: 'base', label: 'Base', testId: 'choice-base', ...changes }, isChecked } })

describe('MenuOption', () => {
  it('is a menu choice that only the arrows reach', () => {
    const wrapper = mountOption()

    expect(wrapper.text()).toBe('Base')
    expect(wrapper.attributes()).toMatchObject({
      role: 'menuitemradio',
      tabindex: '-1',
      'aria-checked': 'false',
      'data-testid': 'choice-base',
    })
    expect(wrapper.find('[data-icon="check"]').exists()).toBe(false)
  })

  it('marks the current choice', () => {
    const wrapper = mountOption({}, true)

    expect(wrapper.attributes('aria-checked')).toBe('true')
    expect(wrapper.find('[data-icon="check"]').exists()).toBe(true)
  })

  it('says when it is unavailable', () => {
    expect(mountOption({ isDisabled: true }).attributes('aria-disabled')).toBe('true')
    expect(mountOption().attributes('aria-disabled')).toBeUndefined()
  })

  it('says when it was clicked', async () => {
    const wrapper = mountOption()
    await wrapper.trigger('click')

    expect(wrapper.emitted('click:option')).toHaveLength(1)
  })
})
