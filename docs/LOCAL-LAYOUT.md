# portfolio-sites: the folder as it was on the Mac, and where it went (2026-12-27)

The local folder was `agents/implementation/output/portfolio-dittos` (18 GB). It was pushed to GitHub as
`shreesha-j/portfolio-sites` and removed from the Mac on 2026-12-27. Its new home on the Mac is
`projects/frontend/rebuilds/portfolio-sites` (the old path is a shortcut to it).

## Where everything is now

| Part | Kept in | Get it back with |
|---|---|---|
| The nine sites, index, brief, check sheets, history (20 commits) | GitHub `shreesha-j/portfolio-sites` (private), branch `main` | `git clone git@github.com:shreesha-j/portfolio-sites.git` |
| Working files never in git: `sites/*/_work/` and `sites/*/_old/` (art candidates and renders, probes, references, older rounds; 4,741 files, 1.2 GB) | Google Drive of the owner's personal account, folder `portfolio-sites`, `portfolio-sites-working-files-2026-12-27.zip` (rclone remote `gdrive-personal:portfolio-sites`) | unzip at the repo root |
| The history before the author change | the same Drive folder, `portfolio-dittos-full-history-2026-12-27.bundle` | `git clone <bundle> portfolio-old` |
| Headless-Chrome caches and profiles (16.3 GB), the Hunyuan3D code and weights in `sites/sixg/_work/hy3d` (third-party, 1.1 GB), Python environments, logs | not kept | - |

The sites run from the repo alone. The local image models they were made with are in
`agents/implementation/output/studio-dots-agy/tools/inpaint-venv`, which stays on the Mac.

## Put it back

    cd ~/Documents/Work/temp/Local_project/projects/frontend/rebuilds
    mv portfolio-sites ~/.Trash/portfolio-sites-note
    git clone git@github.com:shreesha-j/portfolio-sites.git portfolio-sites
    cd portfolio-sites && python3 -m http.server 8563 --bind 127.0.0.1       # http://127.0.0.1:8563/

## How it was made

- 2026-12-22: nine portfolio sites rebuilt at the same time, one builder per site, all following `BRIEF.md`: same layout,
  grid, type, colours, motion, timing, scroll and hover behaviour, WebGL look and phone layout; only the identity changes
  ("Your Studio", own copy, generated or public-domain art; no copyrighted assets). Each builder captured the original
  in headless Chrome and compared side by side until the sheets matched (`sites/*/check/`). The main session reviewed
  every site and fixed the gaps.
- 2026-12-23 to 12-24: a second pass on haoqi, phantom and sixg (the sixg figure's face, cloth and trousers, six rounds),
  with the art made by local image models.
- 2026-12-27: history rewritten for GitHub (every author set to shreesha-j; the old commits carried the work email),
  pushed, working files to Drive, folder removed. Old `main` f4e0dec is `7c513fa` in the rewritten history (the README
  and this file come on top).
