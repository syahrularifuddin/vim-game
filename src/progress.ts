import type { Challenge } from './data/types'

/** Leitner box -> days until next review. */
const INTERVAL = [0, 1, 2, 4, 8, 16]
export const MASTER_DAYS = 3

export interface CmdStat {
  attempts: number
  clean: number
  hints: number
  emaMs: number
  last: string
  box: number
  due: string
  /** Distinct days with a clean (no hint, >=2 stars, unguided) solve. */
  days: string[]
}

export interface Best { stars: number; keys: number; ms: number }

export interface Save {
  v: 1
  xp: number
  streak: number
  lastDay: string
  best: Record<string, Best>
  cmds: Record<string, CmdStat>
  pb: Record<string, number>
  daily: Record<string, number>
  examPassed: boolean
  settings: { muted: boolean; volume: number; theme: string; title: string }
}

export const fresh = (): Save => ({
  v: 1, xp: 0, streak: 0, lastDay: '', best: {}, cmds: {}, pb: {}, daily: {}, examPassed: false,
  settings: { muted: false, volume: 0.25, theme: 'green', title: '' },
})

export function day(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function addDays(s: string, n: number) {
  const [y, m, d] = s.split('-').map(Number)
  return day(new Date(y, m - 1, d + n))
}

export interface Result { stars: number; keys: number; ms: number; hint: boolean; guided: boolean }

export function starsFor(keys: number, par: number, hint: boolean) {
  const s = keys <= par ? 3 : keys <= Math.ceil(par * 1.5) ? 2 : 1
  return hint ? 1 : s
}

export const isClean = (r: Result) => !r.hint && !r.guided && r.stars >= 2

/** Apply a finished attempt to the save. Returns XP gained. */
export function record(save: Save, id: string, ch: Challenge, r: Result, combo: number, today = day()): number {
  const prev = save.best[id]
  if (!prev || r.stars > prev.stars || (r.stars === prev.stars && r.keys < prev.keys)) save.best[id] = { stars: r.stars, keys: r.keys, ms: r.ms }

  for (const cmd of ch.uses) {
    const st = save.cmds[cmd] ??= { attempts: 0, clean: 0, hints: 0, emaMs: r.ms, last: today, box: 0, due: today, days: [] }
    st.attempts++
    if (r.hint) st.hints++
    st.emaMs = Math.round(st.emaMs * 0.7 + r.ms * 0.3)
    if (isClean(r)) {
      st.clean++
      // Box advances at most once per day: spacing, not cramming, builds retention.
      if (!st.days.includes(today)) { st.days.push(today); st.box = Math.min(st.box + 1, INTERVAL.length - 1) }
      st.due = addDays(today, INTERVAL[st.box])
    } else if (!r.guided) {
      st.box = Math.min(st.box, 1)
      st.due = today
    }
    st.last = today
  }

  if (save.lastDay !== today) {
    save.streak = save.lastDay === addDays(today, -1) ? save.streak + 1 : 1
    save.lastDay = today
  }
  const xp = r.stars * 10 + Math.min(combo, 10) * 2
  save.xp += xp
  return xp
}

/** 0 unseen, 1 introduced, 2-3 clean on 1-2 days, 4 mastered. */
export function mastery(st?: CmdStat) {
  if (!st) return 0
  return st.days.length >= MASTER_DAYS ? 4 : 1 + st.days.length
}

export const accuracy = (st: CmdStat) => (st.attempts ? st.clean / st.attempts : 0)

/** Commands needing review now: due, or weak (low clean rate), most overdue first. */
export function dueCommands(save: Save, today = day()): string[] {
  return Object.entries(save.cmds)
    .filter(([, st]) => (st.due <= today && st.last < today) || (st.attempts >= 3 && accuracy(st) < 0.6))
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || accuracy(a[1]) - accuracy(b[1]))
    .map(([cmd]) => cmd)
}

export const level = (xp: number) => Math.floor(Math.sqrt(xp / 100)) + 1

const KEY = 'modal-dungeon.v1'

export function load(): Save {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...fresh(), ...JSON.parse(raw) } : fresh()
  } catch { return fresh() }
}

export function persist(save: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* private mode: progress lives for this tab only */ }
}

export function importSave(json: string): Save {
  const data = JSON.parse(json)
  if (data?.v !== 1 || typeof data.best !== 'object' || typeof data.cmds !== 'object') throw new Error('Not a Modal Dungeon save file')
  return { ...fresh(), ...data }
}
