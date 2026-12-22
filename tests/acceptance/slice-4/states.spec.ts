import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { PluginMessage } from '../../../src/messages'
import * as sample from './checkout'
import { openPanel, type Panel, type Theme } from './panel'

interface PanelState {
  name: string
  messages: readonly PluginMessage[]
  open?: (panel: Panel) => Promise<void>
  texts: readonly string[]
  actions: readonly string[]
  absent?: readonly string[]
}

const rawTexts = ['Raw colours', 'Order total', '1B1E25', 'Delivery note', '“Leave by”', '6B7280', '“5 pm”', 'Divider', 'Stroke', 'DDE0E7', 'Promo banner', 'FFF3D6']
const listTexts = ['Checkout', '8 findings', 'Base tokens', 'Pay button', 'green/600', 'Help link', 'Error message', 'red/600', ...rawTexts]
const suggestionTexts = ['action/primary', 'Points to green/600, meant for fills', 'text/link', 'Points to green/600, but meant for text', 'surface/success', 'Same colour on this layer']
const collectionTexts = ['Token collections', 'Base tokens name a colour. Role tokens say what it is for.', 'Auto decides token by token; choose Base or Role to decide for a whole collection.', 'Findings update straight away.', 'Palette', '24 base', 'Theme', '18 role', 'Legacy']
const listActions = ['scope-button', 'check-again-button', 'collections-button']

const openCollections = async (panel: Panel) => {
  await panel.get('collections-button').click()
}

const states: PanelState[] = [
  {
    name: '1 Ready',
    messages: [sample.ready()],
    texts: ['Check colours for tokens', 'Nothing is selected, so this checks the whole page. Nothing changes until you apply a fix.', 'Check page'],
    actions: ['check-button'],
  },
  {
    name: '2 Ready, layers selected',
    messages: [sample.ready(3)],
    texts: ['Check colours for tokens', 'Checks the 3 layers you selected and everything inside them. Nothing changes until you apply a fix.', 'Check selection'],
    actions: ['check-button'],
  },
  {
    name: '3 Checking',
    messages: [sample.ready(), { type: 'progress', scope: sample.checkout.scope, checked: 620, total: 1480 }],
    texts: ['Checking Checkout', '620 of 1,480 layers', 'Cancel'],
    actions: ['cancel-button'],
  },
  {
    name: '4 Findings',
    messages: sample.findingsOnScreen,
    texts: [...listTexts, 'Fill, now green/600', ...suggestionTexts, '2 not classified', 'Apply'],
    actions: [...listActions, 'unclassified-link', 'apply-button'],
  },
  {
    name: '5 Findings, scope menu',
    messages: [sample.ready(1), ...sample.findingsOnScreen],
    open: (panel) => panel.get('scope-button').click(),
    texts: ['This page', 'Current selection, 1 layer'],
    actions: ['scope-page', 'scope-selection'],
  },
  {
    name: '6 After a fix',
    messages: [
      sample.results({ findings: sample.allFindings.slice(1), selectedId: sample.help.id, fixedLayerName: 'Pay button' }),
      sample.detail(sample.help.id, sample.helpSuggestions),
    ],
    texts: ['7 findings', 'Text, now green/600', 'Points to green/600, meant for text', 'Points to green/600, but meant for fills', 'Fixed Pay button', 'Apply'],
    actions: [...listActions, 'apply-button'],
    absent: ['2 not classified'],
  },
  {
    name: '7 No matching token',
    messages: [sample.results({ selectedId: sample.banner.id }), sample.detail(sample.banner.id, [])],
    texts: [...listTexts, 'Fill, now FFF3D6', 'No role token has this colour', "Choose one yourself in Figma's Fill panel, or add a token for it and check again.", '2 not classified'],
    actions: listActions,
  },
  {
    name: '8 Layer deleted',
    messages: [sample.results({ selectedId: sample.help.id }), sample.detail(sample.help.id, [], 'deleted')],
    texts: ['Text, was green/600', 'This layer was deleted', 'It was removed after the check, so there is nothing to fix.', 'Remove from list'],
    actions: ['remove-button'],
  },
  {
    name: '9 Fix failed',
    messages: [sample.results({ selectedId: sample.error.id }), sample.detail(sample.error.id, sample.errorSuggestions, 'font')],
    texts: ['Text, now red/600', 'text/danger', 'Points to red/600, meant for text', 'Nothing was changed', "Figma couldn't load this layer's font. Install or replace the font, then try again.", 'Try again'],
    actions: ['apply-button'],
  },
  {
    name: '10 No findings',
    messages: [sample.results({ findings: [], selectedId: null })],
    texts: ['Checkout', 'No findings', 'No colours to fix', 'Checked 1,480 layers.', '2 not classified'],
    actions: [...listActions, 'unclassified-link'],
  },
  {
    name: '11 No colour tokens',
    messages: [
      sample.results({ findings: sample.rawFindings, selectedId: sample.total.id, collections: [], unknownTokens: [] }),
      sample.detail(sample.total.id, []),
    ],
    texts: ['5 findings', ...rawTexts, 'Text, now 1B1E25', 'No colour tokens to suggest', "The plugin can't find any colour variables in this file or its libraries. Add some, then check again."],
    actions: ['check-again-button'],
    absent: ['Base tokens', 'not classified'],
  },
  {
    name: '12 Token collections',
    messages: sample.findingsOnScreen,
    open: openCollections,
    texts: [...collectionTexts, '3 base, 1 role, 2 not classified', 'Not classified', 'highlight', 'brandAlt'],
    actions: ['collections-back-button'],
  },
  {
    name: '13 Token collections, menu',
    messages: sample.findingsOnScreen,
    open: async (panel) => {
      await openCollections(panel)
      await panel.get('collection-choice').nth(2).click()
    },
    texts: ['Auto', 'Base', 'Role'],
    actions: ['choice-auto', 'choice-base', 'choice-role'],
  },
  {
    name: '14 Token collections, set by hand',
    messages: [
      sample.results({
        collections: sample.collections.map((collection) =>
          collection.key === 'legacy' ? { ...collection, choice: 'base', base: 6, role: 0, unknown: 0 } : collection,
        ),
        unknownTokens: [],
      }),
      sample.detail(sample.pay.id, sample.paySuggestions),
    ],
    open: openCollections,
    texts: [...collectionTexts, '6 base, set by you'],
    actions: ['collections-back-button'],
    absent: ['Not classified'],
  },
  {
    name: '15 Findings in a selection',
    messages: [
      sample.results({ scope: { kind: 'selection', layers: 3 }, findings: [sample.pay, sample.help, sample.total] }),
      sample.detail(sample.pay.id, sample.paySuggestions),
    ],
    texts: ['3 selected layers', '3 findings', 'Pay button', 'Help link', 'Order total', ...suggestionTexts, 'Apply'],
    actions: [...listActions, 'apply-button'],
  },
]

const themes: Theme[] = ['light', 'dark']

test.describe('11 states', () => {
  for (const theme of themes) {
    for (const { name, messages, open, texts, actions, absent = [] } of states) {
      test(`${name}, ${theme}`, async ({ page }) => {
        const panel = await openPanel(page, theme)
        await panel.post(...messages)
        await expect(panel.get('panel')).toContainText(open ? 'Checkout' : (texts[0] ?? ''), { useInnerText: true })
        await open?.(panel)

        for (const text of texts) await expect(panel.get('panel')).toContainText(text, { useInnerText: true })
        for (const action of actions) await expect(panel.get(action)).toBeVisible()
        for (const text of absent) await expect(panel.get('panel')).not.toContainText(text, { useInnerText: true })

        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        expect(violations).toEqual([])
      })
    }
  }

  test('a stroke with no matching token points to the Stroke panel', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(sample.results({ selectedId: sample.divider.id }), sample.detail(sample.divider.id, []))

    await expect(panel.get('panel')).toContainText("Choose one yourself in Figma's Stroke panel", { useInnerText: true })
  })

  test('a refused change says so', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(sample.results(), sample.detail(sample.pay.id, sample.paySuggestions, 'refused'))

    await expect(panel.get('panel')).toContainText("Figma didn't allow this change.", { useInnerText: true })
  })
})

test.describe('12 themes', () => {
  test('the panel is dark when Figma is dark', async ({ page }) => {
    const background = async (theme: Theme) => {
      const panel = await openPanel(page, theme)
      await panel.post(sample.ready())
      return panel.frame.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor)
    }

    expect(await background('light')).not.toBe(await background('dark'))
  })
})
