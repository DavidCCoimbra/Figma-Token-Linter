import type { FindingDetail } from '../messages'
import type { Suggestion } from '../rule/types'

export type FixAction = 'apply' | 'retry' | 'remove'

export const FIX_ACTION_LABELS = { apply: 'Apply', retry: 'Try again', remove: 'Remove from list' } as const satisfies Record<FixAction, string>

export function chooseFixAction(detail: FindingDetail | null, chosen: Suggestion | null): FixAction | null {
  if (detail?.problem === 'deleted') return 'remove'
  if (!detail || !chosen || detail.problem === 'opacity') return null
  return detail.problem ? 'retry' : 'apply'
}
