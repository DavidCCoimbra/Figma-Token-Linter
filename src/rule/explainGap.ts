import { colourDistance } from './colourDistance'
import { compareFit, meantFor } from './tokenFit'
import type { Gap, GapInput, GapOwner, Suggestion } from './types'

const JUST_NOTICEABLE = 2.3

function findOwner({ tokens, kinds, use, hexByTokenId, collectionNames }: GapInput): GapOwner | null {
  const usedHex = use.hex.toLowerCase()
  const owners = tokens.flatMap(({ id, name, collectionKey }) => {
    const kind = kinds.get(id)
    if (!kind || kind === 'role' || hexByTokenId.get(id)?.toLowerCase() !== usedHex) return []
    return { id, owner: { name, kind, collectionName: collectionNames.get(collectionKey) ?? 'Unknown collection' } }
  })
  const first = owners.find(({ owner }) => owner.kind === 'unknown') ?? owners.find(({ id }) => id === use.tokenId) ?? owners[0]
  return first?.owner ?? null
}

function findClosest({ tokens, kinds, use, hexByTokenId, collectionNames }: GapInput): Suggestion | null {
  const { property } = use
  const usedToken = tokens.find(({ id }) => id === use.tokenId)
  const [closest] = tokens
    .flatMap((token) => {
      const hex = hexByTokenId.get(token.id)
      const purposes = meantFor(token)
      if (!hex || kinds.get(token.id) !== 'role' || (purposes.size > 0 && !purposes.has(property))) return []
      const distance = colourDistance(hex, use.hex)
      return distance <= JUST_NOTICEABLE ? { token, hex, distance } : []
    })
    .sort((a, b) => a.distance - b.distance || compareFit(a.token, b.token, { property, usedToken }))
  if (!closest) return null
  const { token, hex } = closest
  const isNameShared = tokens.some(({ id, name }) => id !== token.id && name === token.name && kinds.get(id) === 'role')
  const collectionName = isNameShared ? collectionNames.get(token.collectionKey) : undefined
  return { tokenId: token.id, name: token.name, hex, reason: `${hex} instead of ${use.hex}`, ...(collectionName && { collectionName }) }
}

export function explainGap(input: GapInput): Gap {
  return { owner: findOwner(input), closest: findClosest(input) }
}
