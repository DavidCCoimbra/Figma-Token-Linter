import { describe, expect, it } from 'vitest'
import type { Layer } from '../host/host'
import { walkLayers } from './walkLayers'

function layer(id: string, children: Layer[] = []): Layer {
  return { id, name: id, children: () => children, colours: () => [] }
}

const idsOf = (roots: Layer[]) => [...walkLayers(roots)].map(({ id }) => id)

describe('walkLayers', () => {
  it('visits a parent, then what is inside it, then the next layer', () => {
    expect(idsOf([layer('a', [layer('a1', [layer('a1x')]), layer('a2')]), layer('b')])).toEqual(['a', 'a1', 'a1x', 'a2', 'b'])
  })

  it('visits a layer once when it is reached twice', () => {
    const child = layer('a1')

    expect(idsOf([layer('a', [child]), child])).toEqual(['a', 'a1'])
  })

  it('handles very deep nesting', () => {
    let root = layer('deepest')
    for (let depth = 0; depth < 50_000; depth += 1) root = layer(String(depth), [root])

    expect(idsOf([root])).toHaveLength(50_001)
  })
})
