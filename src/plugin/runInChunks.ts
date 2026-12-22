declare function setTimeout(callback: () => void, milliseconds: number): number

const CHUNK_MILLISECONDS = 12

export interface ChunkOptions {
  isStopped: () => boolean
  onPause: () => void
}

function pause() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 0)
  })
}

export async function runInChunks(step: () => boolean, { isStopped, onPause }: ChunkOptions): Promise<void> {
  while (!isStopped()) {
    const end = Date.now() + CHUNK_MILLISECONDS
    while (Date.now() < end) {
      if (!step()) return
    }
    onPause()
    await pause()
  }
}
