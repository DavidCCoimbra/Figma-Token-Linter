import { describe, expect, it } from 'vitest'
import { splitTokenName } from './splitTokenName'

describe('splitTokenName', () => {
  it.each([
    ['brand/green/600', 'brand/green/', '600'],
    ['components/checkout/background', 'components/checkout', '/background'],
    ['text/h2', 'text', '/h2'],
    ['brandAlternative', 'brandAlterna', 'tive'],
    ['red', '', 'red'],
  ])('keeps the end of %s', (name, head, tail) => {
    expect(splitTokenName(name)).toEqual({ head, tail })
  })
})
