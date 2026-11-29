import '@fontsource/vt323/latin-400.css'
import './style.css'
import { WORLDS, ALL, byId, COMMANDS, DESC, type Ref } from './data'
import type { ExTarget } from './data/types'
import { VimEditor, parseBuf, tokenize, keyName } from './editor'
import { load, persist, record, starsFor, dueCommands, mastery, accuracy, level, importSave, fresh, day, MASTER_DAYS, type Save } from './progress'
import { sfx, setSound } from './sound'

const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!
const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
const keyHtml = (keys: string[]) => keys.map(k => `<kbd>${esc(k)}</kbd>`).join('')

let save: Save = load()
setSound(save.settings.volume, save.settings.muted)
document.documentElement.dataset.theme = save.settings.theme

// ---------- shell ----------

const app = $('#app')
app.innerHTML = `
  <header class="bar">
    <button class="logo" data-nav="map">MODAL<span>DUNGEON</span></button>
    <nav>
      <button data-nav="map">Map</button>
      <button data-nav="progress">Progress</button>
      <button data-nav="settings">Settings</button>
    </nav>
    <div class="stats" id="stats"></div>
    <button id="mute" class="mute" aria-label="Toggle sound"></button>
  </header>
  <main id="screen"></main>
  <div id="editorHost" hidden></div>`

const editorHost = $('#editorHost')
const editor = new VimEditor(editorHost, {
  change: () => run?.check(),
  mode: m => run?.showMode(m),
  ex: cmd => run?.onEx(cmd),
})

function renderStats() {
  const lv = level(save.xp)
  $('#stats').innerHTML = `<span title="Level">LV ${lv}</span><span title="XP">${save.xp} XP</span><span title="Daily streak">🔥 ${save.streak}</span>`
  $('#mute').textContent = save.settings.muted ? '♪ off' : '♪ on'
}
$('#mute').onclick = () => {
  save.settings.muted = !save.settings.muted
  setSound(save.settings.volume, save.settings.muted)
  persist(save); renderStats()
  run?.refocus()
}
app.addEventListener('click', e => {
  const nav = (e.target as HTMLElement).closest<HTMLElement>('[data-nav]')?.dataset.nav
  if (nav) show(nav)
})

const screen = $('#screen')
function show(name: string) {
  run?.stop()
  run = null
  editorHost.hidden = true
  document.body.appendChild(editorHost)
  ;({ map: renderMap, progress: renderProgress, settings: renderSettings } as Record<string, () => void>)[name]?.()
  renderStats()
}

// ---------- progression ----------

const lessonDone = (w: number, l: number) => WORLDS[w].lessons[l].challenges.every((_, c) => save.best[`w${w}.l${l}.c${c}`])
const lessonStars = (w: number, l: number) => WORLDS[w].lessons[l].challenges.reduce((s, _, c) => s + (save.best[`w${w}.l${l}.c${c}`]?.stars ?? 0), 0)
const bossDone = (w: number) => !!save.best[`w${w}.boss`]
const worldOpen = (w: number) => w === 0 || bossDone(w - 1)
const lessonOpen = (w: number, l: number) => worldOpen(w) && (l === 0 || lessonDone(w, l - 1))
const bossOpen = (w: number) => worldOpen(w) && WORLDS[w].lessons.every((_, l) => lessonDone(w, l))

let reviewedThisSession = false

/** Up to 5 completed, unguided challenges covering commands that are due or weak. */
function reviewQueue(): Ref[] {
  const picked: Ref[] = []
  for (const cmd of dueCommands(save)) {
    const pool = ALL.filter(r => r.l >= 0 && save.best[r.id] && !r.ch.guided && r.ch.uses.includes(cmd) && !picked.includes(r))
    if (pool.length) picked.push(pool[Math.floor(Math.random() * pool.length)])
    if (picked.length >= 5) break
  }
  return picked
}

// ---------- map ----------

function renderMap() {
  const due = reviewedThisSession ? [] : reviewQueue()
  screen.innerHTML = `
    <section class="map">
      ${due.length ? `<div class="banner">⚔ Warm-up: ${due.length} review challenge${due.length > 1 ? 's' : ''} for ${[...new Set(due.flatMap(r => r.ch.uses))].slice(0, 6).map(c => `<kbd>${esc(c)}</kbd>`).join('')} before new rooms. <button class="btn" data-review>Start review</button></div>` : ''}
      <p class="help">Move with <kbd>j</kbd> <kbd>k</kbd>, enter with <kbd>Enter</kbd>.</p>
      ${WORLDS.map((world, w) => `
        <div class="floor ${worldOpen(w) ? '' : 'locked'}">
          <h2><span>Floor ${w + 1}</span> ${esc(world.name)}</h2>
          <ol class="rooms">
            ${world.lessons.map((lesson, l) => {
              const open = lessonOpen(w, l), done = lessonDone(w, l)
              return `<li><button class="room ${done ? 'done' : ''}" data-lesson="${w}.${l}" ${open ? '' : 'disabled'}>
                <span class="name">${esc(lesson.title)}</span>
                <span class="cmds">${lesson.cmds.map(c => `<kbd>${esc(c)}</kbd>`).join('')}</span>
                <span class="stars">${done ? starStr(lessonStars(w, l), lesson.challenges.length * 3) : open ? '▶' : '🔒'}</span>
              </button></li>`
            }).join('')}
            <li><button class="room boss ${bossDone(w) ? 'done' : ''}" data-boss="${w}" ${bossOpen(w) ? '' : 'disabled'}>
              <span class="name">☠ ${esc(world.boss.title)}</span><span class="cmds">boss</span>
              <span class="stars">${bossDone(w) ? '★'.repeat(save.best[`w${w}.boss`].stars) : bossOpen(w) ? '▶' : '🔒'}</span>
            </button></li>
          </ol>
        </div>`).join('')}
      <div class="floor locked"><h2><span>Floor ${WORLDS.length + 1}</span> Deeper floors are being dug…</h2></div>
    </section>`
  const buttons = [...screen.querySelectorAll<HTMLButtonElement>('button.room:not([disabled]), [data-review]')]
  const next = buttons.find(b => !b.classList.contains('done') || b.dataset.review !== undefined) ?? buttons[0]
  next?.focus()
  screen.onclick = e => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!b) return
    if (b.dataset.review !== undefined) return startReview(null)
    if (b.dataset.lesson) {
      const [w, l] = b.dataset.lesson.split('.').map(Number)
      startReview(() => playLesson(w, l))
    }
    if (b.dataset.boss) startReview(() => playBoss(Number(b.dataset.boss)))
  }
}

function starStr(got: number, max: number) {
  return `<span class="got">★ ${got}</span><span class="max">/${max}</span>`
}

/** Vim-style j/k menu navigation outside the editor. */
document.addEventListener('keydown', e => {
  if (run || e.target instanceof HTMLInputElement) return
  if (e.key !== 'j' && e.key !== 'k') return
  const list = [...screen.querySelectorAll<HTMLButtonElement>('button:not([disabled])')]
  const i = list.indexOf(document.activeElement as HTMLButtonElement)
  list[Math.max(0, Math.min(list.length - 1, i + (e.key === 'j' ? 1 : -1)))]?.focus()
  e.preventDefault()
})

// ---------- play ----------

interface Item { ref: Ref; intro?: { cmds: string[]; text: string } }
let run: Runner | null = null

function startReview(then: (() => void) | null) {
  const queue = reviewedThisSession ? [] : reviewQueue()
  if (!queue.length) { reviewedThisSession = true; return then ? then() : show('map') }
  run = new Runner('Warm-up review', queue.map(ref => ({ ref })), () => {
    reviewedThisSession = true
    then ? then() : show('map')
  })
}

function playLesson(w: number, l: number) {
  const lesson = WORLDS[w].lessons[l]
  const items = lesson.challenges.map((_, c): Item => ({ ref: byId.get(`w${w}.l${l}.c${c}`)! }))
  if (lesson.intro) items[0].intro = { cmds: lesson.cmds, text: lesson.intro }
  run = new Runner(`Floor ${w + 1} · ${lesson.title}`, items, () => show('map'))
}

function playBoss(w: number) {
  const b = WORLDS[w].boss
  sfx.boss()
  run = new Runner(`Floor ${w + 1} · Boss`, [{ ref: byId.get(`w${w}.boss`)!, intro: { cmds: [], text: `☠ ${b.title}. ${b.story} No hints.` } }], () => show('map'))
}

class Runner {
  i = 0
  keys: string[] = []
  started = 0
  lastKey = 0
  saved = ''
  hintUsed = false
  failures = 0
  combo = 0
  state: 'intro' | 'play' | 'done' = 'play'
  timer = 0
  results: number[] = []

  constructor(private title: string, private items: Item[], private onFinish: () => void) {
    screen.innerHTML = `
      <section class="play">
        <div class="top"><span class="title">${esc(title)}</span><span class="progress" id="pp"></span><span class="combo" id="combo"></span></div>
        <p class="prompt" id="prompt"></p>
        <div class="panes">
          <div class="pane"><div class="label">Buffer</div><div id="ed"></div></div>
          <div class="pane target"><div class="label">Target</div><pre id="target"></pre></div>
        </div>
        <div class="hud">
          <span class="mode" id="mode">NORMAL</span>
          <span class="keys" id="keys"></span>
          <span class="count" id="count"></span>
        </div>
        <div class="guide" id="guide"></div>
        <div class="msg" id="msg"></div>
        <div class="controls"><span><kbd>Tab</kbd> restart</span><span id="hintCtl"><kbd>Shift</kbd>+<kbd>Tab</kbd> hint <small>(caps at ★)</small></span></div>
        <div class="overlay" id="overlay" hidden></div>
      </section>`
    $('#ed').appendChild(editorHost)
    editorHost.hidden = false
    editorHost.addEventListener('keydown', this.onKey, true)
    document.addEventListener('keydown', this.onGlobalKey, true)
    this.timer = window.setInterval(() => this.tick(), 500)
    this.load()
  }

  get item() { return this.items[this.i] }
  get ch() { return this.item.ref.ch }
  get isBoss() { return this.item.ref.l === -1 }
  get failLimit() { return tokenize(this.ch.par).length * 2 + 6 }

  stop() {
    clearInterval(this.timer)
    editorHost.removeEventListener('keydown', this.onKey, true)
    document.removeEventListener('keydown', this.onGlobalKey, true)
  }

  load(keepHint = false) {
    const ch = this.ch
    if (!keepHint) { this.hintUsed = false; this.failures = 0 }
    this.keys = []
    this.started = 0
    this.lastKey = performance.now()
    this.saved = parseBuf(ch.undo?.[0] ?? ch.start).text
    $('#pp').textContent = this.items.length > 1 ? `${this.i + 1} / ${this.items.length}` : ''
    $('#prompt').textContent = ch.prompt
    $('#target').innerHTML = this.targetHtml()
    $('#guide').innerHTML = ch.guided ? `Type: ${keyHtml(tokenize(ch.par))}` : ''
    $('#msg').textContent = ''
    $('#overlay').hidden = true
    $('#hintCtl').hidden = this.isBoss
    $('#combo').textContent = this.combo > 1 ? `COMBO ×${this.combo}` : ''
    editor.load(ch)
    this.renderKeys()
    if (this.item.intro && !keepHint) return this.showIntro()
    this.state = 'play'
  }

  targetHtml() {
    const t = parseBuf(this.ch.target)
    const ex = this.ch.ex ? `<div class="ex">then <kbd>:${this.ch.ex}</kbd></div>` : ''
    if (t.cursor === null) return esc(t.text) + ex
    const c = t.cursor
    const onChar = c < t.text.length && t.text[c] !== '\n'
    return esc(t.text.slice(0, c)) + `<span class="cur">${onChar ? esc(t.text[c]) : ' '}</span>` + esc(t.text.slice(onChar ? c + 1 : c)) + ex
  }

  showIntro() {
    const intro = this.item.intro!
    this.state = 'intro'
    const o = $('#overlay')
    o.hidden = false
    o.innerHTML = `<div class="card intro">
      ${intro.cmds.length ? `<div class="newcmd">NEW: ${keyHtml(intro.cmds)}</div>` : ''}
      <p>${esc(intro.text)}</p>
      <p class="cta"><kbd>Enter</kbd> begin</p></div>`
    ;(document.activeElement as HTMLElement | null)?.blur()
  }

  refocus() { if (this.state === 'play') editor.focus() }

  onGlobalKey = (e: KeyboardEvent) => {
    // Vim keys the browser would otherwise grab. Ctrl-w/n/t cannot be intercepted, so the curriculum avoids them.
    if (e.ctrlKey && !e.metaKey && 'rdufbveoa['.includes(e.key.toLowerCase())) e.preventDefault()
    if (this.state === 'play') {
      if (e.key === 'Tab') return // handled by onKey when focused
      if (!editorHost.contains(document.activeElement)) editor.focus()
      return
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); e.stopPropagation()
      if (this.state === 'intro') { this.state = 'play'; $('#overlay').hidden = true; editor.focus() }
      else this.next()
    } else if (e.key === 'Tab' && this.state === 'done') {
      e.preventDefault(); e.stopPropagation()
      this.state = 'play'; this.load(true)
    } else if (e.key === 'Escape' && this.state === 'done') {
      e.preventDefault(); show('map')
    }
  }

  onKey = (e: KeyboardEvent) => {
    if (this.state !== 'play') { e.preventDefault(); e.stopPropagation(); return }
    if (e.key === 'Tab') {
      e.preventDefault(); e.stopPropagation()
      if (e.shiftKey) this.hint()
      else this.restart()
      return
    }
    const k = keyName(e)
    if (!k) return
    if (!this.started) this.started = performance.now()
    this.lastKey = performance.now()
    this.keys.push(k)
    sfx.key()
    this.renderKeys()
    // Mode/command-line state settles after Vim handles the key.
    setTimeout(() => { this.showMode(editor.mode); this.check() })
    if (this.keys.length > this.failLimit) setTimeout(() => this.fail('Too many keystrokes. Try a shorter route.'))
  }

  tick() {
    if (this.state === 'play' && !this.isBoss && !this.hintUsed && performance.now() - this.lastKey > 12000) $('#hintCtl').classList.add('glow')
  }

  showMode(m: string) {
    const label = editor.inCommandLine ? 'COMMAND' : m.replace('replace', 'REPLACE').toUpperCase()
    const el = $('#mode')
    el.textContent = `-- ${label} --`
    el.dataset.mode = label.split(' ')[0].toLowerCase()
  }

  renderKeys() {
    const par = tokenize(this.ch.par).length
    $('#keys').innerHTML = keyHtml(this.keys.slice(-14))
    $('#count').innerHTML = `<b>${this.keys.length}</b> / par ${par}`
    if (this.ch.guided) {
      const want = tokenize(this.ch.par)
      $('#guide').innerHTML = 'Type: ' + want.map((k, j) => `<kbd class="${j < this.keys.length ? (this.keys[j] === k ? 'ok' : 'bad') : ''}">${esc(k)}</kbd>`).join('')
    }
  }

  matches(cursorToo = true) {
    const t = parseBuf(this.ch.target)
    if (editor.text !== t.text) return false
    return !cursorToo || t.cursor === null || editor.cursor === t.cursor
  }

  check() {
    if (this.state !== 'play' || this.ch.ex || !this.keys.length) return
    if (editor.mode !== 'normal' || editor.inCommandLine) return
    if (this.matches()) this.complete()
  }

  onEx(cmd: ExTarget) {
    if (this.state !== 'play') return
    const dirty = editor.text !== this.saved
    if (cmd === 'q' && dirty) { sfx.error(); return this.say('E37: No write since last change (add ! to override)') }
    if (cmd === 'w' || cmd === 'wq') this.saved = editor.text
    setTimeout(() => {
      if (this.ch.ex === cmd && this.matches(false)) return this.complete()
      if (this.ch.ex === cmd) return this.fail(cmd === 'q!' ? 'Quit before finishing.' : 'The file does not match the target yet.')
      if (cmd === 'w') return this.say('"dungeon.txt" written')
      this.fail(this.ch.ex ? `This one wants :${this.ch.ex}` : 'You left the dungeon before finishing.')
    })
  }

  say(text: string) { $('#msg').textContent = text }

  hint() {
    if (this.isBoss) return
    const unlocked = this.failures > 0 || performance.now() - this.lastKey > 12000
    if (!unlocked) return this.say('Hints unlock after a failed attempt or a long pause.')
    this.hintUsed = true
    $('#hintCtl').classList.remove('glow')
    $('#guide').innerHTML = `${this.ch.hint ? esc(this.ch.hint) + ' ' : ''}Par: ${keyHtml(tokenize(this.ch.par))}`
  }

  restart() {
    this.combo = 0
    const hint = $('#guide').innerHTML
    this.load(true)
    if (this.hintUsed) $('#guide').innerHTML = hint
  }

  fail(why: string) {
    if (this.state !== 'play') return
    this.failures++
    this.combo = 0
    sfx.fail()
    const sec = $('.play')
    sec.classList.remove('shake'); void sec.offsetWidth; sec.classList.add('shake')
    const hint = $('#guide').innerHTML
    this.load(true)
    if (this.hintUsed) $('#guide').innerHTML = hint
    this.say(why + (this.isBoss ? '' : ' Hint unlocked: Shift+Tab.'))
  }

  complete() {
    this.state = 'done'
    const ch = this.ch
    const par = tokenize(ch.par)
    const ms = Math.round(performance.now() - (this.started || performance.now()))
    const stars = starsFor(this.keys.length, par.length, this.hintUsed)
    const r = { stars, keys: this.keys.length, ms, hint: this.hintUsed, guided: !!ch.guided }
    const clean = !r.hint && stars >= 2
    this.combo = clean ? this.combo + 1 : 0
    let xp = record(save, this.item.ref.id, ch, r, this.combo)
    if (this.isBoss) { save.xp += xp * 2; xp *= 3 }
    persist(save)
    renderStats()
    this.results.push(stars)
    sfx.win(stars)
    if (this.combo > 1) sfx.combo(this.combo)
    ;(document.activeElement as HTMLElement | null)?.blur()
    const last = this.i === this.items.length - 1
    const o = $('#overlay')
    o.hidden = false
    o.innerHTML = `<div class="card result">
      <div class="bigstars">${[1, 2, 3].map(n => `<span class="${n <= stars ? 'on' : ''}" style="animation-delay:${n * 90}ms">★</span>`).join('')}</div>
      <table class="cmp">
        <tr><th>You · ${this.keys.length}</th><td>${keyHtml(this.keys)}</td></tr>
        <tr><th>Par · ${par.length}</th><td>${keyHtml(par)}</td></tr>
      </table>
      <p class="meta">${(ms / 1000).toFixed(1)}s · +${xp} XP${this.combo > 1 ? ` · combo ×${this.combo}` : ''}${this.hintUsed ? ' · hint used' : ''}</p>
      <p class="cta"><kbd>Enter</kbd> ${last ? 'finish' : 'next'} <kbd>Tab</kbd> retry <kbd>Esc</kbd> map</p></div>`
    $('#combo').textContent = this.combo > 1 ? `COMBO ×${this.combo}` : ''
  }

  next() {
    if (this.i < this.items.length - 1) { this.i++; this.state = 'play'; this.load() }
    else { this.stop(); run = null; this.onFinish() }
  }
}

// ---------- progress ----------

function renderProgress() {
  const today = day()
  const mastered = COMMANDS.filter(c => mastery(save.cmds[c]) === 4).length
  const labels = ['unseen', 'learning', 'familiar', 'strong', 'mastered']
  screen.innerHTML = `
    <section class="progress-screen">
      <h2>Command mastery <small>${mastered} / ${COMMANDS.length} mastered</small></h2>
      <p class="help">A command is mastered after clean solves (no hint, 2+ stars) on ${MASTER_DAYS} different days. Review rounds bring back what is due.</p>
      <table class="mastery">
        <thead><tr><th>Key</th><th>Does</th><th>Mastery</th><th>Accuracy</th><th>Avg time</th><th>Next review</th></tr></thead>
        <tbody>${COMMANDS.map(c => {
          const st = save.cmds[c], m = mastery(st)
          return `<tr class="m${m}"><td><kbd>${esc(c)}</kbd></td><td>${esc(DESC[c] ?? '')}</td>
            <td><span class="meter">${[1, 2, 3, 4].map(n => `<i class="${n <= m ? 'on' : ''}"></i>`).join('')}</span> ${labels[m]}</td>
            <td>${st ? Math.round(accuracy(st) * 100) + '%' : '–'}</td>
            <td>${st ? (st.emaMs / 1000).toFixed(1) + 's' : '–'}</td>
            <td>${!st ? '–' : st.due <= today ? 'due' : st.due}</td></tr>`
        }).join('')}</tbody>
      </table>
    </section>`
}

// ---------- settings ----------

function renderSettings() {
  screen.innerHTML = `
    <section class="settings">
      <h2>Settings</h2>
      <label>Volume <input type="range" id="vol" min="0" max="1" step="0.05" value="${save.settings.volume}"></label>
      <h3>Save file</h3>
      <p class="help">Progress lives in this browser. Export a backup to keep it safe or move it to another machine.</p>
      <p><button class="btn" id="export">Export save</button> <label class="btn">Import save<input type="file" id="import" accept="application/json" hidden></label></p>
      <p><button class="btn danger" id="reset">Erase all progress</button></p>
      <p class="msg" id="smsg"></p>
    </section>`
  $<HTMLInputElement>('#vol').oninput = e => {
    save.settings.volume = Number((e.target as HTMLInputElement).value)
    setSound(save.settings.volume, save.settings.muted); persist(save); sfx.win(1)
  }
  $('#export').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(save, null, 1)], { type: 'application/json' }))
    a.download = `modal-dungeon-${day()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  $<HTMLInputElement>('#import').onchange = async e => {
    const f = (e.target as HTMLInputElement).files?.[0]
    if (!f) return
    try { save = importSave(await f.text()); persist(save); $('#smsg').textContent = 'Save imported.'; renderStats() }
    catch (err) { $('#smsg').textContent = `Import failed: ${(err as Error).message}` }
  }
  $('#reset').onclick = () => {
    if (!confirm('Erase all progress? Export a backup first if unsure.')) return
    save = fresh(); persist(save); reviewedThisSession = false; renderStats(); $('#smsg').textContent = 'Progress erased.'
  }
}

// ---------- boot ----------

if (!matchMedia('(any-pointer: fine)').matches) {
  app.innerHTML = `<div class="nokbd"><h1>MODAL<span>DUNGEON</span></h1><p>This dungeon is explored with a physical keyboard.</p><p>Come back on a desktop or laptop to learn Vim by typing real commands.</p></div>`
} else {
  show('map')
}

/** Test hook: load one challenge directly (used by the par-solution replay test). */
;(window as unknown as { __game: object }).__game = {
  ids: () => ALL.map(r => r.id),
  play(id: string) {
    show('map')
    run = new Runner('test', [{ ref: byId.get(id)! }], () => {})
  },
  done: () => run?.state === 'done',
  info: () => ({ text: editor.text, cursor: editor.cursor, mode: editor.mode, keys: run?.keys }),
}
