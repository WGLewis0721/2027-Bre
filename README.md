# 2027-Bre

A one-page, scroll-driven gift that introduces Bre to YearOS, her 2027 operating system for the Mac. As she scrolls, the page says hello, gives her a tour of the app, and lets her watch the setup questions answer themselves. It also shows the app changing colors. It ends with one button that copies a setup prompt for her Claude or ChatGPT, and her AI does the rest.

Live at **https://bre.graymatterdigitalsolutions.com**. It is not linked from any other site, and it asks search engines not to index it.

## What's here

| Path | What it is |
| --- | --- |
| `index.template.html` | The page. Edit this, not `index.html`. |
| `prompt.txt` | The setup prompt the button copies. |
| `scripts/build.py` | Builds `index.html` from the template and the prompt. |
| `index.html` | The built page. |
| `assets/site.css`, `assets/site.js` | Styles and the scroll effects. No libraries, no trackers, no outside requests. |
| `assets/fonts/` | Bodoni Moda (SIL Open Font License, in `OFL.txt`). |
| `photos/`, `shots/` | Photographs from Pexels and screenshots of the app. |
| `og.jpg` | The image that shows when the link is texted or shared. |
| `worker/index.mjs`, `wrangler.jsonc` | The Cloudflare Worker that serves the page. |

## Changing it

1. Edit `index.template.html`, `prompt.txt`, or a file in `assets/`.
2. Run `python3 scripts/build.py`.
3. Commit and push to the branch the Worker serves (`claude/cool-galileo-9cmhfe`, set as `BRANCH` in `wrangler.jsonc`).

The live page updates within about two minutes.

To preview it locally, run `python3 -m http.server 8765` in this folder, then open http://127.0.0.1:8765.

## How it's served

The Worker `bre-2027` on Cloudflare reads each file from this repository on GitHub and caches it briefly: one minute for the page, ten minutes for styles and scripts, an hour for photos. It also adds `noindex`, a strict content security policy and other privacy headers. Deploying the Worker is only needed when `worker/index.mjs` or the branch changes (`npx wrangler deploy`).

## The scroll effects

Each tall `[data-scene]` section has a frame that sticks to the screen while the page scrolls. `site.js` gives each scene a progress value from 0 to 1 and drives the effects from it:

- the hello crossfades
- the manifesto lights up word by word
- the app window tilts into place
- the pillars scroll sideways
- the setup questions type their answers
- the theme section blends between four palettes

With Reduce Motion turned on, nothing zooms, tilts or slides. The content still follows the scroll.
