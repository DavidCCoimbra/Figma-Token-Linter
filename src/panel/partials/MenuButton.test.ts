import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import MenuButton from './MenuButton.vue'

const items = [
  { value: 'auto', label: 'Auto', testId: 'auto' },
  { value: 'base', label: 'Base', testId: 'base', isDisabled: true },
  { value: 'role', label: 'Role', testId: 'role' },
]

async function openMenu(value = 'role') {
  const wrapper = mount(MenuButton, {
    props: { label: 'Role', hint: 'Kind of tokens', items, value, variant: 'dropdown', testId: 'trigger' },
    attachTo: document.body,
  })
  const get = (testId: string) => wrapper.get(`[data-testid="${testId}"]`)
  await get('trigger').trigger('click')
  await nextTick()
  return { wrapper, get, isOpen: () => wrapper.find('[data-testid="menu"]').exists() }
}

const focused = () => document.activeElement?.getAttribute('data-testid')

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('MenuButton', () => {
  it('opens with the focus on the current item', async () => {
    const { get } = await openMenu()

    expect(focused()).toBe('role')
    expect(get('role').attributes('aria-checked')).toBe('true')
    expect(get('trigger').attributes('aria-expanded')).toBe('true')
  })

  it('moves with the arrows, past an unavailable item, without choosing', async () => {
    const { wrapper, get } = await openMenu()
    await get('role').trigger('keydown', { key: 'ArrowUp' })
    expect(focused()).toBe('auto')
    await get('auto').trigger('keydown', { key: 'ArrowDown' })

    expect(focused()).toBe('role')
    expect(wrapper.emitted('click:item')).toBeUndefined()
  })

  it('sends the choice, closes, and gives the focus back', async () => {
    const { wrapper, get, isOpen } = await openMenu()
    await get('auto').trigger('click')

    expect(wrapper.emitted('click:item')).toEqual([['auto']])
    expect([isOpen(), focused()]).toEqual([false, 'trigger'])
  })

  it.each(['Escape', 'Tab'])('closes on %s without a choice', async (key) => {
    const { wrapper, get, isOpen } = await openMenu()
    await get('role').trigger('keydown', { key })

    expect([isOpen(), focused()]).toEqual([false, 'trigger'])
    expect(wrapper.emitted('click:item')).toBeUndefined()
  })

  it('ignores a click on an unavailable item', async () => {
    const { wrapper, get, isOpen } = await openMenu()
    await get('base').trigger('click')

    expect(isOpen()).toBe(true)
    expect(wrapper.emitted('click:item')).toBeUndefined()
  })

  it('keeps the focus when the focused item becomes unavailable', async () => {
    const { wrapper, get, isOpen } = await openMenu()
    await wrapper.setProps({ items: items.map((item) => ({ ...item, isDisabled: item.value !== 'auto' })) })
    expect(focused()).toBe('role')
    await get('role').trigger('keydown', { key: 'Escape' })

    expect([isOpen(), focused()]).toEqual([false, 'trigger'])
  })

  it('closes on a press outside, not on one inside', async () => {
    const { get, isOpen } = await openMenu()
    await get('role').trigger('pointerdown')
    expect(isOpen()).toBe(true)
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await nextTick()

    expect(isOpen()).toBe(false)
  })

  it('opens upwards when there is no room below', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, window.innerHeight - 20, 88, 24))
    const { get } = await openMenu()
    await nextTick()

    expect(get('menu').classes()).toContain('upwards')
  })
})
