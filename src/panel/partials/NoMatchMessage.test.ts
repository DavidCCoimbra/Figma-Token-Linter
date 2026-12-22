import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { makeSuggestion } from '../../../tests/panelSamples'
import type { ColourProperty, Gap, GapOwner } from '../../rule/types'
import NoMatchMessage from './NoMatchMessage.vue'

const base: GapOwner = { name: 'amber/100', kind: 'base', collectionName: 'Palette' }
const unknown: GapOwner = { name: 'highlight', kind: 'unknown', collectionName: 'Legacy' }
const closest = makeSuggestion('surface/notice')
const failed = "Some libraries couldn't be searched. Check again to retry."
const close = 'surface/notice is very close, but applying it changes the colour. Select it to use it anyway.'

const mountMessage = (gap?: Gap, property: ColourProperty = 'fill', hasFailedLibraries = false) =>
  mount(NoMatchMessage, { props: { gap, property, hasFailedLibraries } })
const read = (...args: Parameters<typeof mountMessage>) =>
  mountMessage(...args).text().replace(/\s+/g, ' ').replace('No role token has this colour', '').trim()

describe('NoMatchMessage', () => {
  it.each<[string, Gap | undefined, string]>([
    ['nothing', undefined, `Choose one yourself in Figma's Fill panel, or add a token for it and check again.`],
    ['no token', { owner: null, closest: null }, `Choose one yourself in Figma's Fill panel, or add a token for it and check again.`],
    ['a base token', { owner: base, closest: null }, `amber/100 has it, but it's a base token. Add a role token that points to it, then check again.`],
    ['a token not classified', { owner: unknown, closest: null }, "highlight in Legacy has it, but isn't classified. If Legacy holds role tokens, set it to Role in Token collections."],
    ['a close token', { owner: null, closest }, close],
    ['a base token and a close one', { owner: base, closest }, `amber/100 has it, but it's a base token. ${close}`],
    ['a token not classified and a close one', { owner: unknown, closest }, `highlight in Legacy has it, but isn't classified. ${close}`],
  ])('explains %s', (_, gap, text) => {
    expect(read(gap)).toBe(text)
    expect(read(gap, 'fill', true)).toBe(`${text} ${failed}`)
  })

  it.each([
    ['fill', 'Fill panel'],
    ['text', 'Fill panel'],
    ['stroke', 'Stroke panel'],
  ] as const)('points a %s to the %s', (property, panel) => {
    expect(read(undefined, property)).toContain(panel)
  })

  it('isolates the direction of every name', () => {
    const names = mountMessage({ owner: unknown, closest }).findAll('bdi').map((name) => name.text())

    expect(names).toEqual(['highlight', 'Legacy', 'surface/notice'])
  })
})
