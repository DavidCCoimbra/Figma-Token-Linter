import { spawnSync } from 'node:child_process'

const slice = Number(process.argv[2])

if (![1, 2, 3, 4, 5, 6, 7].includes(slice)) {
  console.error('Usage: pnpm accept <1-7>')
  process.exit(1)
}

function run(...args: string[]): void {
  const { status } = spawnSync('pnpm', args, { stdio: 'inherit' })
  if (status !== 0) process.exit(status ?? 1)
}

function foldersFrom(...slices: number[]): string[] {
  return slices.filter((number) => number <= slice).map((number) => `slice-${String(number)}/`)
}

if (slice >= 3) run('build')
run('exec', 'vitest', 'run', '--config', 'vitest.acceptance.config.ts', ...foldersFrom(1, 2, 3, 6, 7))
if (slice >= 4) run('exec', 'playwright', 'test', ...foldersFrom(4, 5, 6, 7))
