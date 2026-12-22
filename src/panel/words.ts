import type { CollectionSummary, Problem, Scope } from '../messages'
import type { CollectionChoice, ColourProperty, MistakeKind } from '../rule/types'

export const PROPERTY_LABELS = { fill: 'Fill', stroke: 'Stroke', text: 'Text' } as const satisfies Record<ColourProperty, string>

export const KIND_LABELS = { base: 'Base tokens', raw: 'Raw colours' } as const satisfies Record<MistakeKind, string>

export const CHOICE_LABELS = { auto: 'Auto', base: 'Base', role: 'Role' } as const satisfies Record<CollectionChoice, string>

export const FAILURE_REASONS = {
  font: "Figma couldn't load this layer's font. Install or replace the font, then try again.",
  opacity: "Figma can't keep this colour's opacity on part of a text. Change it by hand.",
  refused: "Figma didn't allow this change.",
} as const satisfies Record<Exclude<Problem, 'deleted'>, string>

export function formatCount(count: number): string {
  return count.toLocaleString('en-US')
}

export function countOf(count: number, thing: string): string {
  return `${formatCount(count)} ${thing}${count === 1 ? '' : 's'}`
}

export function describeScope(scope: Scope): string {
  return scope.kind === 'page' ? scope.name : countOf(scope.layers, 'selected layer')
}

export function describeCollection({ choice, base, role, unknown }: CollectionSummary): string {
  return [
    ...(base ? [`${formatCount(base)} base`] : []),
    ...(role ? [`${formatCount(role)} role`] : []),
    ...(unknown ? [`${formatCount(unknown)} not classified`] : []),
    ...(choice === 'auto' ? [] : ['set by you']),
  ].join(', ')
}

export function quote(words: string): string {
  return `“${words.trim()}”`
}
