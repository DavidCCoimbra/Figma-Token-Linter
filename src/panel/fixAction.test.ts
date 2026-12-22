import { describe, expect, it } from 'vitest'
import { makeDetail, makeSuggestion } from '../../tests/panelSamples'
import { chooseFixAction } from './fixAction'

const chosen = makeSuggestion('surface/notice')

describe('chooseFixAction', () => {
  it.each([
    ['apply', makeDetail('a'), chosen],
    ['retry', makeDetail('a', { problem: 'font' }), chosen],
    ['retry', makeDetail('a', { problem: 'refused' }), chosen],
    ['remove', makeDetail('a', { problem: 'deleted', suggestions: [] }), null],
    [null, makeDetail('a', { problem: 'opacity' }), chosen],
    [null, makeDetail('a', { problem: 'refused' }), null],
    [null, makeDetail('a'), null],
    [null, null, null],
  ])('offers %s', (action, detail, suggestion) => {
    expect(chooseFixAction(detail, suggestion)).toBe(action)
  })
})
