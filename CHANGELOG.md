# Changelog

All notable changes to the Goshen Signal Bot mobile app (single-file HTML app + Android APK) are documented here.
The app version is driven by the top `## [x.y.z]` heading below: `scripts/sync-version.mjs` copies it into
`www/index.html` (Settings -> About), the sibling `goshen-signal-bot-html-app/index.html`, `package.json`,
`README.md` and the generated Android `versionName` / `versionCode` — same auto-sync pattern as the Chrome extension.

## [1.1.0] - 2026-12-18

### Fixed
- **Screen layout was cut off on the right on Android phones.** Grid/flex children had `min-width:auto`, so the signal hero card (score ring + meta columns) forced the whole page wider than the viewport (372px on a 360px screen). All containers can now shrink (`min-width:0` on `.v>*`, `.card`, `.hr`, `.meta`, `.sigrow`, `.cdr`, `.row`, `.chips`, `#tfs`), the hero uses `auto minmax(0,1fr)` with truncating meta values, chips/timeframes wrap instead of clipping, the error banner wraps long relay URLs, and a <=350px breakpoint compacts the header and score ring.
- **Latest candle touched the chart card border.** `chart()` now reserves a 12px horizontal inset inside the canvas (`padX=12*r`), scales the last 60 candles to the inset plot width and clamps FVG bands to it.
- **Journal did not match the extension (v1.13.13).** Ported `jrRow`, `dayStats` and `drawJBook`: broker-settled rows (`won ✓ / lost ✗ (broker)`), `x.k` gale indexes, `x.win`, localized `▲`/`▼` + `✓`/`✗`, `pl` hidden for `?`/unresolved, `Entry at HH:MM · waiting for candle` detail, `miss` text and "Resolved N · Entry win rate ... (Break-even ...)" summary. Records is a plain card (removed the collapsible `#jrc` / duplicate `#st3`) with day groups (`.jbday`) and per-day `.jbstat` net lines.
- **Score ring `/100` label overlapped the score number.**

### Changed
- **App version is synced from this changelog (1.1.0).** Settings -> About now shows `#ver` filled from the top changelog heading; the Android build workflow runs `scripts/sync-version.mjs` before building. The journal/engine behavior matches Chrome extension v1.13.13.

### Code changes
```diff
  # index.html (CSS)
+ html,body{max-width:100%;overflow-x:clip}
+ .v{display:grid;gap:12px;min-width:0}.v>*{min-width:0}
+ .card{...;min-width:0}
+ .hero{grid-template-columns:auto minmax(0,1fr);...}.hr{...;min-width:0}
+ .meta{display:flex;flex-wrap:wrap;gap:8px 18px;min-width:0}
+ #tfs{display:flex;flex-wrap:wrap;gap:6px;min-width:0}
- #sc small{...;margin-top:-14px}
+ #sc small{...;margin-top:-2px}
+ @media(max-width:350px){...;.hero{gap:12px}#sc{width:98px;height:98px;font-size:27px}.pill{...}}

  # index.html (chart)
- const v=c.slice(-60),...,sx=W/v.length,y=p=>H-(p-lo)/((hi-lo)||1)*(H-16*r)-8*r;
+ const v=c.slice(-60),...,padX=12*r,padY=10*r,plotW=Math.max(1,W-padX*2),sx=plotW/v.length,xAt=i=>padX+i*sx+sx/2;
+ const y=p=>H-padY-(p-lo)/((hi-lo)||1)*(H-padY*2);
- x.fillRect(X,y(g.hi),W-X,...)
+ x.fillRect(X,y(g.hi),Math.max(0,W-padX-X),...)

  # index.html (journal)
+ function jrRow(e){ ... x.k != null ? x.k : i, x.o == null || x.c == null -> won/lost (broker),
+   x.win != null ? !!x.win : ..., plText only for resolved rows, miss text ... }
+ function dayStats(entries){ ... <div class="jbstat">W .. · G1 .. · G2 .. · L ..<br>Net with gale .. · without gale ..</div> }
  <div class="card"><h3 data-i="jrRecords"></h3><div class="set">...</div><div id="jbl"></div></div>
- <details class="card" id="jrc" open>...<div class="m" id="st3"></div>...</details>
+ .jbday / .jbstat CSS, per-day wrappers in #jbl

  # index.html (version)
- <div class="kv"><span data-i="version"></span><b>1.0.0</b></div>
+ <div class="kv"><span data-i="version"></span><b id="ver">1.1.0</b></div>
+ scripts/sync-version.mjs            # reads the top heading of CHANGELOG.md and stamps HTML/package.json/README/android
+ CHANGELOG.md                        # this file (mirrored in goshen-signal-bot-html-app/)
+ AGENTS.md                           # agent instructions: always bump CHANGELOG.md + run version:sync
+ ../AGENTS.md, ../goshen-signal-bot-html-app/AGENTS.md   # same rules for the app root and HTML source
~ .github/workflows/build-apk.yml     # runs scripts/sync-version.mjs before and after `cap add android`
```

## [1.0.0] - 2026-12-09

### Added
- Initial Goshen Signal Bot Android app: single-file HTML app (`index.html`) wrapped with Capacitor, signal/market/journal/settings tabs, relay feed via Open Feed, gale plan, backtest and local journal.
