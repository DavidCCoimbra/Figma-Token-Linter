import { describe, expect, it, vi } from 'vitest'
import { runInChunks } from './runInChunks'

function slowSteps(count: number) {
  let done = 0
  const step = () => {
    if (done === count) return false
    const end = performance.now() + 1
    while (performance.now() < end);
    done += 1
    return true
  }
  return { step, done: () => done }
}

describe('runInChunks', () => {
  it('runs every step and gives way to other work in between', async () => {
    const { step, done } = slowSteps(60)
    const onPause = vi.fn()
    const otherWork = vi.fn()
    setTimeout(otherWork, 0)
    await runInChunks(step, { isStopped: () => false, onPause })

    expect(done()).toBe(60)
    expect(onPause.mock.calls.length).toBeGreaterThanOrEqual(3)
    expect(otherWork).toHaveBeenCalled()
  })

  it('does not pause for work that fits in one chunk', async () => {
    const onPause = vi.fn()
    await runInChunks(() => false, { isStopped: () => false, onPause })

    expect(onPause).not.toHaveBeenCalled()
  })

  it('stops at the first pause after it is told to', async () => {
    const { step, done } = slowSteps(100)
    let isStopped = false
    const onPause = vi.fn(() => {
      isStopped = true
    })
    await runInChunks(step, { isStopped: () => isStopped, onPause })

    expect(onPause).toHaveBeenCalledOnce()
    expect(done()).toBeLessThan(100)
  })

  it('does nothing when it is stopped before it starts', async () => {
    const step = vi.fn(() => true)
    await runInChunks(step, { isStopped: () => true, onPause: vi.fn() })

    expect(step).not.toHaveBeenCalled()
  })
})
