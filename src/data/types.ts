/** Cursor marker used in start/target buffers. The cursor sits ON the character after it. */
export const CUR = '‸'

export type ExTarget = 'w' | 'q' | 'wq' | 'q!'

export interface Challenge {
  /** Short instruction shown above the editor. */
  prompt: string
  /** Starting buffer. Must contain exactly one ‸ (cursor). */
  start: string
  /** Target buffer. With ‸ the cursor must match too; without it only the text is compared. */
  target: string
  /** Optimal keystrokes in Vim notation: <Esc> <CR> <C-r> etc. */
  par: string
  /** Commands this challenge exercises; feeds per-command stats and review selection. */
  uses: string[]
  /** Show the par keys on screen (first attempt at a new command). */
  guided?: boolean
  /** Challenge completes when this ex command runs with the buffer matching target text. */
  ex?: ExTarget
  /** Earlier buffer states, oldest first, loaded into undo history before the challenge starts. */
  undo?: string[]
  /** Extra hint text; the par solution is always shown as the final hint. */
  hint?: string
}

export interface Lesson {
  title: string
  /** New commands introduced here (empty for mixed practice). */
  cmds: string[]
  /** One-sentence explanation shown before the first challenge. */
  intro?: string
  challenges: Challenge[]
}

export interface World {
  name: string
  lessons: Lesson[]
  boss: Challenge & { title: string; story: string }
}
