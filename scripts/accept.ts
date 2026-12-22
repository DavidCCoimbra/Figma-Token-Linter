import { spawnSync } from 'node:child_process'

const slice = Number(process.argv[2])

if (![1, 2, 3, 4].includes(slice)) {
  console.error('Usage: pnpm accept <1-4>')
  process.exit(1)
}

function run(...args: string[]): void {
  const { status } = spawnSync('pnpm', args, { stdio: 'inherit' })
  if (status !== 0) process.exit(status ?? 1)
}

const folders = [1, 2, 3].filter((number) => number <= slice).map((number) => `slice-${String(number)}/`)

if (slice >= 3) run('build')
run('exec', 'vitest', 'run', '--config', 'vitest.acceptance.config.ts', ...folders)
if (slice === 4) run('exec', 'playwright', 'test')
