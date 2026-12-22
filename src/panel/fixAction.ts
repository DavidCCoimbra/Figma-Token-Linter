import type { FindingDetail } from '../messages'

export type FixAction = 'apply' | 'retry' | 'remove'

export const FIX_ACTION_LABELS = { apply: 'Apply', retry: 'Try again', remove: 'Remove from list' } as const satisfies Record<FixAction, string>

export function chooseFixAction(detail: FindingDetail | null): FixAction | null {
  if (detail?.problem === 'deleted') return 'remove'
  if (!detail || detail.suggestions.length === 0 || detail.problem === 'opacity') return null
  return detail.problem ? 'retry' : 'apply'
}
