import { expect, test } from '@playwright/test'
import * as sample from './checkout'
import { openPanel } from './panel'

test.describe('11 keyboard', () => {
  test('checks, chooses and applies without a mouse', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(sample.ready())
    await panel.tabTo(panel.get('check-button'))
    await page.keyboard.press('Enter')
    await expect.poll(panel.sent).toContainEqual({ type: 'check', scope: 'current' })

    await panel.post(...sample.findingsOnScreen)
    await panel.tabTo(panel.row('Pay button'))
    await panel.clearSent()
    await page.keyboard.press('ArrowDown')
    await expect(panel.row('Help link')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowUp')
    await expect(panel.row('Help link')).toBeFocused()
    expect(await panel.sent()).toEqual([])
    await page.keyboard.press('Enter')
    await expect.poll(panel.sent).toEqual([{ type: 'select', findingId: sample.help.id }])

    await panel.post(sample.detail(sample.help.id, sample.helpSuggestions))
    const second = panel.get('suggestion').filter({ hasText: 'action/primary' })
    await panel.tabTo(panel.get('suggestion').filter({ hasText: 'text/link' }))
    await panel.clearSent()
    await page.keyboard.press('ArrowDown')
    await expect(second).toBeFocused()
    await page.keyboard.press('Enter')
    expect(await panel.sent()).toEqual([])
    await panel.tabTo(panel.get('apply-button'))
    await page.keyboard.press('Enter')
    await expect.poll(panel.sent).toEqual([{ type: 'apply', findingId: sample.help.id, tokenId: 'action/primary' }])

    await panel.post(
      sample.results({
        findings: sample.allFindings.filter(({ id }) => id !== sample.help.id),
        selectedId: sample.error.id,
        fixedLayerName: 'Help link',
      }),
      sample.detail(sample.error.id, sample.errorSuggestions),
    )
    await expect(panel.row('Error message')).toBeFocused()
  })
})

test.describe('8 undo shortcut', () => {
  test('asks Figma to undo, except in a text field', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(...sample.findingsOnScreen)
    await panel.get('apply-button').focus()
    await panel.clearSent()
    await page.keyboard.press('Meta+z')
    await expect.poll(panel.sent).toEqual([{ type: 'undo' }])
    await page.keyboard.press('Control+z')
    await expect.poll(panel.sent).toEqual([{ type: 'undo' }, { type: 'undo' }])

    await panel.frame.locator('body').evaluate((body) => {
      const field = document.createElement('input')
      field.dataset.testid = 'text-field'
      body.append(field)
      field.focus()
    })
    await page.keyboard.press('Meta+z')
    await page.keyboard.press('Control+z')
    await panel.get('apply-button').focus()
    await page.keyboard.press('Meta+z')
    await expect.poll(panel.sent).toEqual([{ type: 'undo' }, { type: 'undo' }, { type: 'undo' }])
  })
})

test.describe('11 scope menu', () => {
  test('follows the selection in Figma and starts a check', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(sample.ready(), ...sample.findingsOnScreen)
    await panel.get('scope-button').click()
    await expect(panel.get('scope-selection')).toBeDisabled()
    await panel.post({ type: 'selection', selectedLayers: 3 })
    await expect(panel.get('scope-selection')).toBeEnabled()
    await expect(panel.get('scope-selection')).toContainText('3 layers')
    await panel.clearSent()
    await panel.get('scope-selection').click()

    await expect.poll(panel.sent).toEqual([{ type: 'check', scope: 'selection' }])
  })
})

test.describe('11 resize', () => {
  test('gives the extra height to the findings list', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(...sample.findingsOnScreen)
    const height = async (testId: string) => (await panel.get(testId).boundingBox())?.height ?? 0
    const [list, suggestions] = [await height('findings-list'), await height('suggestions')]
    const handle = await panel.get('resize-handle').boundingBox()
    if (!handle) throw new Error('No resize handle')
    const x = handle.x + handle.width / 2
    const y = handle.y + handle.height / 2
    await panel.clearSent()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 50)
    await page.mouse.move(x, y + 100)
    await page.mouse.up()

    await expect.poll(async () => (await panel.sent()).at(-1)).toEqual({ type: 'resize', height: 700 })
    await expect.poll(() => height('findings-list')).toBeCloseTo(list + 100, 0)
    expect(await height('suggestions')).toBeCloseTo(suggestions, 0)
  })
})

test.describe('5 collection choice', () => {
  test('sends the choice for the collection it belongs to', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(...sample.findingsOnScreen)
    await panel.get('unclassified-link').click()
    await panel.get('collection-choice').nth(2).click()
    await panel.clearSent()
    await panel.get('choice-base').click()

    await expect.poll(panel.sent).toEqual([{ type: 'choose', collectionKey: 'legacy', choice: 'base' }])
  })
})
