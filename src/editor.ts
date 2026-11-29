import { EditorView, lineNumbers, drawSelection, highlightActiveLine } from '@codemirror/view'
import { EditorState, Transaction } from '@codemirror/state'
import { history, isolateHistory } from '@codemirror/commands'
import { vim, Vim, getCM } from '@replit/codemirror-vim'
import { CUR, type Challenge, type ExTarget } from './data/types'

export function parseBuf(s: string) {
  const i = s.indexOf(CUR)
  return { text: s.replace(CUR, ''), cursor: i < 0 ? null : i }
}

/** Split Vim key notation into single keystrokes: "ci(<Esc>" -> ["c","i","(","<Esc>"]. */
export function tokenize(keys: string): string[] {
  return keys.match(/<(?:Esc|CR|BS|Tab|Space|C-.|Left|Right|Up|Down)>|./gs) ?? []
}

/** KeyboardEvent -> Vim notation, or null for keys we don't count (bare modifiers, Cmd shortcuts). */
export function keyName(e: KeyboardEvent): string | null {
  const k = e.key
  if (e.metaKey || ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Dead', 'Unidentified'].includes(k)) return null
  if (e.ctrlKey && k.length === 1) return `<C-${k.toLowerCase()}>`
  const named: Record<string, string> = { Escape: '<Esc>', Enter: '<CR>', Backspace: '<BS>', Tab: '<Tab>', ArrowLeft: '<Left>', ArrowRight: '<Right>', ArrowUp: '<Up>', ArrowDown: '<Down>' }
  if (named[k]) return named[k]
  return k.length === 1 ? k : null
}

type ExHandler = (cmd: ExTarget) => void
let onEx: ExHandler = () => {}
Vim.defineEx('write', 'w', () => onEx('w'))
Vim.defineEx('quit', 'q', (_cm, p) => onEx(p.argString?.trim() === '!' ? 'q!' : 'q'))
Vim.defineEx('wq', 'wq', () => onEx('wq'))
Vim.defineEx('xit', 'x', () => onEx('wq'))

export interface EditorEvents {
  change(): void
  mode(mode: string): void
  ex(cmd: ExTarget): void
}

/** Minimal-diff change from a to b, so undo restores the cursor near the edit like real Vim. */
function diff(a: string, b: string) {
  let s = 0
  while (s < a.length && s < b.length && a[s] === b[s]) s++
  let e = 0
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++
  return { from: s, to: a.length - e, insert: b.slice(s, b.length - e) }
}

export class VimEditor {
  view: EditorView
  mode = 'normal'

  constructor(parent: HTMLElement, private ev: EditorEvents) {
    this.view = new EditorView({ parent, state: this.state('') })
    onEx = cmd => this.ev.ex(cmd)
  }

  private state(doc: string) {
    return EditorState.create({
      doc,
      extensions: [
        vim({ status: false }),
        history(),
        lineNumbers(),
        drawSelection(),
        highlightActiveLine(),
        EditorView.updateListener.of(u => { if (u.docChanged || u.selectionSet) this.ev.change() }),
      ],
    })
  }

  load(ch: Challenge) {
    const start = parseBuf(ch.start)
    const states = [...(ch.undo ?? []), start.text]
    this.view.setState(this.state(states[0]))
    for (let i = 1; i < states.length; i++) {
      this.view.dispatch({
        changes: diff(states[i - 1], states[i]),
        annotations: [isolateHistory.of('full'), Transaction.userEvent.of('input')],
      })
    }
    this.view.dispatch({ selection: { anchor: start.cursor ?? 0 } })
    const cm = getCM(this.view)!
    this.mode = 'normal'
    cm.on('vim-mode-change', (e: { mode: string; subMode?: string }) => {
      this.mode = e.mode + (e.subMode ? ` ${e.subMode}` : '')
      this.ev.mode(this.mode)
    })
    this.ev.mode(this.mode)
    this.focus()
  }

  focus() { this.view.focus() }
  get text() { return this.view.state.doc.toString() }
  get cursor() { return this.view.state.selection.main.head }
  /** True while the : command line is open. */
  get inCommandLine() { return !!document.activeElement?.closest('.cm-vim-panel') }

}
