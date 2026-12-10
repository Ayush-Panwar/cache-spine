# UI rules — one row per page defect the learner has actually reported

Builder notes, not a page anyone studies. Every row here is a defect that reached the
learner at least once. Each becomes a rule, and where a machine can read the rule off the
artifact it becomes a gate that is itself proved on a planted defect
(`build/out/selftest.txt`). The class of each is numbered in `CORRECTIONS.md` at the
folder root.

**The stylesheet is not written here.** `style.css` is the sheet taken out of the page the
learner approved (`earlier-build/u1.html`, which embeds it), with this cycle's additions
appended below a marked line. To see what this cycle changed, diff the two:

```
node -e "const h=require('fs').readFileSync('D:/LLD-trial/cache3/earlier-build/u1.html','utf8');
  require('fs').writeFileSync('/tmp/approved.css',
  h.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/@font-face\{[^}]*\}\n?/g,''))"
```

The recovered folder `earlier-build/recovered-as-of-1403/build/` is an OLDER copy and
disagrees with the approved page in twenty-one places. Do not build from it.

| # | the defect the learner saw | the rule now | enforced by |
|---|---|---|---|
| D1 | the unit list was sticky with no height cap, so its lower entries fell outside the window | every `position: sticky` block carries a `max-height` (or a `min-height` for the thin header) and scrolls inside itself | gate `cssLayout` |
| D2 | there was no way to get more room for the content | the unit list folds away from a chevron **on the list itself**, and a handle at the screen edge brings it back — because a control for a thing you cannot see has to be somewhere you can | gate `orientation` checks both exist; the round trip is checked in a browser |
| D3 | with the list collapsed the content stayed left | `body.rail-off .page` drops to one centred column at the bench width | gate `cssLayout`; measured in a browser |
| D4 | a stepped list broke: a grid on `li` made every inline `<code>` its own grid cell | a list item with a grid layout wraps its content in one `<span>`; the `steps()` helper is the only way such a list is written | gate `cssLayout` |
| D5 | the page scrolled sideways: two-column tracks grew to the code's widest line | no bare `fr` track anywhere — always `minmax(0, Nfr)`; anything wide scrolls inside its own box | gate `cssLayout`; measured at six widths |
| D6 | code beside its notes needed sideways scrolling at laptop width | source lines stay at or under 84 columns, the code column is 7fr of 10 at a bench of 1120px with the code at 0.82rem, and the notes stack under the code below 960px **of the column's own width** — a container query, not a window query, because the window is not what got narrow | gate `codeWidth`; measured in a browser |
| D7 | a drawing broke in the dark theme: its `<text>` had no fill, so it rendered black on the dark ground, and two colours were hard-coded | every svg text inherits `currentColor`; every hue comes from a theme token; no hex anywhere in a drawing | gate `figuresTheme`; checked in both themes |
| D8 | the header could wrap to two lines and push the sticky list under it | the crumb is `nowrap` with an ellipsis on its last item, the header has a `min-height`, and neither the header nor the crumb wraps | in the approved sheet; reviewed by eye |
| D9 | the broken-beside-fixed view, stacked on a phone, showed large blank alignment blocks | when that view stacks, its padding rows are hidden | in the approved sheet |
| D10 | resizing the browser window from a tool did not change the viewport, so narrow widths were never really seen | narrow widths are tested through `build/out/narrow.html`, which puts the page in an iframe of an exact width and measures the document's own overflow from outside it; `build/out/one.html` does one case and says what stuck out | process |
| D11 | code was shown as plain text | every code path on a page goes through one highlighter | gate `colour` |
| D12 | fonts were fetched from the internet while the pages called themselves local | every font is a file in `build/fonts/`, embedded at build time; nothing on a page has a host in it | gate `offline` |
| D13 | a whole new file was painted as "all lines added", at double line height, in a panel that scrolled both ways | a file the stage ADDS is shown whole and unmarked — the badge already says it is new. Only a file the stage CHANGES carries marks, and its unchanged lines go quiet. A marked line is a block inside a `pre` whose white-space is normalised, and the mark is an inset shadow, so nothing shifts and no blank line appears | gate `stageDiff` for the counts; the rest is the approved sheet |

## Two traps in measuring, not in the page

Both of these produced a convincing false alarm before being understood. Anyone checking
the pages in a browser should know them.

- **An unfocused tab freezes CSS transitions mid-flight.** `button` has
  `transition: background-color .15s`. Flip the theme and read `getComputedStyle`
  immediately — or at all, in a tab that is not in front — and the background still holds
  its old value while `color`, which is not in the transition, has already changed. That
  reads exactly like white-on-white. Inject
  `*{transition:none !important;animation:none !important}` before measuring colours.
- **An element inside a box that scrolls sideways is supposed to be wider than the
  window.** The unit list at phone width, a `pre`, a wide table: all of them extend past
  the right edge on purpose. An overflow probe has to walk up for a scrolling ancestor
  before it calls anything a leak, or it will report hundreds of things that are fine.

## What was measured, 2026-09-19

Through a loopback-only viewer on `127.0.0.1`, because the browser tool refuses `file://`
URLs. Nothing was published; the server serves this folder to this machine only.

- **Against the approved page**, on the same window: main column 1120px, code column
  771px, code font 13.12px, zero overflow — the same three numbers on both pages.
- **Widths** 380, 420, 768, 1024, 1280 and 1600, in both themes, with the unit list shown
  and folded, on the start page, unit one and the words page: no page scrolls sideways,
  and at 380px nothing is loose past the edge — 331 elements sit past it and every one is
  inside a box that scrolls, which is that box doing its job. Unit one reports a 1px
  document overflow at 380px only; with no element past the edge, that is sub-pixel
  rounding of a 365px content box, not a leak.
- **Colours**, both themes, transitions disabled: nothing with text too close to its
  background, and no drawing text that would render dark on the dark ground.
- **By eye, in the dark theme**: the code panel, the notes beside it, the stepper mid-run
  with a track switcher, the broken-beside-fixed view, and the completion drill part-graded
  with one right line and one wrong one.
- **The unit list**: folded from its own chevron, brought back from the edge handle, and
  the column centred to within 1px when folded.

## Still not gated, and why

- **Whether a component looks right.** A parser cannot lay out a page. The harness
  measures overflow; a person still has to look.
- **Whether a colour is merely ugly.** The checks catch a missing fill, a hard-coded hex
  and text too close to its background — the things that caused the reported defect — not
  taste.
