import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test } from '@playwright/test'

const media = join(import.meta.dirname, '../docs/media')
const out = join(import.meta.dirname, 'out')
const fps = 30

test.beforeEach(async ({ page }) => {
  await page.goto(pathToFileURL(join(import.meta.dirname, 'kit.html')).href)
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('#clip')).toBeVisible()
})

for (const [id, file] of [
  ['icon', 'icon.png'],
  ['cover', 'cover.png'],
  ['social', 'social-preview.png'],
  ['before-after', 'before-after.png'],
] as const) {
  test(file, async ({ page }) => {
    await page.locator(`#${id}`).screenshot({ path: join(media, file) })
  })
}

for (const name of ['fix-a-token', 'search-libraries', 'close-colour', 'sort-tokens'] as const) {
  test(`${name} frames`, async ({ page }) => {
    test.setTimeout(300_000)
    const frames = join(out, name)
    rmSync(frames, { recursive: true, force: true })
    mkdirSync(frames, { recursive: true })
    await page.addStyleTag({ content: 'section:not(#clip) { display: none }' })
    await page.evaluate(`window.play('${name}')`)
    const length = await page.evaluate<number>(`window.clips['${name}']`)
    const total = Math.round(length * fps)
    for (let frame = 0; frame < total; frame++) {
      await page.evaluate(`window.render(${String(frame / fps)})`)
      const image = await page.screenshot({ type: 'jpeg', quality: 95, clip: { x: 0, y: 0, width: 1600, height: 1000 } })
      writeFileSync(join(frames, `${String(frame).padStart(4, '0')}.jpg`), image)
    }
  })
}
