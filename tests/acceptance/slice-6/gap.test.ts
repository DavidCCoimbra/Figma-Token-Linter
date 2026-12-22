import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { createFakeHost, type FakePaint, type FakeToken } from '../../fakeHost'
import { openSession } from '../../openSession'
import { actionPrimary, anyDocument, collections, green600, highlight, tokens } from '../../samples'

const amber100: FakeToken = { id: 'amber100', name: 'amber/100', collectionKey: 'palette', value: { hex: 'FFF3D6' } }
const amber50: FakeToken = { id: 'amber50', name: 'amber/50', collectionKey: 'palette', value: { hex: 'FFF4D9' } }
const surfaceNotice: FakeToken = {
  id: 'surfaceNotice',
  name: 'surface/notice',
  collectionKey: 'theme',
  value: { tokenId: amber50.id },
  scopes: ['FRAME_FILL', 'SHAPE_FILL'],
}

async function openChecked(fill: FakePaint, fileTokens: FakeToken[]) {
  const host = createFakeHost({ collections, tokens: fileTokens, layers: [{ id: 'banner', fills: [fill] }] })
  const open = openSession(host)
  await open.session.receive({ type: 'check', scope: 'current' })
  return { host, ...open }
}

describe('1 a base token has the colour', () => {
  it('names the base token for a raw colour', async () => {
    const { detail } = await openChecked({ hex: 'FFF3D6' }, [...tokens, amber100])

    expect(detail()).toMatchObject({ suggestions: [], gap: { owner: { name: 'amber/100', kind: 'base', collectionName: 'Palette' }, closest: null } })
  })

  it('names the token the layer already uses when no role token points to it', async () => {
    const twin = { ...amber100, id: 'twin', name: 'sand/100' }
    const { detail } = await openChecked({ hex: 'FFF3D6', tokenId: amber100.id }, [twin, amber100])

    expect(detail().gap?.owner).toMatchObject({ name: 'amber/100', kind: 'base' })
  })
})

describe('2 a token that is not classified has the colour', () => {
  it('names it, before a base token with the same colour', async () => {
    const base = { ...amber100, value: { hex: 'FFE08A' } }
    const { detail } = await openChecked({ hex: 'FFE08A' }, [base, highlight])

    expect(detail().gap?.owner).toEqual({ name: 'highlight', kind: 'unknown', collectionName: 'Legacy' })
  })

  it('suggests it once its collection is set to Role', async () => {
    const { session, detail } = await openChecked({ hex: 'FFE08A' }, [highlight])
    await session.receive({ type: 'choose', collectionKey: 'legacy', choice: 'role' })

    expect(detail().suggestions.map(({ name }) => name)).toEqual(['highlight'])
    expect(detail().gap).toBeUndefined()
  })
})

describe('3 a role token is very close', () => {
  it('offers the closest one and says both colours', async () => {
    const further = { ...amber50, id: 'further', value: { hex: 'FFF5DC' } }
    const next = { ...surfaceNotice, id: 'next', name: 'surface/next', value: { tokenId: further.id } }
    const { detail } = await openChecked({ hex: 'FFF3D6' }, [further, next, amber50, surfaceNotice])

    expect(detail()).toMatchObject({
      suggestions: [],
      gap: { closest: { tokenId: surfaceNotice.id, hex: 'FFF4D9', reason: 'FFF4D9 instead of FFF3D6' } },
    })
  })

  it('applies it only when asked', async () => {
    const { host, session, findingOn } = await openChecked({ hex: 'FFF3D6' }, [amber50, surfaceNotice])
    expect(host.writes()).toEqual([])
    await session.receive({ type: 'apply', findingId: findingOn('banner'), tokenId: surfaceNotice.id })

    expect(host.layer('banner').fills).toEqual([expect.objectContaining({ tokenId: surfaceNotice.id })])
  })

  it('finds a close token for a very dark colour', async () => {
    const dark: FakeToken = { ...amber50, value: { hex: '020202' } }
    const { detail } = await openChecked({ hex: '000000' }, [dark, surfaceNotice])

    expect(detail().gap?.closest?.tokenId).toBe(surfaceNotice.id)
  })

  it.each([
    ['a clearly different colour', surfaceNotice, 'FFE9B8'],
    ['a token meant only for text', { ...surfaceNotice, scopes: ['TEXT_FILL'] }, 'FFF3D6'],
  ])('leaves out %s', async (_, token, hex) => {
    const { detail } = await openChecked({ hex }, [amber50, token])

    expect(detail().gap?.closest).toBeNull()
  })
})

describe('4 nothing matches', () => {
  it('says so without naming a token', async () => {
    const { detail } = await openChecked({ hex: 'C02F1D' }, tokens)

    expect(detail()).toMatchObject({ suggestions: [], gap: { owner: null, closest: null } })
  })
})

describe('5 exact matches stay as they were', () => {
  it('sends no gap with a suggestion', async () => {
    const { detail } = await openChecked({ hex: '0F7A5F', tokenId: green600.id }, tokens)

    expect(detail().suggestions[0]?.tokenId).toBe(actionPrimary.id)
    expect(detail().gap).toBeUndefined()
  })

  it('explains every finding that has no suggestion, in any document', async () => {
    await fc.assert(
      fc.asyncProperty(anyDocument, async (options) => {
        const { session, results, detail } = openSession(createFakeHost(options))
        await session.receive({ type: 'check', scope: 'current' })
        for (const { id } of results().findings) {
          await session.receive({ type: 'select', findingId: id })
          expect(detail().gap === undefined).toBe(detail().suggestions.length > 0)
        }
      }),
    )
  })
})
