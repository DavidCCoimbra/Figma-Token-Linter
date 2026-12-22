import type { Finding } from '../messages'
import type { MistakeKind } from '../rule/types'

export interface HeadingItem {
  type: 'heading'
  key: string
  kind: MistakeKind
  count: number
}

export interface FindingItem {
  type: 'finding'
  key: string
  kind: MistakeKind
  count: number
  finding: Finding
  position: number
}

export type ListItem = HeadingItem | FindingItem

const KINDS = ['base', 'raw'] as const satisfies readonly MistakeKind[]

export function listItems(findings: readonly Finding[]): readonly ListItem[] {
  return KINDS.flatMap((kind): ListItem[] => {
    const ofKind = findings.filter((finding) => finding.kind === kind)
    const count = ofKind.length
    if (count === 0) return []
    return [
      { type: 'heading', key: kind, kind, count },
      ...ofKind.map((finding, index): FindingItem => ({
        type: 'finding',
        key: finding.id,
        kind,
        count,
        finding,
        position: index + 1,
      })),
    ]
  })
}
