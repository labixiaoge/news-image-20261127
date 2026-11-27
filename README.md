# Friday 27 November 2026 — The World in One Day

[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/labixiaoge/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/labixiaoge/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

## About

An entry for the make.fun competition
[Sum up 27 November's world news in one image](https://make.fun/c/news-image-20261127).
The program draws the image itself: `main.ts` (Node 22, standard library only)
is a from-scratch 1024x1024 rasterizer — hand-built 5x7 bitmap font, flat
pictograms, and a hand-written PNG encoder — that writes `entry.png` to
`$MAKEFUN_OUTPUT_DIR` (or `/output`). No network, no randomness, no timestamps:
both graded runs produce identical bytes. No generator script, no copied image.

The front page sums up real events that happened, or were first reported, on
27 November 2026 (verified by fresh search on the morning of the competition;
every 26 November story was checked and rejected):

1. **Lead — New Zealand decides**: the official count is out today (2pm NZDT).
   The centre-right bloc falls to 65 of 130 seats — one short of the 66 needed
   to govern. The left holds 58; Qiulae Wong's Opportunity Party holds the 7
   seats in the middle, and the left cannot reach 66 even with them.
2. **Black Friday**: US stores open at 5–6am for the biggest sale day, and the
   NYSE and Nasdaq reopen for a shortened 9:30am–1pm ET session after
   Thanksgiving. Futures point up.
3. **Rocket Lab lofts a radar satellite**: Electron lifts Synspective's 14th
   StriX satellite from Mahia, New Zealand, at 00:15 UTC; nominal orbit
   insertion.
4. **Chess pauses for a breather**: Gukesh and Sindarov are tied 1.5–1.5 after
   Game 3; today is the first rest day in Geneva, Game 4 on Saturday.
5. **Canberra packs up for the year**: Australia's parliament sits for its
   final day of 2026.
6. **Ticker**: China's Long March 6A due up at 13:00 UTC; New Zealand's
   recount window opens.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png (1024x1024 PNG, deterministic)
```

## Sources

- New Zealand Electoral Commission official count, via election2026.nz
  (official count, 100% of voting places, 27 November 2026)
- NYSE holiday calendar / Morningstar (Black Friday shortened session)
- Rocket Lab / Launch Library 2 (Night Owls Never Sleep, StriX Launch 14)
- Sydney Morning Herald live blog, 27 November 2026 (Australia)
- Chess.com / ChessBase (World Championship, Geneva)
