import type { Challenge, World } from './types'
import { world1 } from './world1'

export const WORLDS: World[] = [world1]

/** One-line description per command, shown on the progress screen. */
export const DESC: Record<string, string> = {
  h: 'cursor left', l: 'cursor right', j: 'cursor down', k: 'cursor up',
  x: 'delete character', i: 'insert before cursor', '<Esc>': 'back to Normal mode',
  u: 'undo', ':w': 'write (save)', ':q': 'quit', ':wq': 'save and quit', ':q!': 'quit, discard changes',
}

export interface Ref { w: number; l: number; c: number; id: string; ch: Challenge }

/** Flat list of every challenge with a stable id: w{world}.l{lesson}.c{index}; boss is l=-1. */
export const ALL: Ref[] = WORLDS.flatMap((world, w) => [
  ...world.lessons.flatMap((lesson, l) => lesson.challenges.map((ch, c) => ({ w, l, c, id: `w${w}.l${l}.c${c}`, ch }))),
  { w, l: -1, c: 0, id: `w${w}.boss`, ch: world.boss },
])
export const byId = new Map(ALL.map(r => [r.id, r]))

/** Every taught command in curriculum order. */
export const COMMANDS: string[] = WORLDS.flatMap(w => w.lessons.flatMap(l => l.cmds))
