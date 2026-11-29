import { test, expect, type Page } from '@playwright/test'
import { ALL } from '../src/data'
import { tokenize, parseBuf } from '../src/editor'
import { CUR } from '../src/data/types'

const PW: Record<string, string> = {
  '<Esc>': 'Escape', '<CR>': 'Enter', '<BS>': 'Backspace', '<Tab>': 'Tab',
  '<Left>': 'ArrowLeft', '<Right>': 'ArrowRight', '<Up>': 'ArrowUp', '<Down>': 'ArrowDown',
}

async function press(page: Page, k: string) {
  if (PW[k]) return page.keyboard.press(PW[k])
  const ctrl = k.match(/^<C-(.)>$/)
  if (ctrl) return page.keyboard.press(`Control+${ctrl[1] === '[' ? 'BracketLeft' : ctrl[1]}`)
  return page.keyboard.type(k)
}

test.beforeEach(async ({ page }) => { await page.goto('/') })

for (const { id, ch } of ALL) {
  test(`par solves ${id}: ${ch.prompt}`, async ({ page }) => {
    expect(ch.start.split(CUR).length, 'start needs exactly one cursor').toBe(2)
    const s = parseBuf(ch.start), t = parseBuf(ch.target)
    expect(s.text === t.text && (t.cursor === null || s.cursor === t.cursor) && !ch.ex, 'start must differ from target').toBe(false)

    await page.evaluate(id => (window as any).__game.play(id), id)
    const keys = tokenize(ch.par)
    for (const [i, k] of keys.entries()) {
      await press(page, k)
      if (i < keys.length - 1) expect(await page.evaluate(() => (window as any).__game.done()), `solved early after key ${i + 1}`).toBe(false)
    }
    await expect.poll(() => page.evaluate(() => (window as any).__game.done()), {
      message: JSON.stringify(await page.evaluate(() => (window as any).__game.info())),
      timeout: 2000,
    }).toBe(true)
  })
}
