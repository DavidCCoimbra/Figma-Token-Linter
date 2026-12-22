import { readFileSync } from 'node:fs'
import { expect, test, type Locator } from '@playwright/test'
import * as sample from '../slice-4/checkout'
import { openPanel, type Theme } from '../slice-4/panel'

type TokenSet = Record<string, string>

const tokens: Record<'base' | 'light' | 'dark' | 'size', TokenSet> = JSON.parse(
  readFileSync(new URL('./tokens.json', import.meta.url), 'utf8'),
)

const leftOut: Record<string, string> = {
  'base.shadow.14': 'only the drawn window has this shadow',
  'shadow-colour.panel': 'only the drawn window has this shadow',
  'shadow.panel': 'only the drawn window has this shadow',
  'radius.13': 'only the drawn window has this corner',
  'radius.1': 'the fill icon has this corner inside its SVG path',
  'radius.9': 'only the drawn focus ring has this corner; the browser rounds the real one',
  'space.24': 'only the drawn message has this padding; the panel centres it',
  'space.40': 'only the drawn message has this padding; the panel centres it',
  'font.family': 'the panel uses Inter at its display size, which looks like Inter Tight',
}

const themes: Theme[] = ['light', 'dark']

function tokensFor(theme: Theme): TokenSet {
  return { ...tokens.base, ...tokens[theme], ...tokens.size }
}

function valueOf(name: string, theme: Theme): string {
  const value = tokensFor(theme)[name]
  if (value === undefined) throw new Error(`No token named ${name}`)
  return value.replace(/\{([^}]+)\}/g, (_match, target: string) => valueOf(target, theme))
}

const properties: Record<string, string> = {
  'base.': 'color',
  'surface.': 'color',
  'border.': 'color',
  'text.': 'color',
  'action.': 'color',
  'shadow-colour.': 'color',
  'space.': 'width',
  'radius.': 'border-top-left-radius',
  'border-width.': 'outline-width',
  'font.size.': 'font-size',
  'font.weight.': 'font-weight',
  'shadow.': 'box-shadow',
}

function propertyFor(name: string): string {
  const property = Object.entries(properties).find(([prefix]) => name.startsWith(prefix))?.[1]
  if (property === undefined) throw new Error(`No property to compare ${name} with`)
  return property
}

function variableFor(name: string): string {
  return `--${name.replaceAll('.', '-')}`
}

function readStyle(element: Locator, property: string): Promise<string> {
  return element.evaluate((target, name) => getComputedStyle(target).getPropertyValue(name), property)
}

function computeStyle(body: Locator, property: string, value: string): Promise<string> {
  return body.evaluate(
    (element, style) => {
      const probe = document.createElement('div')
      probe.style.outlineStyle = 'solid'
      if (!CSS.supports(style.property, style.value)) throw new Error(`${style.value} is not a ${style.property}`)
      probe.style.setProperty(style.property, style.value)
      element.append(probe)
      const computed = getComputedStyle(probe).getPropertyValue(style.property)
      probe.remove()
      return computed
    },
    { property, value },
  )
}

test.describe('tokens', () => {
  for (const theme of themes) {
    test(`every token the panel can use has the value from the design, ${theme}`, async ({ page }) => {
      const { frame } = await openPanel(page, theme)
      const body = frame.locator('body')

      for (const name of Object.keys(tokensFor(theme)).filter((token) => !(token in leftOut))) {
        const property = propertyFor(name)
        const variable = variableFor(name)

        expect.soft(await readStyle(body, variable), `${variable} exists`).not.toBe('')
        expect
          .soft(await computeStyle(body, property, `var(${variable})`), variable)
          .toBe(await computeStyle(body, property, valueOf(name, theme)))
      }
    })
  }

  test('the tokens left out are in the design and not in the panel', async ({ page }) => {
    const { frame } = await openPanel(page)
    const names = Object.keys(tokensFor('light'))

    for (const name of Object.keys(leftOut)) {
      expect.soft(names).toContain(name)
      expect.soft(await readStyle(frame.locator('body'), variableFor(name)), variableFor(name)).toBe('')
    }
  })

  test('the open menu has the shadow from the design', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(...sample.findingsOnScreen)
    await panel.get('scope-button').click()

    const shadow = await computeStyle(panel.frame.locator('body'), 'box-shadow', valueOf('shadow.menu', 'light'))
    expect(await readStyle(panel.get('menu'), 'box-shadow')).toBe(shadow)
  })

  test('a section heading has the gap from the design', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(...sample.findingsOnScreen)
    const heading = panel.frame.getByRole('heading', { name: 'Base tokens' })
    await expect(heading).toBeVisible()

    expect(await readStyle(heading.locator('..'), 'column-gap')).toBe(valueOf('space.6', 'light'))
  })

  test('both menu buttons have the right padding from the design', async ({ page }) => {
    const panel = await openPanel(page)
    await panel.post(...sample.findingsOnScreen)
    await expect(panel.get('scope-button')).toBeVisible()
    expect(await readStyle(panel.get('scope-button'), 'padding-right')).toBe(valueOf('space.6', 'light'))

    await panel.get('collections-button').click()
    expect(await readStyle(panel.get('collection-choice').first(), 'padding-right')).toBe(valueOf('space.6', 'light'))
  })
})
