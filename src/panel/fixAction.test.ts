import { describe, expect, it } from 'vitest'
import { makeDetail } from '../../tests/panelSamples'
import { chooseFixAction } from './fixAction'

describe('chooseFixAction', () => {
  it.each([
    ['apply', makeDetail('a')],
    ['retry', makeDetail('a', { problem: 'font' })],
    ['retry', makeDetail('a', { problem: 'refused' })],
    ['remove', makeDetail('a', { problem: 'deleted', suggestions: [] })],
    [null, makeDetail('a', { problem: 'opacity' })],
    [null, makeDetail('a', { suggestions: [] })],
    [null, null],
  ])('offers %s', (action, detail) => {
    expect(chooseFixAction(detail)).toBe(action)
  })
})
