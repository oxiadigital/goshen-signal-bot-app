# Changelog

All notable changes to the Goshen Signal Bot mobile app (single-file HTML app + Android APK) are documented here.
The app version is driven by the top `## [x.y.z]` heading below: `scripts/sync-version.mjs` copies it into
`www/index.html` (Settings -> About), the sibling `goshen-signal-bot-html-app/index.html`, `package.json`,
`README.md` and the generated Android `versionName` / `versionCode` — same auto-sync pattern as the Chrome extension.

## [1.1.1] - 2026-12-19

### Fixed
- **Journal resolver now resolves entries from closed entry/gale candles (same semantics as the earlier HTML app's `resolveJ`).** Ported the earlier algorithm: each entry is judged from `tg` (floored to the timeframe bucket) using **closed** candles only, flat candles (`c === o`) are skipped as refunds, smart-gale `skip` records the skipped level (`ev[].skip`, `e.sk[]`), leaves that candle **unplaced** and re-checks the next gale with the stake following orders really placed (`st*mu^placed`), `flip` trades the opposite side, and a skip with no gale left ends the cycle as `L` on the placed stakes. Rows render `W` / `G1` / `G2` / `L` / `?` with P/L and the skipped gale list (`G1 skipped`).
- **Entries stopped getting stuck unresolved.**
  - `isClosed()` no longer adds the old 2-minute `SKEW` look-ahead, so the still-forming candle is never judged as closed; entries stay pending until their candle actually closes (`ts + tf*60m <= now`).
  - `resolveAll()` now sizes the candle request from the **oldest** unresolved entry per pair/timeframe (up to the relay's 2000-bar window) instead of always asking for 300 bars, so hours-old entries resolve too, and it runs on the 15 s timer, Journal tab open, `visibilitychange`, `focus`, `online` and `pageshow`.
  - `fetchCandles()` normalizes candle timestamps to the timeframe bucket (and dedupes), so unaligned demo/fallback bars and older stored entries still match the entry candle by time.
  - Missing candles no longer wait ~33 hours: after a grace window (`max(3 min, (gale+2)*tf + 30 s)`) the row settles as `?` (hidden P/L) instead of staying `…`; candles beyond the relay history settle `?` immediately.
  - **No more unresolvable signals from a paused/closed feed:** `scan()` marks the signal with the localized "market closed" note and does not log an entry when the last closed candle is older than `tf*3 + 5` minutes; the Market scanner zeroes signals from stale candles the same way. (Fixes new journal rows created on weekends/paused feeds that never had a candle to resolve.)

### Code changes
```diff
  # index.html (fetchCandles)
- return d.candles.map(v=>({t:Date.parse(v.t),o:+v.o,h:+v.h,l:+v.l,c:+v.c})).filter(...);
+ const st=tf*60000,by={}; // bucket timestamps to the timeframe: p2p aligned, demo fallback unaligned
+ d.candles.forEach(v=>{const raw=Date.parse(v.t),c=+v.c;if(!isFinite(raw)||!isFinite(c))return;
+   const t=Math.floor(raw/st)*st,old=by[t];if(!old||raw>=old.raw)by[t]={raw,t,o:+v.o,h:+v.h,l:+v.l,c}});
+ return Object.values(by).sort((a,b)=>a.t-b.t).map(x=>({t:x.t,o:x.o,h:x.h,l:x.l,c:x.c}));

  # index.html (resolver)
- const isClosed=(x,tf)=>x.t+tf*60000<=Date.now()+SKEW;  SKEW=120000
+ const isClosed=(x,tf)=>x.t+tf*60000<=srv();
- resolveGroup: by={}; ts=e.tg; galeDecision; skip => e.r='L'; stake = st*mu^k; no '?' quick timeout
+ resolveGroup: tm/by; ts=floor(e.tg/st)*st; closed-only check ts+st<=now;
+   skip => ev.push({ts,k,skip:1}); skips.push(k); ts+=st; continue (unplaced, next gale re-checked)
+   dir=dec.d (flip); stake=e.st*Math.pow(e.mu,placed); result W/G{k}/L + pl; missing candle
+   after grace => e.r='?' and pl=0
- resolveAll: fetchCandles(a,+tf,300) per group
+ resolveAll: limit=min(2000,max(300,ceil((now-oldest)/st)+maxG+6)); fetch per pair/tf

  # index.html (stale feed gate + refresh hooks)
+ scan(): stale = now-last.t > (tf*3+5)*60000; LV.mk = bz ? busy : stale ? closed : ''; log only if v.d && !LV.mk
+ scanStep(): if(r.v && srv()-r.last > (tf*3+5)*60000){r.v.d=0;r.v.conf=0}
+ jrSync() on 15s interval, Journal tab open, visibilitychange, focus, online, pageshow

  # index.html (journal row)
+ skipText = e.sk array -> " · G1, G2 skipped"; skip ev rows show "HH:MM · G1 · skipped by smart gale (insurance)"
+ jrGaleSkipped key added for en/fr/es/pt
```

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
