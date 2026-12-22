import * as fc from 'fast-check'
import type { FakeHostOptions, FakeLayer, FakePaint, FakeToken } from './fakeHost'

export const palette = { key: 'palette', name: 'Palette' }
export const theme = { key: 'theme', name: 'Theme' }
export const legacy = { key: 'legacy', name: 'Legacy' }
export const collections = [palette, theme, legacy]

export const green600: FakeToken = { id: 'green600', name: 'green/600', collectionKey: 'palette', value: { hex: '0F7A5F' } }

export const actionPrimary: FakeToken = {
  id: 'actionPrimary',
  name: 'action/primary',
  collectionKey: 'theme',
  value: { tokenId: 'green600' },
  scopes: ['FRAME_FILL', 'SHAPE_FILL'],
}

export const textLink: FakeToken = {
  id: 'textLink',
  name: 'text/link',
  collectionKey: 'theme',
  value: { tokenId: 'green600' },
  scopes: ['TEXT_FILL'],
}

export const green700: FakeToken = { id: 'green700', name: 'green/700', collectionKey: 'palette', value: { hex: '0F7A5F' } }

export const surfaceSuccess: FakeToken = {
  id: 'surfaceSuccess',
  name: 'surface/success',
  collectionKey: 'theme',
  value: { tokenId: 'green700' },
}

export const highlight: FakeToken = { id: 'highlight', name: 'highlight', collectionKey: 'legacy', value: { hex: 'FFE08A' } }

export const tokens = [green600, green700, actionPrimary, textLink, surfaceSuccess, highlight]

const hexes = ['0F7A5F', '1B1E25', 'FFF3D6', 'C02F1D']
const names = ['green/600', 'blue-50', 'grey_100', 'red 900', 'surface/1', 'highlight', 'action/primary', 'text/link', 'chart/2']

export const anyTokens: fc.Arbitrary<FakeToken[]> = fc
  .array(
    fc.record({
      name: fc.constantFrom(...names),
      collectionKey: fc.constantFrom('palette', 'theme', 'legacy'),
      hex: fc.constantFrom(...hexes),
      target: fc.option(fc.nat(), { nil: null }),
      isRemote: fc.boolean(),
    }),
    { maxLength: 12 },
  )
  .map((specs) =>
    specs.map(({ name, collectionKey, hex, target, isRemote }, index): FakeToken => ({
      id: `token${String(index)}`,
      name,
      collectionKey: isRemote ? `library-${collectionKey}` : collectionKey,
      value: target === null || index === 0 ? { hex } : { tokenId: `token${String(target % index)}` },
      isRemote,
    })),
  )

function anyPaint(tokenIds: readonly string[]): fc.Arbitrary<FakePaint> {
  return fc
    .record({
      hex: fc.constantFrom(...hexes),
      tokenId: fc.option(fc.constantFrom(...tokenIds, 'none'), { nil: 'none' }),
      isHidden: fc.boolean(),
      isGradient: fc.boolean(),
    })
    .map(({ tokenId, ...paint }) => (tokenId === 'none' ? paint : { ...paint, tokenId }))
}

export const anyDocument: fc.Arbitrary<FakeHostOptions> = anyTokens.chain((generated) => {
  const paints = fc.array(anyPaint(generated.map((token) => token.id)), { maxLength: 3 })
  return fc
    .array(fc.record({ fills: paints, strokes: paints, isChild: fc.boolean() }), { minLength: 1, maxLength: 10 })
    .map((specs) => {
      const layers: FakeLayer[] = []
      specs.forEach(({ fills, strokes, isChild }, index) => {
        const layer: FakeLayer = { id: `layer${String(index)}`, fills, strokes, children: [] }
        const parent = isChild ? layers[layers.length - 1] : undefined
        if (parent) parent.children?.push(layer)
        else layers.push(layer)
      })
      return {
        layers,
        tokens: generated,
        collections: [
          ...collections,
          ...collections.map(({ key, name }) => ({ key: `library-${key}`, name: `${name} library` })),
        ],
      }
    })
})
