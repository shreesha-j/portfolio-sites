# portfolio-sites

Nine portfolio websites rebuilt with the same layout, motion, timing, hover and scroll behaviour as the originals, under
one studio identity ("Your Studio") with our own copy and art. Projects #553-561, built 2026-12-22 to 12-24.

| # | Folder | Rebuilt from |
|---|---|---|
| 553 | `sites/lottie/` | lottie-portfolio.framer.website |
| 554 | `sites/justine/` | justinesoulie.fr |
| 555 | `sites/sixg/` | 6g-studio.com (with a 3D figure) |
| 556 | `sites/muhraufan/` | muhraufan.com |
| 557 | `sites/phantom/` | phantom.land (work grid) |
| 558 | `sites/haoqi/` | haoqi.design |
| 559 | `sites/siddhant/` | siddhantbaghel.com (hand scroll) |
| 560 | `sites/digitalpanda/` | digitalpanda.com |
| 561 | `sites/propagande/` | propagande.studio |

Each site folder has its own `README.md` (interactions, art and its sources, fonts, deliberate differences) and a
`check/` folder with the side-by-side sheets against the original. `index.html` links all nine; `BRIEF.md` is the brief
every builder followed.

## Run

    python3 -m http.server 8563 --bind 127.0.0.1      # in this folder
    open http://127.0.0.1:8563/                       # the index; each site at /sites/<folder>/

## Not in this repo

The working files of each site (`sites/*/_work/`, `sites/*/_old/`: art candidates, probes, references, older rounds) are
on Google Drive; headless-Chrome caches and the third-party Hunyuan3D copy were not kept. See
[`docs/LOCAL-LAYOUT.md`](docs/LOCAL-LAYOUT.md).

Private: the sites follow real designers' portfolios. Their names stay credited in each site's README.
