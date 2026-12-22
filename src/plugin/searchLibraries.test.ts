import { describe, expect, it, vi } from 'vitest'
import { createFakeHost, toToken, type FakeToken } from '../../tests/fakeHost'
import { addLibraries, nameCollections, searchLibraries, summariseLibraries } from './searchLibraries'

const red: FakeToken = { id: 'red', name: 'red', collectionKey: 'brand', value: { hex: 'C02F1D' } }
const danger: FakeToken = { id: 'danger', name: 'text/danger', collectionKey: 'theme', value: { tokenId: 'red' } }
const local = { key: 'local', name: 'Local' }
const brand = { key: 'brand', name: 'Colours (Brand kit)' }
const theme = { key: 'theme', name: 'Theme (Brand kit)' }
const remote = (token: FakeToken) => toToken({ ...token, isRemote: true })
const found = { collections: [brand, theme], tokens: [red, danger].map(remote) }

describe('searchLibraries', () => {
  it('asks for the collections that layers use, each once, and loads the saved choices', async () => {
    const host = createFakeHost({
      layers: [],
      libraries: [{ name: 'Brand kit', collections: [{ key: 'brand', name: 'Colours' }], tokens: [red] }],
    })
    await host.saveChoice('brand', 'role')
    const readLibraries = vi.spyOn(host, 'readLibraries')
    const used = ['one', 'two'].map((id) => remote({ ...red, id, collectionKey: 'kit' }))
    const answer = await searchLibraries(host, { collections: [], tokens: [...used, toToken({ ...red, collectionKey: 'local' })] })

    expect(readLibraries.mock.calls).toEqual([[['kit']]])
    expect(answer).toEqual({
      collections: [brand],
      namedCollections: [brand],
      tokens: [remote(red)],
      isComplete: true,
      savedChoices: { brand: 'role' },
    })
  })

  it('leaves out the collections that the file already has, but keeps their names', async () => {
    const host = createFakeHost({
      layers: [],
      libraries: [{ name: 'Brand kit', collections: [{ key: 'brand', name: 'Colours' }, { key: 'theme', name: 'Theme' }], tokens: [red, danger] }],
    })
    const answer = await searchLibraries(host, { collections: [{ key: 'theme', name: 'Theme' }], tokens: [remote(danger)] })

    expect(answer).toMatchObject({ collections: [brand], namedCollections: [brand, theme] })
  })
})

describe('nameCollections', () => {
  it('names the collections of a library, and leaves the others and the tokens alone', () => {
    const file = { collections: [local, { key: 'brand', name: 'Colours' }], tokens: [remote(red)] }

    expect(nameCollections(file, [brand, theme])).toEqual({ collections: [local, brand], tokens: file.tokens })
  })
})

describe('addLibraries', () => {
  it('adds the tokens that the file does not have, and names each collection as the search did', () => {
    const file = { collections: [local, { key: 'brand', name: 'Colours' }], tokens: [remote(red)] }

    expect(addLibraries(file, found)).toEqual({
      collections: [local, brand, theme],
      tokens: [red, danger].map(remote),
    })
  })
})

describe('summariseLibraries', () => {
  it('counts the tokens of the found collections, with those that layers use', () => {
    const file = { collections: [local, { key: 'brand', name: 'Colours' }], tokens: [remote(red)] }
    const summary = { ...theme, choice: 'auto', base: 0, role: 1, unknown: 0 }

    expect(summariseLibraries(file, found, {})).toEqual([{ ...brand, choice: 'auto', base: 1, role: 0, unknown: 0 }, summary])
    expect(summariseLibraries(file, found, { brand: 'role' })).toEqual([{ ...brand, choice: 'role', base: 0, role: 1, unknown: 0 }, summary])
  })
})
