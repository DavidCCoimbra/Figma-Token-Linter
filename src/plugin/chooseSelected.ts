import type { Finding } from '../messages'

export function chooseSelected(
  previous: readonly Finding[],
  findings: readonly Finding[],
  selectedId: string | null,
): string | null {
  const first = findings[0]?.id ?? null
  if (selectedId === null) return first

  const listedIds = new Set(findings.map(({ id }) => id))
  if (listedIds.has(selectedId)) return selectedId

  const index = previous.findIndex(({ id }) => id === selectedId)
  const next = previous.slice(index + 1).find(({ id }) => listedIds.has(id))
  return next?.id ?? first
}
