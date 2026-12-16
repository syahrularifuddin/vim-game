# Modal Dungeon

[![Website](https://img.shields.io/badge/website-vim.halosyahrul.com-2f6f4e?style=flat-square&logo=googlechrome&logoColor=white)](https://vim.halosyahrul.com)
[![Deploy](https://img.shields.io/github/actions/workflow/status/syahrularifuddin/vim-game/deploy.yml?branch=main&label=deploy&style=flat-square)](https://github.com/syahrularifuddin/vim-game/actions/workflows/deploy.yml)
[![Version](https://img.shields.io/github/package-json/v/syahrularifuddin/vim-game?style=flat-square)](https://github.com/syahrularifuddin/vim-game/blob/main/package.json)
[![TypeScript](https://img.shields.io/github/package-json/dependency-version/syahrularifuddin/vim-game/dev/typescript?style=flat-square&logo=typescript&logoColor=white&label=TypeScript&color=3178C6)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/github/package-json/dependency-version/syahrularifuddin/vim-game/dev/vite?style=flat-square&logo=vite&logoColor=white&label=Vite&color=646CFF)](https://vite.dev)
[![CodeMirror](https://img.shields.io/github/package-json/dependency-version/syahrularifuddin/vim-game/codemirror?style=flat-square&label=CodeMirror&color=D30707)](https://codemirror.net)
[![Vim](https://img.shields.io/badge/Vim-keybindings-019733?style=flat-square&logo=vim&logoColor=white)](https://github.com/replit/codemirror-vim)
[![Playwright](https://img.shields.io/github/package-json/dependency-version/syahrularifuddin/vim-game/dev/@playwright/test?style=flat-square&logo=playwright&logoColor=white&label=Playwright&color=2EAD33)](https://playwright.dev)

A browser game that teaches Vim through muscle memory. You type real Vim keystrokes into a real Vim emulator ([CodeMirror 6](https://codemirror.net) + [`@replit/codemirror-vim`](https://github.com/replit/codemirror-vim)), beat par keystroke counts, and come back for spaced-repetition reviews until every command sticks.

Live at https://vim.halosyahrul.com.

## Develop

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests + par-solution replay in Chromium, Firefox, WebKit
npm run build      # static site in dist/
```

## Add a challenge

Challenges are plain data in `src/data/world*.ts`:

```ts
{ prompt: 'Make it "dragon".', start: 'dr‸gon', target: 'dragon', par: 'ia<Esc>', uses: ['i', '<Esc>'] }
```

- `‸` marks the cursor (it sits on the character after it). Leave it out of `target` to compare text only.
- `par` is the optimal solution in Vim notation (`<Esc>`, `<CR>`, `<C-r>`).
- `ex: 'wq'` completes the challenge when that command runs; `undo: [...]` preloads undo history.

`npm test` replays every par solution through the editor and fails if any challenge cannot be solved as written.

## Deploy

Every push to `main` runs CI, builds a Docker image (static build served by nginx), pushes it to GHCR, and rolls it out to `/opt/vim-game` on the VPS through the shared [deploy-vps workflow](https://github.com/syahrularifuddin/workflows). halosyahrul.com's Caddy proxies `vim.halosyahrul.com` to the `vim-web` container over the shared `edge` network and handles HTTPS and compression. nginx sets long cache headers on hashed `/assets/*` and `no-cache` on `index.html`.

Redeploy `main` without a new commit:

```sh
./scripts/redeploy.sh
```

Needs repository secrets `VPS_HOST`, `VPS_USER` and `VPS_SSH_KEY`.

## Pull requests

CI (`Check`, `Par Tests`) runs on every PR, then an LLM reviewer posts a review and the `AI Review` status. Setup is in [syahrularifuddin/workflows](https://github.com/syahrularifuddin/workflows#callers).

## License

MIT. See [LICENSE](LICENSE).
