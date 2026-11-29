# Modal Dungeon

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

CI (`Check`, `Par Tests`) runs on every PR, then an LLM reviewer posts a review and the `AI Review` status. Setup is in [.github/AI_REVIEW.md](.github/AI_REVIEW.md).
