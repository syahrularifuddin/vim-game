import { test, expect } from 'vitest'
import { fresh, record, mastery, dueCommands, starsFor, addDays } from '../src/progress'
import type { Challenge } from '../src/data/types'

const ch: Challenge = { prompt: '', start: '‸a', target: 'a‸', par: 'l', uses: ['l'] }
const clean = { stars: 3, keys: 1, ms: 1000, hint: false, guided: false }

test('stars', () => {
  expect(starsFor(4, 4, false)).toBe(3)
  expect(starsFor(6, 4, false)).toBe(2)
  expect(starsFor(7, 4, false)).toBe(1)
  expect(starsFor(4, 4, true)).toBe(1)
})

test('mastery needs clean solves on 3 different days', () => {
  const s = fresh()
  const d0 = '2026-01-01'
  record(s, 'x', ch, clean, 0, d0)
  record(s, 'x', ch, clean, 0, d0)
  expect(mastery(s.cmds.l)).toBe(2)
  record(s, 'x', ch, { ...clean, hint: true, stars: 1 }, 0, addDays(d0, 1))
  expect(mastery(s.cmds.l)).toBe(2)
  record(s, 'x', ch, clean, 0, addDays(d0, 2))
  record(s, 'x', ch, clean, 0, addDays(d0, 5))
  expect(mastery(s.cmds.l)).toBe(4)
})

test('due scheduling', () => {
  const s = fresh()
  const d0 = '2026-01-01'
  record(s, 'x', ch, clean, 0, d0)
  expect(dueCommands(s, d0)).toEqual([])
  expect(dueCommands(s, addDays(d0, 1))).toEqual(['l'])
  record(s, 'x', ch, { ...clean, stars: 1 }, 0, addDays(d0, 1))
  expect(s.cmds.l.box).toBe(1)
})

test('streak', () => {
  const s = fresh()
  record(s, 'x', ch, clean, 0, '2026-01-01')
  record(s, 'x', ch, clean, 0, '2026-01-02')
  expect(s.streak).toBe(2)
  record(s, 'x', ch, clean, 0, '2026-01-05')
  expect(s.streak).toBe(1)
})
