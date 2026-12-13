# Vendored skills

These skills are third-party, copied in unchanged on 2026-12-13. Don't edit them in
place: changes get lost on the next update. Put project-specific guidance in
`CLAUDE.md` / `DESIGN.md` instead.

| Folder(s) | Upstream | Pinned commit | Version | License |
|---|---|---|---|---|
| `impeccable/` + `../agents/impeccable-*.md` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (its `.claude/` build) | `6a5c946` (2026-12-12) | skill 4.13.8, engine 0.1.42 | Apache-2.0 (`impeccable/LICENSE`, `impeccable/NOTICE.md`) |
| `animate/`, `animation-performance/`, `animation-vocabulary/`, `apple-design/`, `ask-emil/`, `ask-sonner/`, `break-ui/`, `choreograph/`, `emil-design-eng/`, `find-animation-opportunities/`, `fix-layout-shift/`, `gestures/`, `improve-animations/`, `interrupt-ui/`, `learn-taste/`, `mobile-native/`, `pick-ui-library/`, `prototype/`, `remove-animations/`, `review-animations/` | [emilkowalski/skills](https://github.com/emilkowalski/skills) (`skills/`) | `8191efe` (2026-12-10) | — | MIT (below) |

## Installed as a plugin instead

**Taste-skill** ([Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill), MIT) is
1,600+ files and 39 MB of photos, icons and demo pages, so it isn't copied in. It's
declared in `.claude/settings.json` (`extraKnownMarketplaces` + `enabledPlugins`). It
installs to `~/.claude/plugins/`, outside the repo. Call it as
`/taste-skill:design-taste-frontend`.

- Install: trusting this folder adds the taste-skill marketplace, but it may not install
  the plugin itself. If `/taste-skill:design-taste-frontend` doesn't show up in the `/`
  menu, run `/plugin install taste-skill@taste-skill`, then start a new session.
- Update: `/plugin update`. It isn't pinned. To hold everyone on one version, add
  `"ref": "<full commit id>"` to its `source` in `settings.json`. The version reviewed
  when it was added was tasteskill 2.5.1 at `952435f63acece7d2fcb4b4d3c1786c1c43603e0`.
- Opt out for yourself only: set `"taste-skill@taste-skill": false` under
  `enabledPlugins` in `.claude/settings.local.json` (git-ignored).
- Its one hook (a Stop hook that runs `scripts/gate.mjs`) is declared in its own
  `SKILL.md`. It only runs while the skill is active, and it exits at once unless a
  taste build (`.taste-skill/build.json`) is in progress.

## Deliberately left out

- **Impeccable's hooks** (its `.claude/settings.json`). They run after every Edit/Write and on
  every stop, in every session. The first run downloads a native engine binary from the
  project's GitHub releases into `~/.impeccable/` (checked against
  `impeccable/scripts/engine-checksums.txt` first). The skill works without the hooks. The
  same binary is still downloaded the first time a command such as
  `/impeccable shot` needs it. To turn the hooks on, run `npx impeccable install`
  (choose project scope) or copy the `hooks` block from upstream's `.claude/settings.json`.
- **Emil's `write-swift` and `animate-expo`**: they cover native iOS and React Native. This
  repo has neither.

## Runtime needs

- Impeccable's launcher: `sh` (Git Bash) or `scripts/impeccable.cmd` on Windows; network
  on first use to fetch the engine.
- Taste-skill's scripts (plugin): Node 22+, Chrome/Edge/Chromium (`CHROME_PATH` if non-standard),
  optional ffmpeg. They install nothing; fonts and extra photos/icons are fetched online.
  They run from the project folder, so they use the Node that `package.json` pins (22.x).
  With nvm-windows, "Node.js v22.x.x is not installed" means run `nvm install 22`.
- Emil's `/fix-layout-shift`: a browser, plus `playwright-core`, which it adds as a dev
  dependency (ask first, per the Hard Rules), and ffmpeg for its side-by-side videos.
- ffmpeg is a system program, so install it once per machine, not in this project. The
  skills need its `libx264` and `libwebp` encoders, which the common builds include.
  Windows: `winget install Gyan.FFmpeg.Essentials`. macOS: `brew install ffmpeg`. Then
  restart your editor so it sees the new PATH.
- When committing on Windows, keep the launcher executable for macOS/Linux:
  `git add --chmod=+x .claude/skills/impeccable/scripts/impeccable`.

## Updating

```sh
git clone --depth 1 https://github.com/pbakaus/impeccable /tmp/impeccable
git clone --depth 1 https://github.com/emilkowalski/skills /tmp/emil-skills
# Replace each folder above with its upstream copy (same folder names), read the
# diff before committing, then update the commits in the table.
```

## Emil Kowalski skills: MIT License

```
MIT License

Copyright (c) 2026 Emil Kowalski

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
