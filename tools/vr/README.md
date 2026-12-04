# G5 Social Studies VR kit (`tools/vr/`): one weekly VR page, with Lesson B of the week

Ported 2 Dec 2026 from the G4 SS kit (optima-4th-social-studies/tools/vr, "Field Files"), which came from the G3 kit ("Build the Diorama"). Same engine and 17 game types, restyled for **The Republic Gazette**.

Theme: **On Assignment** (VR). Ms. Avery, the Editor-in-Chief, sends the student, a Junior Editor, out on assignment. The student sends back ONE thing to Canvas. Badge = **Press Pass W**.
No headset: **Copy Desk**. The student types everything on the page: a game, a note for every build piece or scout stop, 2 checked sentences and a 3-sentence reflection. The **Copy my story** button gathers it all (Canvas assignment name at the top) for Canvas **Text Entry**. Stamp = **Copy Desk · CHECKED**. No video and no PDF on this path.
Pattern A = build, ONE photo. Pattern B = build in a place map, ONE video (30 s or less, 2 spoken sentences) explaining the build; only weeks marked `"walk": true` (30, 36) walk without a build. Weeks alternate strictly (17 A, 18 B, ...).

**Text only.** oao-audio-budget: G5 VR pages have no audio. week.json has no `voice`; check_vr fails if a voice line or audio file appears.

```
python3 check_vr.py weeks/WW/week.json                        # rules (0 FAIL)
python3 build_vr.py weeks/WW/week.json out/G5-SS-Week-WW-VR-mockup.html
python3 check_vr.py weeks/WW/week.json out/G5-SS-Week-WW-VR-mockup.html   # + reading load per path
node playtest_vr.js http://localhost:PORT/vr-WW.html 1150 out/pt          # serve over http (clipboard needs it)
node playtest_vr.js http://localhost:PORT/vr-WW.html 420 out/pt
python3 tools/vr/file_week.py WW        # from the repo root: vr-WW.html (repo mode) + assets/sparkle/vr-WW/img + engine copy
```

## The no-headset rules (settled 2 Dec 2026 on G5 ELA; new in this kit)
- **No video, no PDF.** check_vr fails a Copy Desk that mentions video, PDF, recording, a timer or a download, in week.json and in the built page.
- **Copy button.** `#vr-copy` stays off, and says why on the page, until all 4 checklist items are done. It copies headings + the Canvas assignment name + the game results, notes, sentences and reflection. If the clipboard is blocked, it shows the text selected and says Ctrl+C (Cmd+C on a Mac). Below it: 4 numbered steps (copy, Start Assignment, Text Entry + paste, Submit Assignment).
- **No guessing through** (engine/vr.js): every tap-to-answer game calls `api.miss(id)` on a wrong first answer. When the game ends, those cards come back in a **Recheck round**: each card leaves the pile only when it is right on the first try; a wrong pick sends it to the back. Choices reshuffle every round and every time a card returns (`mix()`, seeded per student). **Memory**: flipping can be luck, so every pair goes to the Recheck round. **Order**: a run with a wrong tap must be redone as a clean run (the tray reshuffles).
- **4+ choices** on every multiple-choice card (check_vr per game type). A **sort with fewer than 4 boxes** adds a second step: pick the reason (3 reasons, `reasons` + `reason` on each card).
- **Build it in words / Scout it in words**: one note per model (Pattern A) or stop (Pattern B), names only. Each note: 10+ words, a lesson detail (`studio.notes.terms`, minus any word already in the model or stop names, plurals included), and "because" or "stands for"; each note must be its own.
- **2 sentences**, each with every check lit (8+ words, capital, end mark, a lesson word), 20+ words in all.
- **3-sentence reflection**, 20+ words (noticed / hardest part, with "because" / next time); starters behind **Need help starting?**
- **Checklist** ticks game, notes, sentences, reflection. Stamp and Copy need all four.
- **No-game weeks** (`"nogame": true`, weeks 30, 33, 36): the Copy Desk uses `source` cards (calm lines from the lesson + 4-choice questions, same Recheck rule) instead of one of the 17 games. `source` does not count against the no-repeat rule.

## Files
- `engine/` (rg-vr-base.css, vr.css, vr.js, optima-logo.png): no week words. Repo copies go to `assets/sparkle/vr/`. Storage key `oao.g5ss.vr.<W>`.
- `weeks/WW/`: week.json, credits.json, img/<key>.jpg. Repo copies go to `assets/sparkle/vr-WW/img/`.
- `add_img.py WW key images/<file> "<credit line>"`: the ONLY way to add a picture. It takes an image already in the repo, resizes it and stores the credit line copied from that image's lesson. No downloads. No unlicensed `source-*` placeholders. No credited photo? Use an emoji `icon` (the hook card takes `icon` too).
- Ms. Avery = `images/rg/ms-avery-320.jpg`; help drawer = `images/vr-canvas-help-*.jpg` (copied from the G4 repo).
- `vr-assets.csv` + `vr-context.md`: copied from the G4 kit. Map and model names are checked against the CSV exactly. No costume/caricature/person models; objects stand for people.
- Hard limits (vr-context.md): no writing, labels or pictures in VR; every word lives in Canvas or on the page.
- `file_week.py`: G4's version (the G3 one is bigger only because of audio). Now copies every file in `img/`, as G3 did.
- Reading load: measured the G3 way (Ms. Avery's bubbles left out), on both paths. Warn above 450, FAIL above 520.
- Commit with explicit paths (`git commit -- <paths>`). Never `git add tools/vr` wholesale.

Copy Desk game per week (no repeats): 17 fill, 18 sort, 19 timeline, 20 order, 21 clue, 22 match, 23 panel, 24 route, 25 odd, 26 wheel, 27 regionmap, 28 dilemma, 29 memory, 31 checks, 32 calendar, 34 trade, 35 reveal. Weeks 30, 33, 36: source cards (no game).

## Builds show the idea (Porter, 3 Dec 2026)
"It doesn't have to be all model builds, just make sure it isn't dumb." Every week but the two deliberate walk weeks builds something that shows that
day's lesson; a scout walk past generic spots ("the front steps", "a doorway") is not allowed any more.
- check_vr.py: 3 to 8 kinds of models, 24 pieces at most (warn above 20), text pieces 3 at most (number/letter models, math signs incl. Dollar Sign,
  Label models, Whiteboards, the virtue books), a `why` on every model, a model count in "Done when". A Pattern B week with no build must be marked
  `"walk": true` with a `walkWhy` (30: the Holocaust/dignity lesson stays quiet; 36: the final presentation). On a build week the Copy Desk note is per model.
- Copy Desk choices are real Grade 5 mistakes: the checker fails filler choices ("Nothing", "Nobody", "A king", "The Herald"...), same-word give-aways
  in match/sort/route/memory, and any game string that reuses a lesson Fact-Check Room item or a unit-quiz item (3+ shared words = 60% of that item
  and half the string). Every key in source, dilemma, odd, reveal, panel and wheel stores `ksrc`, a line copied from the Lesson A or B page; the checker
  fails if it is not on the page.
- Reading load: under 650 words per path (warn above 580), measured as before.
- Titles and Canvas names never change: they are already in Canvas.
