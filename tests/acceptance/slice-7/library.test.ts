import { describe, expect, it } from 'vitest'
import { createFakeHost, type FakeHostOptions, type FakeLibrary, type FakeToken } from '../../fakeHost'
import { openSession } from '../../openSession'
import { collections, green600, tokens } from '../../samples'

const red600: FakeToken = { id: 'red600', name: 'red/600', collectionKey: 'brand-palette', value: { hex: 'C02F1D' } }
const textDanger: FakeToken = { id: 'textDanger', name: 'text/danger', collectionKey: 'brand-theme', value: { tokenId: red600.id } }
const flat: FakeToken = { id: 'flat', name: 'danger', collectionKey: 'brand-flat', value: { hex: 'C02F1D' } }

const brand: FakeLibrary = {
  name: 'Brand kit',
  collections: [
    { key: 'brand-palette', name: 'Palette' },
    { key: 'brand-theme', name: 'Theme' },
  ],
  tokens: [red600, textDanger],
}
const flatKit: FakeLibrary = { name: 'Flat kit', collections: [{ key: 'brand-flat', name: 'Colours' }], tokens: [flat] }
const broken: FakeLibrary = { name: 'Old kit', collections: [{ key: 'old', name: 'Old' }], tokens: [], isBroken: true }

const red = { id: 'error', fills: [{ hex: 'C02F1D' }] }
const green = { id: 'pay', fills: [{ hex: '0F7A5F', tokenId: green600.id }] }

function open(options: Partial<FakeHostOptions>) {
  const host = createFakeHost({ collections, tokens, layers: [red], ...options })
  return { host, ...openSession(host) }
}

async function openChecked(options: Partial<FakeHostOptions>) {
  const opened = open(options)
  await opened.session.receive({ type: 'check', scope: 'current' })
  return opened
}

describe('1 role tokens from every added library', () => {
  it('suggests one that no layer uses', async () => {
    const { detail } = await openChecked({ libraries: [flatKit, brand] })

    expect(detail()).toMatchObject({ suggestions: [{ tokenId: textDanger.id, name: 'text/danger', hex: 'C02F1D' }] })
    expect(detail().gap).toBeUndefined()
    expect(detail().librarySearch).toBeUndefined()
  })

  it('suggests one in a file with no colour tokens', async () => {
    const { detail } = await openChecked({ collections: [], tokens: [], libraries: [brand] })

    expect(detail().suggestions.map(({ name }) => name)).toEqual(['text/danger'])
  })

  it('applies it', async () => {
    const { host, session, findingOn, results } = await openChecked({ libraries: [brand] })
    await session.receive({ type: 'apply', findingId: findingOn('error'), tokenId: textDanger.id })

    expect(host.layer('error').fills).toEqual([expect.objectContaining({ tokenId: textDanger.id })])
    expect(results().findings).toEqual([])
  })

  it('names the library when two suggestions share a name', async () => {
    const twin = { ...textDanger, id: 'twin', collectionKey: 'other-theme' }
    const other: FakeLibrary = { name: 'Other kit', collections: [{ key: 'other-theme', name: 'Theme' }], tokens: [twin] }
    const { detail } = await openChecked({ libraries: [brand, other] })

    expect(detail().suggestions.map(({ collectionName }) => collectionName)).toEqual(['Theme (Brand kit)', 'Theme (Other kit)'])
  })
})

describe('2 searches only when the file has no match', () => {
  it('leaves the libraries alone when it has one', async () => {
    const { host, detail } = await openChecked({ layers: [green], libraries: [brand] })

    expect(detail().suggestions).not.toEqual([])
    expect(host.librarySearches()).toBe(0)
  })

  it('searches once for every colour, and again after another check', async () => {
    const second = { ...red, id: 'second' }
    const { host, session, findingOn } = await openChecked({ layers: [red, second], libraries: [brand] })
    await session.receive({ type: 'select', findingId: findingOn('second') })
    expect(host.librarySearches()).toBe(1)

    await session.receive({ type: 'check', scope: 'current' })
    expect(host.librarySearches()).toBe(2)
  })
})

describe('3 while it searches', () => {
  it('says so first, then answers', async () => {
    const { messages } = await openChecked({ libraries: [brand] })
    const details = messages.flatMap((message) => (message.type === 'detail' ? [message.detail] : []))

    expect(details).toHaveLength(2)
    expect(details[0]).toMatchObject({ suggestions: [], librarySearch: 'running' })
    expect(details[0]?.gap).toBeUndefined()
    expect(details[1]?.suggestions).toHaveLength(1)
  })

  it('keeps the colour clicked meanwhile on screen', async () => {
    const { host, session, detail, findingOn } = open({ layers: [red, green], libraries: [brand], isLibrarySearchHeld: true })
    await session.receive({ type: 'check', scope: 'current' })
    const searching = session.receive({ type: 'select', findingId: findingOn('error') })
    await expect.poll(() => detail().librarySearch).toBe('running')

    await session.receive({ type: 'select', findingId: findingOn('pay') })
    host.finishLibrarySearch()
    await searching

    expect(detail().findingId).toBe(findingOn('pay'))
    expect(detail().suggestions).not.toEqual([])
  })
})

describe('4 a library that can not be loaded', () => {
  it('is said when nothing matches', async () => {
    const { detail } = await openChecked({ libraries: [broken] })

    expect(detail()).toMatchObject({ suggestions: [], librarySearch: 'failed', gap: { owner: null, closest: null } })
  })

  it('does not hide a match in another library', async () => {
    const { detail } = await openChecked({ libraries: [broken, brand] })

    expect(detail().suggestions.map(({ name }) => name)).toEqual(['text/danger'])
  })
})

describe('5 a library collection that is not classified', () => {
  it('is named, listed, and suggested once it is set to Role', async () => {
    const { session, messages, detail } = await openChecked({ libraries: [flatKit] })
    const listed = messages.flatMap((message) => (message.type === 'collections' ? message.collections : []))

    expect(detail().gap?.owner).toEqual({ name: 'danger', kind: 'unknown', collectionName: 'Colours (Flat kit)' })
    expect(listed).toContainEqual({ key: 'brand-flat', name: 'Colours (Flat kit)', choice: 'auto', base: 0, role: 0, unknown: 1 })

    await session.receive({ type: 'choose', collectionKey: 'brand-flat', choice: 'role' })
    expect(detail().suggestions.map(({ name }) => name)).toEqual(['danger'])
  })
})

describe('6 the findings', () => {
  it('stay the same after a search', async () => {
    const without = await openChecked({ layers: [red, green] })
    const { session, results, findingOn } = await openChecked({ layers: [red, green], libraries: [brand, flatKit] })
    await session.receive({ type: 'select', findingId: findingOn('error') })
    await session.receive({ type: 'choose', collectionKey: 'brand-flat', choice: 'role' })

    expect(results().findings).toEqual(without.results().findings)
    expect(results().unknownTokens).toEqual(without.results().unknownTokens)
  })
})
