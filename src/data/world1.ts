import type { World } from './types'

export const world1: World = {
  name: 'Survival',
  lessons: [
    {
      title: 'Left and right',
      cmds: ['h', 'l'],
      intro: 'You start in Normal mode, where keys move the cursor: h goes left, l goes right.',
      challenges: [
        { prompt: 'Move onto the e.', start: 'a‸bcde', target: 'abcd‸e', par: 'lll', uses: ['l'], guided: true },
        { prompt: 'Move back onto the l.', start: 'gold ‸coins', target: 'go‸ld coins', par: 'hhh', uses: ['h'], guided: true },
        { prompt: 'Move onto the d.', start: '‸sword', target: 'swor‸d', par: 'llll', uses: ['l'] },
        { prompt: 'Move onto the a in "bat".', start: 'rat bat ‸cat', target: 'rat b‸at cat', par: 'hhh', uses: ['h'] },
        { prompt: 'Move onto the n.', start: 'r‸une', target: 'ru‸ne', par: 'l', uses: ['l'] },
      ],
    },
    {
      title: 'Up and down',
      cmds: ['j', 'k'],
      intro: 'j moves down a line and k moves up. Think of j as an arrow hooking downward.',
      challenges: [
        { prompt: 'Move down to the c.', start: '‸a\nb\nc', target: 'a\nb\n‸c', par: 'jj', uses: ['j'], guided: true },
        { prompt: 'Move up to "north".', start: 'north\n‸south', target: '‸north\nsouth', par: 'k', uses: ['k'], guided: true },
        { prompt: 'Move up to the n in "one".', start: 'one\ntwo\nthree\nf‸our', target: 'o‸ne\ntwo\nthree\nfour', par: 'kkk', uses: ['k'] },
        { prompt: 'Reach the x.', start: '‸...\n...\n..x', target: '...\n...\n..‸x', par: 'jjll', uses: ['j', 'l'] },
        { prompt: 'Reach the $.', start: '##‸#\n#..\n$..', target: '###\n#..\n‸$..', par: 'jjhh', uses: ['j', 'h'] },
      ],
    },
    {
      title: 'Delete a character',
      cmds: ['x'],
      intro: 'x deletes the character under the cursor.',
      challenges: [
        { prompt: 'Delete the extra t.', start: 'cat‸t', target: 'cat', par: 'x', uses: ['x'], guided: true },
        { prompt: 'Delete the stray x.', start: '‸xdoor', target: 'door', par: 'x', uses: ['x'] },
        { prompt: 'Make it "goblin".', start: '‸goblinn', target: 'goblin', par: 'llllllx', uses: ['x', 'l'] },
        { prompt: 'Make it "sword".', start: 'sswor‸d', target: 'sword', par: 'hhhhx', uses: ['x', 'h'] },
        { prompt: 'Make the second line "ok".', start: 'fine\n‸oxk', target: 'fine\nok', par: 'lx', uses: ['x', 'l'] },
      ],
    },
    {
      title: 'Insert mode',
      cmds: ['i', '<Esc>'],
      intro: 'i switches to Insert mode so you can type before the cursor. Esc (or Ctrl-[) returns to Normal mode.',
      challenges: [
        { prompt: 'Make it "Hello", then press Esc.', start: 'H‸llo', target: 'Hello', par: 'ie<Esc>', uses: ['i', '<Esc>'], guided: true },
        { prompt: 'Make it "the dungeon".', start: '‸dungeon', target: 'the dungeon', par: 'ithe <Esc>', uses: ['i', '<Esc>'] },
        { prompt: 'Make it "dragon".', start: 'dr‸gon', target: 'dragon', par: 'ia<Esc>', uses: ['i', '<Esc>'] },
        { prompt: 'Make it "a key".', start: 'a k‸y', target: 'a key', par: 'ie<Esc>', uses: ['i', '<Esc>'] },
        { prompt: 'Fix "torh" on the first line.', start: 'torh\n‸light', target: 'torch\nlight', par: 'klllic<Esc>', uses: ['i', '<Esc>', 'k', 'l'] },
      ],
    },
    {
      title: 'Undo',
      cmds: ['u'],
      intro: 'u undoes the last change. Each press goes one step further back.',
      challenges: [
        { prompt: 'Someone broke the gate. Undo it.', start: '‸BROKEN the gate', target: 'the gate', undo: ['the gate'], par: 'u', uses: ['u'], guided: true },
        { prompt: 'Restore "Wizard".', start: '‸izard', target: 'Wizard', undo: ['Wizard'], par: 'u', uses: ['u'] },
        { prompt: 'Two changes were made. Restore "fire".', start: '‸re', target: 'fire', undo: ['fire', 'ire'], par: 'uu', uses: ['u'] },
        { prompt: 'Restore "shield".', start: 's‸xhield', target: 'shield', undo: ['shield'], par: 'u', uses: ['u'] },
      ],
    },
    {
      title: 'Save and quit',
      cmds: [':w', ':q'],
      intro: 'Type :w then Enter to write (save) the file, and :q then Enter to quit.',
      challenges: [
        { prompt: 'Save the file.', start: '‸notes', target: 'notes', ex: 'w', par: ':w<CR>', uses: [':w'], guided: true },
        { prompt: 'Quit. Nothing has changed, so :q is safe.', start: '‸notes', target: 'notes', ex: 'q', par: ':q<CR>', uses: [':q'], guided: true },
        { prompt: 'Make it "torch", then save.', start: 'torch‸h', target: 'torch', ex: 'w', par: 'x:w<CR>', uses: ['x', ':w'] },
        { prompt: 'Make it "gem", save, then quit.', start: 'ge‸mm', target: 'gem', ex: 'q', par: 'x:w<CR>:q<CR>', uses: ['x', ':w', ':q'], hint: ':q refuses to quit while there are unsaved changes.' },
      ],
    },
    {
      title: 'Save-quit and rage-quit',
      cmds: [':wq', ':q!'],
      intro: ':wq saves and quits in one go. :q! quits and throws away unsaved changes.',
      challenges: [
        { prompt: 'Make it "key", then save and quit.', start: 'key‸y', target: 'key', ex: 'wq', par: 'x:wq<CR>', uses: ['x', ':wq'], guided: true },
        { prompt: 'Someone scribbled on the file. Quit without saving.', start: '‸GARBAGE clean file', target: 'GARBAGE clean file', undo: ['clean file'], ex: 'q!', par: ':q!<CR>', uses: [':q!'], guided: true },
        { prompt: 'Make it "ring", then save and quit.', start: 'r‸ng', target: 'ring', ex: 'wq', par: 'ii<Esc>:wq<CR>', uses: ['i', '<Esc>', ':wq'] },
        { prompt: 'You wrecked the scroll. Bail out without saving.', start: '‸oll', target: 'oll', undo: ['scroll'], ex: 'q!', par: ':q!<CR>', uses: [':q!'] },
      ],
    },
    {
      title: 'Practice: survival kit',
      cmds: [],
      challenges: [
        { prompt: 'Make it "The king", then save and quit.', start: '‸Thhe kng', target: 'The king', ex: 'wq', par: 'lxllllii<Esc>:wq<CR>', uses: ['l', 'x', 'i', '<Esc>', ':wq'] },
        { prompt: 'Make the last line "exit".', start: '‸maze\n\nexxit', target: 'maze\n\nexit', par: 'jjlx', uses: ['j', 'l', 'x'] },
        { prompt: 'Restore the original, then quit.', start: 'lo‸t', target: 'loot', undo: ['loot'], ex: 'q', par: 'u:q<CR>', uses: ['u', ':q'] },
        { prompt: 'Make it "hp: 10".', start: 'h‸p: 0', target: 'hp: 10', par: 'llli1<Esc>', uses: ['l', 'i', '<Esc>'] },
      ],
    },
  ],
  boss: {
    title: 'The Gatekeeper',
    story: 'The gate config is corrupted. Fix all three lines, then save and quit.',
    prompt: 'Fix: open, false, brass. Then :wq.',
    start: '‸[gate]\nopn = flase\nlock = brasss',
    target: '[gate]\nopen = false\nlock = brass',
    ex: 'wq',
    par: 'jllie<Esc>llllllxlil<Esc>jlx:wq<CR>',
    uses: ['h', 'j', 'k', 'l', 'x', 'i', '<Esc>', ':wq'],
  },
}
