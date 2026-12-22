import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { FindingDetail, PluginMessage } from '../../../src/messages'
import * as sample from '../slice-4/checkout'
import { openPanel } from '../slice-4/panel'

const closest = { tokenId: 'surface/notice', name: 'surface/notice', hex: 'FFF4D9', reason: 'FFF4D9 instead of FFF3D6' }

function bannerWith(gap: FindingDetail['gap']): PluginMessage[] {
  return [
    sample.results({ selectedId: sample.banner.id }),
    { type: 'detail', detail: { findingId: sample.banner.id, suggestions: [], problem: null, gap } },
  ]
}

const states = [
  {
    name: '7 No matching token',
    gap: { owner: null, closest: null },
    text: "Choose one yourself in Figma's Fill panel, or add a token for it and check again. Library tokens that these layers don't use weren't searched.",
  },
  {
    name: '18 Only a base token has it',
    gap: { owner: { name: 'amber/100', kind: 'base', collectionName: 'Palette' }, closest: null },
    text: "amber/100 has it, but it's a base token. Add a role token that points to it, then check again. Library tokens that these layers don't use weren't searched.",
  },
  {
    name: '19 A token not classified has it',
    gap: { owner: { name: 'highlight', kind: 'unknown', collectionName: 'Legacy' }, closest: null },
    text: "highlight in Legacy has it, but isn't classified. If Legacy holds role tokens, set it to Role in Token collections.",
  },
  {
    name: '20 A close token',
    gap: { owner: null, closest },
    text: 'surface/notice is very close, but applying it changes the colour. Select it to use it anyway.',
  },
  {
    name: '22 A base token and a close token',
    gap: { owner: { name: 'amber/100', kind: 'base', collectionName: 'Palette' }, closest },
    text: "amber/100 has it, but it's a base token. surface/notice is very close, but applying it changes the colour. Select it to use it anyway.",
  },
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const { name, gap, text } of states) {
    test(`${name}, ${theme}`, async ({ page }) => {
      const panel = await openPanel(page, theme)
      await panel.post(...bannerWith(gap))

      await expect(panel.get('suggestions')).toContainText('No role token has this colour')
      await expect(panel.get('suggestions')).toContainText(text, { useInnerText: true })
      await expect(panel.get('suggestion')).toHaveCount(gap.closest ? 1 : 0)
      await expect(panel.get('apply-button')).toHaveCount(0)
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([])
    })
  }
}

test('21 A close token, chosen: Apply appears only after the designer picks it', async ({ page }) => {
  const panel = await openPanel(page)
  await panel.post(...bannerWith({ owner: null, closest }))
  await expect(panel.get('suggestion')).toHaveAttribute('aria-pressed', 'false')
  await expect(panel.get('suggestion')).toContainText('FFF4D9 instead of FFF3D6')

  await panel.tabTo(panel.get('suggestion'))
  await page.keyboard.press('Enter')
  await expect(panel.get('suggestion')).toHaveAttribute('aria-pressed', 'true')
  await panel.clearSent()
  await panel.get('apply-button').click()

  await expect.poll(panel.sent).toEqual([{ type: 'apply', findingId: sample.banner.id, tokenId: 'surface/notice' }])
})

test('22 with a token not classified', async ({ page }) => {
  const panel = await openPanel(page)
  await panel.post(...bannerWith({ owner: { name: 'highlight', kind: 'unknown', collectionName: 'Legacy' }, closest }))

  await expect(panel.get('suggestions')).toContainText(
    "highlight in Legacy has it, but isn't classified. surface/notice is very close, but applying it changes the colour. Select it to use it anyway.",
    { useInnerText: true },
  )
})

test('a close token is not chosen again after Apply and undo', async ({ page }) => {
  const panel = await openPanel(page)
  const shown = bannerWith({ owner: null, closest })
  await panel.post(...shown)
  await panel.get('suggestion').click()
  await panel.get('apply-button').click()
  await panel.post(sample.results({ findings: [], selectedId: null, fixedLayerName: 'Promo banner' }), ...shown)

  await expect(panel.get('suggestion')).toHaveAttribute('aria-pressed', 'false')
  await expect(panel.get('apply-button')).toHaveCount(0)
})

test('a failed fix keeps the choice and offers to try again', async ({ page }) => {
  const panel = await openPanel(page)
  await panel.post(...bannerWith({ owner: null, closest }))
  await panel.get('suggestion').click()
  await panel.get('apply-button').click()
  await panel.post({
    type: 'detail',
    detail: { findingId: sample.banner.id, suggestions: [], problem: 'refused', gap: { owner: null, closest } },
  })

  await expect(panel.get('suggestion')).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.get('apply-button')).toHaveText('Try again')
})

test('a close token on a colour from a style says what Apply replaces', async ({ page }) => {
  const panel = await openPanel(page)
  await panel.post(sample.results({ selectedId: sample.banner.id }), {
    type: 'detail',
    detail: { findingId: sample.banner.id, suggestions: [], problem: null, style: { name: 'Notice' }, gap: { owner: null, closest } },
  })

  await expect(panel.get('style-note')).toHaveText('Uses the style Notice. Apply replaces it on this layer.', { useInnerText: true })
})

test('a long token name wraps inside the panel', async ({ page }) => {
  const panel = await openPanel(page)
  const name = `surface/${'notice'.repeat(20)}`
  await panel.post(...bannerWith({ owner: { name, kind: 'base', collectionName: 'Palette' }, closest: null }))
  await expect(panel.get('suggestions')).toContainText(name)

  expect(await panel.get('suggestions').evaluate((body) => body.scrollWidth <= body.clientWidth)).toBe(true)
})
