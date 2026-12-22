let isShown = false

export function reportProblem(error: unknown) {
  console.error(error)
  if (isShown) return
  isShown = true
  figma.notify(`Token linter ran into a problem: ${String(error)}`, {
    error: true,
    timeout: 10_000,
    onDequeue: () => {
      isShown = false
    },
  })
}
