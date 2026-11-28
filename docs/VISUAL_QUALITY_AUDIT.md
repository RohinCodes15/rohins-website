# Visual quality audit (2026-11-27, second pass 2026-11-28)

Scope: every public route (`/`, five case studies, `/lab`) in the production build, at 1920 × 1080, 1440 × 900, 1280 × 800, 1024 × 768, 768 × 1024, 430 × 932, 390 × 844 and 320 × 568, in dark and light. Rendered screenshots were reviewed section by section, not only measured.

Method:

- A Playwright sweep of 7 routes × 8 viewports × 2 themes (112 renders). Each render walks the page so lazy images and scroll-driven states settle, then records horizontal overflow, elements past the viewport, console and page errors, broken images, and, for every content image, its natural width against its rendered width × device pixel ratio.
- Viewport-by-viewport tours of the homepage (1440 dark, 768 light, 390 dark) and the case studies, because full-page screenshots misrepresent pinned and scroll-driven sections.
- Before and after captures at the same scroll positions, compared side by side.

`/journal` has no index route (404 by design; articles live at `/journal/[slug]`), so it is not in the sweep.

A Closer Look was removed earlier on 2026-11-27 at the owner's request, so Part 6 of the brief has nothing to refine. Its two orphaned images were deleted (see below).

## Issues found and corrections

| # | Section | Problem | Cause | Severity | Correction |
| --- | --- | --- | --- | --- | --- |
| 1 | Project screenshots, all | Soft text in every capture on 2× screens; Ledger soft even at 1× | Sources were 1× captures (1152–1600 px wide; Ledger 460 px) shown at up to 980 CSS px | High | Recaptured from the running apps at 2× (Ledger at 3×), see the image table |
| 2 | Project screenshots, all | Small interface text and chart labels smeared | `next/image` default WebP quality 75 | Medium | `images.qualities: [75, 90]`; screenshots request `quality={90}` |
| 3 | Selected work, desktop | The lead screen sat in a permanent `rotateY(-6deg) rotateX(2deg)` | Decorative 3D tilt resampled every screen | High | Lead screen lies flat at rest; depth comes from the overlapping screens. Hover lifts it 0.5 rem |
| 4 | Selected work, pinned panels | Content filled the top 60% of each 100svh panel, leaving a ~300 px empty band below | Panel top-aligned in its sticky item; padding 7svh top, 2svh bottom | High | Sticky item is a grid with `align-content: center` and even `max(1.5rem, 5svh)` padding |
| 5 | Selected work, pinned panels | Lead screen small for the space (≈560 px of a 737 px column) | `min(86%, 56svh × ratio)` | Medium | `min(92%, 60svh × ratio)`; its right edge now sits on the grid edge |
| 6 | Tech Stack | Heading and content on a third left edge (240 px at 1440) while every other section uses the main column (398 px) | A one-off `centered` variant with a 60 rem column centred on the window | High | Variant and `CENTERED_COLUMN` removed; the section uses `grid-figure` like Activity, so heading, logos and tiles share the 398 px left edge and the 1376 px right edge |
| 7 | Homepage end | Email shown at display size twice in a row (Contact, then footer) | Footer repeated Contact's content | Medium | Footer is one quiet row (pages, Email, profiles, Back to top) plus the name |
| 8 | Role-title crawl → Selected work | About half a screen of empty stage after the titles settle | The settled text is centred in a 100svh sticky stage | Medium | Crawl has `margin-block-end: -25svh`, so the next section starts a quarter screen earlier, over empty stage only. Scroll distance and animation range are unchanged |
| 9 | Activity metrics, phones | Labels such as "days, longest streak" showed only "days," during the decrypt effect | Scramble overlay used `white-space: pre`, so a two-line label was clipped to one line | Medium | Overlay uses `pre-wrap` |
| 10 | Case-study screen viewer | Phone screens centred in the column while caption and controls sat on its left edge | `margin-inline: auto` on the stage | Low | Stage on the column's left edge |
| 11 | Developer portfolio panel | Its home capture still showed "A Closer Look" in the section rail | Captured before that section was removed | Medium | Recaptured from the current build |
| 12 | Case-study figures | Browser fetched about 1.5× the needed width | `sizes="(min-width: 64rem) 75vw"`, but the figure column is about 68vw and capped at 62 rem | Low | `sizes="(min-width: 64rem) min(68vw, 62rem), 100vw"` |
| 13 | Ledger alt text | Three alt texts no longer matched the new renders (portfolio value, scam message, sign-in options) | The game's market simulation and content changed since the old capture | Medium | Alt text rewritten from the new images |

Checked and left as designed:

- Logo row edge clipping at 768–1024 px: the scroll-driven assemble animation starts edge logos spread outward inside the row's clip. They settle flush once the row is in view.
- Status labels such as "In developm%M<" in still captures: the Decrypted Text effect mid-scramble. It resolves within a second.
- The space under a case study's lead text: it matches the height of the metadata column (status, stack, links, repository) beside it.
- Selected work spans the full grid width while other sections start on the main column. This is the exhibition's deliberate bleed, and the panels' edges align with the grid margins.

## Images

Originals of every replaced file were kept outside the repository during the work (scratchpad `vq/originals/`).

| Image | Before | After | How it was made |
| --- | --- | --- | --- |
| Ledger, 9 screens | 460 × 780 PNG | 1380 × 2340 PNG | The repository's own `tools/screenshots.py` on a fresh clone, with the window surface set to 3×, so the game draws through its `UI_SCALE` Retina path (its fonts and shapes are drawn at 3×, not scaled up) |
| Rotation Index dashboard | 1440 × 900 | 2880 × 1800 | The dashboard (`flask --app app run`) on the clone with the validated 2025–26 season, 1440 × 900 viewport at 2× |
| Rotation Index estimates | 1152 × 880 | 2368 × 1760 | Same run; the estimates panel at full width (the old crop cut its right edge) |
| RiskLens Monte Carlo, efficient frontier, vs SPY | 1600 × 736 | 2280 × 902 | The Streamlit app on a fresh clone with its default holdings: Analyze portfolio, Run hypothetical simulations, Optimize portfolio; each Plotly chart captured at 2× with Streamlit's own header hidden (it covered the Monte Carlo title) |
| Portfolio home, stack, case study | 1440 × 900 | 2880 × 1800 | This site's production build after the fixes above, 2× |
| RiskLens VaR histogram, drawdown | 1600 × 654, 1600 × 622 | Deleted | Unused since A Closer Look was removed |
| AccessForge overview, barrier map, planner story; case-study overview | 1600 × 1220, 1440 × 1240, 1190 × 790; 1440 × 870 | Unchanged | Blocker below |

Format and optimisation decisions:

- Sources stay full resolution in `public/`: PNG for Ledger (flat UI colour), JPEG at quality 92 for the browser captures. `next/image` serves WebP at quality 90 for screenshots and keeps 75 elsewhere.
- WebP rather than AVIF: AVIF's slower first encode on Vercel's optimiser buys little at quality 90 for flat UI captures.
- `sizes` matches the rendered column: lead panel screen 46 rem, secondary screens 22 rem, case-study figures `min(68vw, 62rem)`, screen viewer 56 rem. A phone therefore downloads a 640–828 px variant, not the 2880 px source.
- Every image has `width` and `height`, so space is reserved. Below-the-fold images lazy-load (the `next/image` default).
- No image is upscaled to fake sharpness. Where no sharper source could be made (AccessForge), the original stays.

### Blocker: AccessForge

- The web app (`apps/web`) was started locally and captured at 2× in headed Chrome.
- Its overview needs the API and a PostGIS database for the place counts and reports. Without them, the new capture shows every count as 0, "Reports could not be loaded", and a 3D map that had not finished loading.
- The existing captures show real counts and the loaded 3D map, so they were kept.
- On the homepage they are sharp at 2× (the 1600 px overview serves 1.27 device pixels per pixel). On the AccessForge case study at 1440 px and 2×, they stay slightly soft: the overview figure renders at 0.74, the planner story at 0.79 and the barrier map at 0.95.
- Recapturing them needs the full stack from the AccessForge repository's `docs/DEPLOYMENT.md` (Docker, PostGIS and the API).

## Verification

Run on 2026-11-27 and 28 against the local production build (`next start`).

Sweep, 7 routes × 8 viewports × 2 themes = 112 renders:

- Horizontal overflow: 0.
- Console and page errors: 0.
- Broken images: 0.
- Images upscaled at 1×: 0. Before the work, every Ledger screen was upscaled at every width.

Density at 2× (1440 and 390 px; the served variant's width ÷ rendered width × 2):

- Every recaptured screen is at 1.05 or above. Examples: the homepage lead screens at 1920 ÷ 1244 = 1.54, case-study viewers at 1920 ÷ 1510 = 1.27, and the 390 px viewer at 828 ÷ 700 = 1.18.
- Only the AccessForge case-study images are below 1 (see the blocker).

Visual passes:

1. Structure: tours at 1440 dark, 768 light and 390 dark found issues 4–9.
2. Images and sections: recaptures, alt text, the panel composition and the case-study viewer (issues 1–3, 5, 10–13). Rechecked at 1440 against the before captures.
3. Whole site again: 1920 light, 320 light, and 1440 dark with reduced motion. No new defects; reduced motion shows static panels and flat titles with no pinning.

Checks:

| Check | Result |
| --- | --- |
| Lint | Clean |
| Typecheck | Clean |
| Unit tests | 78 of 78 |
| Production build and secret scan | Pass (101 files) |
| Browser tests (Playwright) | 77 passed, 3 skipped. The first run failed 2 (desktop and mobile): the screen-viewer test expected the old Ledger caption, which was rewritten on purpose. The expectation was updated to the new caption |
| `npm audit` | 0 vulnerabilities |

Lighthouse 13.6, local production build, load average 6–12:

- Homepage, mobile:
  - Three runs: performance 96, 97 and 92 (median 96).
  - LCP 1.2–1.3 s, TBT 200–330 ms, CLS 0.
  - Accessibility 100, best practices 100.
- Homepage, desktop:
  - Two runs: performance 100 and 100, LCP 0.3 s.
  - Accessibility 100, best practices 100.
- `/work/risklens`, mobile: performance 100, accessibility 100.
- Against the previous pass (mobile median 94 at load average about 8):
  - JavaScript is unchanged at 181 KiB.
  - Mobile page weight rose from 435 to 484 KiB, because screenshots are now sent at quality 90.
- SEO reads 63 on every local run: a non-production build sends `X-Robots-Tag: noindex` on purpose (`next.config.ts`).

Before and after screenshots (scratchpad `vq/`):

- `before/` and `after/`: full-page sweep captures.
- `t0/`: viewport tours before the fixes.
- `t1/` and `t2/`: tours after the fixes.
- `t3/`: reduced motion.
- `compare/`: side by side at 1440 for the AccessForge, Ledger and Rotation Index panels and Tech Stack.
- `cap/`: raw recaptures.

## Second pass: case-study template and alignment system (2026-11-28)

The owner's brief singled out the case studies; the AccessForge page showed the problems most clearly. Before captures are in scratchpad `v2/before/`, after captures in `v2/after3/` and `v2/after4/`, and the viewer in `v2/dialog-*.jpg`.

| # | Page and section | Problem | Cause | Correction | Responsive notes |
| --- | --- | --- | --- | --- | --- |
| 14 | Every case study, introduction | The summary sat in a narrow column, the first section started about 250 px below it, and the screenshot came only in Solution or Screens | The metadata was a separate column in cols 11–12 (`grid-margin`) listing Status, Role, Year, every technology on its own line, Links, and five repository lines. It set the height of the introduction | Metadata is one wrapping row (Status, Role, Year, Links) plus the stack as wrapping tags in the project's accent. Repository facts are in a "Repository details" disclosure. The project's lead screenshot follows at once, across the content width | Below 1024 px the row wraps; no overflow at 320 px |
| 15 | Every case study, title | Title at `h1` size, smaller than the homepage's project titles | Shared `text-h1` | Display face at `clamp(2.75rem, 1rem + 5vw, 5.5rem)` | Long titles wrap; checked at 390 px |
| 16 | Case-study hero image | A 1× capture (AccessForge, 1600 px) would be shown upscaled at 978 px on 2× screens | Full content width for every image | The lead screen is never wider than half its pixel width (`min(100%, width / 2 px)`): AccessForge renders at 800 px, the 2× captures at the full 978 px | |
| 17 | Every section heading | The numeral hung in the rail about 40 px left of the heading, and the rule ran past the content to the viewport edge | `section-heading` subgrid with the numeral in cols 1–3; the `::after` rule from the grid margin to the viewport edge | The numeral sits inline before the heading on the main column. The rule belongs to the heading row (`grid-figure`), so it starts and ends with the content | Same on every page (home, lab, case studies) |
| 18 | Page titles | The rule under the name or title ran to the viewport edge | `hero-datum` border-image outset of 100vw | A plain bottom border ending at the content edge | |
| 19 | Section rhythm | 96 px above each heading on desktop | `--spacing-section` | 80 px (`calc(var(--spacing) * 20)`) above each heading, 32 px below its rule | 64 px below 1024 px, unchanged |
| 20 | Solution | A narrow paragraph above a much wider figure | One column, then the figure | Editorial split from 1280 px: text and figure at 5 : 7 of the content width. A figure already shown in the hero is not repeated (Portfolio) | Stacks below 1280 px |
| 21 | Architecture, Technical complexity, Engineering decisions | Long single columns of short entries, two thirds of the content width unused | `grid-main` lists with `max-w-prose` | Two columns from 1024 px, each entry topped by a rule | One column below 1024 px |
| 22 | Screens | Viewer limited to the main column | `grid-main` | Viewer spans the content width. Phone screens put their description and controls beside the screen, bottom-aligned | Stacked below 1024 px |
| 23 | Screens, phone layout | The stage collapsed to zero width in the first version of item 22 | A percentage width inside an `auto` grid column | A definite width: `min(75svh × ratio, 28rem)` | Found and fixed in the browser |
| 24 | Pages under the mobile menu bar | On phones a long title ran under the fixed Menu button | Hero top padding of 32 px against the 60 px bar | 80 px top padding below 1024 px on the home, lab, case-study, journal and not-found pages | |
| 25 | Screenshots everywhere | No way to see a screenshot at full resolution | — | A native modal dialog (`components/editorial/full-size.tsx`). It opens from the case-study hero and Solution figures (click or Enter) and from the screen viewer's "Full size" button. Close is focused on open; Escape or a click outside closes it; focus returns to the trigger. "Actual size" toggles one image pixel per device pixel with scrolling, and pinch zoom works on touch screens. The original file loads only when opened. The background is solid, and the caption sits below the image | Checked at 1440 and 390 px |
| 26 | Every page below the hero | Content leaned right: sections started at column 4 (about 400 px in at 1440) and ended 64 px from the right, and on screens over 1448 px the whole grid hugged the left edge | The rail (cols 1–3) holds the sidebar only in the hero and is not sticky, yet every section reserved it. `grid-page` had no `margin-inline: auto` | Grid centred. `grid-main` and `grid-figure` take their columns from `--col-main` and `--col-figure`: rows holding the rail keep 4–10 and 4–12, other rows use 1–9 and 1–12. The Leadership divider lost its fixed `col-start-4`. Certifications span the figure width: the static list goes two per row and the Card Swap stack is capped at 48 rem | Below 1024 px unchanged. No overflow at 390, 1024, 1440 or 1920 px. `tests/home.spec.ts` now expects equal side margins |
| 27 | Screens viewer | Landscape screens sat on the column's left edge with empty space to the right (AccessForge: a 1012 px stage in a 1312 px column at 1440 × 900). Reverses item 10 | The stage is capped at 75svh × ratio and had no centring | The viewer takes the screen's width and is centred, so caption and controls stay under the screen's edges. Phone layouts centre the screen and its description together (`justify-content: center`, description column up to 32 rem) | Below 1024 px the viewer fills the column, as before |
| 28 | Verified outcomes | Two outcomes filled the left two thirds of a three-column grid | `xl:grid-cols-3` with fewer items than columns | Centred flex rows of up to three, text centred | One per row below 640 px, two up to 1280 px |
| 29 | Screens viewer, phones | The caption was squeezed to about 80 px beside the controls ("AccessForg e overview") | The info row never wrapped | The row wraps; the caption keeps at least 16 rem, so on phones the controls drop below it | Desktop unchanged |

Proposed or blocked, not done:

- **Elastic Slider:** React Bits component 7 of the ten listed has never existed in this project. The research lab uses native range inputs. The brief rules out new components in this phase, so it was not added. Adding it is a decision for the owner.
- **A Closer Look:** removed at the owner's request on 2026-11-27, so there is nothing to refine.
- **AccessForge recapture:** see the blocker above.
- **Other browsers:** Safari and Firefox are not installed for Playwright here, so they were not tested.

The lab's math is untouched: no file under `lib/lab/` or `components/lab/` changed in this pass, and the lab's browser and unit tests pass.

### Second-pass verification (2026-11-28)

- Sweep (7 routes × 8 viewports × 2 themes = 112 renders): 0 overflow, 0 console or page errors, 0 broken images.
  - Eight renders flagged featured logos past the viewport. The sweep measures after scrolling back to the top, when the row sits off-screen in its spread-out starting state inside its own clip.
  - Measured settled in view, the logos sit exactly on the content edges: 398–1376 px at 1440, 358–1216 at 1280, 288–973 at 1024 and 32–736 at 768. The page never scrolls sideways.
- Lint and typecheck clean; 78/78 unit tests; build with a clean secret scan; `npm audit`: 0 vulnerabilities.
- Playwright: 79 passed, 3 skipped.
  - New test: the full-size viewer opens from the hero by keyboard, serves the original file, focuses Close, toggles Actual size, closes on Escape and returns focus.
  - Updated test: repository facts are now checked inside the "Repository details" disclosure, which starts closed. The dates and licence are asserted as before.
- Lighthouse 13.6, local production build, load average 7.5–8.8:

| Page | Performance | LCP | TBT | CLS | Accessibility | Best practices |
| --- | --- | --- | --- | --- | --- | --- |
| Home, mobile (3 runs) | 81, 87, 100 | 1.2–1.5 s | 80–740 ms | 0 | 100 | 100 |
| Home, desktop | 100 | 0.3 s | 10 ms | 0 | 100 | 100 |
| AccessForge case study, mobile | 93 | 2.1 s | 290 ms | 0 | 100 | 100 |
| Ledger case study, mobile | 100 | 1.0 s | 90 ms | 0 | 100 | 100 |

- Home JavaScript is unchanged at 181 KiB; the mobile spread is blocking time under machine load.
- The AccessForge LCP is now its hero screenshot (1600 px, eager, high fetch priority), which is above the fold in the new template.
- The Ledger page weighs 735 KiB: its hero adds three phone screens, and the screen viewer, unchanged from before, loads all nine screens it stacks.

## Remaining limitations

- AccessForge screenshots are not recaptured (blocker above).
- Safari, Firefox and physical devices were not tested; everything above is Chromium.
- Lighthouse was run on a shared, loaded machine. Rerun it on an idle machine before treating the numbers as final.
- The Ledger, RiskLens and Rotation Index captures show one real run each: Ledger's market simulation is random, and RiskLens uses its default holdings with prices fetched on 2026-11-27.
