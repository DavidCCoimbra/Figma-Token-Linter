import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CheckingView from './CheckingView.vue'

const props = { scope: { kind: 'selection', layers: 3 }, checked: 620, total: 1480 } as const

describe('CheckingView', () => {
  it('shows what is checked and how far it is', () => {
    const wrapper = mount(CheckingView, { props })

    expect(wrapper.text()).toContain('Checking 3 selected layers')
    expect(wrapper.text()).toContain('620 of 1,480 layers')
    expect(wrapper.get('[data-testid="progress"]').attributes()).toMatchObject({ value: '620', max: '1480' })
  })

  it('can be cancelled', async () => {
    const wrapper = mount(CheckingView, { props })
    await wrapper.get('[data-testid="cancel-button"]').trigger('click')

    expect(wrapper.emitted('click:cancel')).toHaveLength(1)
  })
})
