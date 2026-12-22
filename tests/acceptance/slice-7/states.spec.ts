import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { FindingDetail, PluginMessage } from '../../../src/messages'
import * as sample from '../slice-4/checkout'
import { openPanel } from '../slice-4/panel'

function bannerWith(detail: Partial<FindingDetail>): PluginMessage[] {
  return [
    sample.results({ selectedId: sample.banner.id }),
    { type: 'detail', detail: { findingId: sample.banner.id, suggestions: [], problem: null, ...detail } },
  ]
}

const nothing = { owner: null, closest: null }

const states = [
  {
    name: '7 No matching token',
    detail: { gap: nothing },
    title: 'No role token has this colour',
    text: "Choose one yourself in Figma's Fill panel, or add a token for it and check again.",
  },
  {
    name: '23 Searching libraries',
    detail: { librarySearch: 'running' },
    title: 'Searching libraries',
    text: 'No token in this file has this colour. Looking in the libraries added to it, which can take a few seconds the first time.',
  },
  {
    name: '24 Some libraries failed',
    detail: { librarySearch: 'failed', gap: nothing },
    title: 'No role token has this colour',
    text: "add a token for it and check again. Some libraries couldn't be searched. Check again to retry.",
  },
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const { name, detail, title, text } of states) {
    test(`${name}, ${theme}`, async ({ page }) => {
      const panel = await openPanel(page, theme)
      await panel.post(...bannerWith(detail))

      await expect(panel.get('suggestions')).toContainText(title)
      await expect(panel.get('suggestions')).toContainText(text, { useInnerText: true })
      await expect(panel.get('suggestions')).not.toContainText("weren't searched")
      await expect(panel.get('apply-button')).toHaveCount(0)
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([])
    })
  }
}

test('the answer replaces the searching message, ready to apply', async ({ page }) => {
  const panel = await openPanel(page)
  await panel.post(...bannerWith({ librarySearch: 'running' }))
  await expect(panel.get('suggestions')).toContainText('Searching libraries')
  await panel.post(sample.detail(sample.banner.id, sample.errorSuggestions))

  await expect(panel.get('suggestions')).not.toContainText('Searching libraries')
  await expect(panel.get('suggestion')).toHaveCount(1)
  await expect(panel.get('apply-button')).toHaveText('Apply')
})

test('collections found by the search join Token collections', async ({ page }) => {
  const panel = await openPanel(page)
  const found = { key: 'brand', name: 'Theme (Brand kit)', choice: 'auto', base: 0, role: 12, unknown: 0 } as const
  await panel.post(...bannerWith({ gap: nothing }), { type: 'collections', collections: [...sample.collections, found] })
  await panel.get('collections-button').click()

  await expect(panel.frame.getByText('Theme (Brand kit)')).toBeVisible()
})

test('the manifest asks for the library permission and still allows no network', async () => {
  const manifest: unknown = JSON.parse(await readFile(new URL('../../../manifest.json', import.meta.url), 'utf8'))

  expect(manifest).toMatchObject({ permissions: ['teamlibrary'], networkAccess: { allowedDomains: ['none'] } })
})
