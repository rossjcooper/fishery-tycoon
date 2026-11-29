# Fishery Tycoon: handover

Give this file and `index.html` to Claude on the new account and say:
"This is a game I've been building with Claude. Read HANDOVER.md, then carry on from 'Next steps'."

## What it is
An isometric carp fishery management game that runs in the browser. You run a UK-style carp lake: build swims, grow carp, take bookings and set prices, chase lake records, and fight off oxygen crashes, otters and poachers. It's built for playing on a phone.

The whole game is one self-contained file, `index.html`. It's plain HTML, CSS and canvas JavaScript, with no build step and no libraries. The only outside resource is Google Fonts (Baloo 2 and Inter), and it falls back to system fonts if those don't load. Saves go to `localStorage`, under the key `fishery-tycoon-m0`, with save-format versions v1 to v7 that upgrade automatically. (v7 added hidden stock: a v6 save is upgraded with every fish already known, as if just netted.)

The owner plans to host it on GitHub Pages in a public repo called `fishery-tycoon`, so they can commit and push updates. That repo hasn't been created yet.

## How the code is laid out (inside index.html)
- **Constants:** varieties, names, feed levels, stock packs, ticket prices, weather tables, security items, and helpers (`money`, `fmtLb`, `rng`).
- **`Sim` object:** game rules only, no drawing. It's testable in Node by cutting the script at `/* ================= VIEW`.
  - Key methods: `fresh`, `init*` (state and migrations), `gen` (map), `advance(mins)` (an hourly loop that calls `hourly` and `daily`), `daily`, `hourly`, `weather`, `heat`, `oxygen`, `otterNight`, `poachCheck`, `raidEnd`, `chase`, `hook` (catches), `sight` (the player learns a fish's weight), `known`, `net`, `netPlan`, `isClosed`, `arrive`, `depart`, `accept`, `decline`, `pay(v,cat)` (money goes through a ledger), `buy`, `sell`, `rename`, `repair`, `buyAer`, `buySec`.
- **VIEW:** the isometric canvas renderer.
  - Water tiles are drawn first, then fish shadows, ripples, aerators, the otter and gasping bubbles, then land tiles. After that, all objects (trees, hut, fence pieces, swims, bivvies) are depth-sorted by x+y and drawn back to front.
  - Weather particles, lighting, the night overlay, bivvy glows and the poacher torch are drawn in screen space.
- **UI:**
  - Header: lake name (tap to rename), weather icon, temperatures, money (red at £0 or below), a speed icon and a fixed-width clock.
  - Bottom bar: speed buttons (pause, 1×, 10×, 50×), then icon buttons for Build (hammer), Stock (fish), Records (trophy), Business (chart), Lake (waves) and Settings (cog). On phones the icons sit on their own row.
  - Bottom right, just above the bar: zoom in, zoom out and the inbox button (with an unread badge).
  - Each sheet (Stock, Records, Business, Lake, Inbox) has its own `render*()` function. Events from `advance()` are turned into toasts and pop-ups in `frame()`.
- **Installable (PWA):** `manifest.webmanifest`, `sw.js` (service worker: the page is network-first, everything else is cache-first and refreshed in the background, so it works offline), `favicon.ico` and `icons/` (192, 512 and maskable 512 app icons, the Apple touch icon and 16/32 favicons, drawn from the game's own carp portrait). The service worker only registers on https or localhost and not inside an iframe. Bump `VERSION` in sw.js when you add or remove files from its `CORE` list.
- **Title screen:** shown on every load, with the game paused behind it. `assets/title_phone.jpg` is used in portrait and `assets/title_laptop.jpg` in landscape (iPad landscape and bigger). The buttons are Continue (only when a save exists) and New game. If there's a save, New game asks for confirmation first and names the lake, season, year and money that will be lost. `assets/intro_loop.mp3` loops as music on the title at 50% music volume (with its own volume slider in Settings > Sound and a music on/off button at the bottom right of the title) (it starts on the first tap, because browsers block audio until then) and fades out when the game starts. There's a Music on/off switch in Settings > Sound. These three files are loaded from `assets/` rather than embedded, so they must be deployed alongside index.html.
- **Recorded sounds:** `assets/` holds four recordings plus a notification sound, embedded in index.html as base64 (`NOTIFY_MP3`, `BUILD_MP3`, `SPLASH_MP3`, `FENCE_MP3`, `DUCKS_MP3`; the build, fence and duck clips are re-encoded smaller). **The construction sound (`Snd.build()`) must be used for every building action, now and in future** (see CLAUDE.md). It plays when a swim is built. **The fence-break recording is the demolition sound (`Snd.demolish()`) and must be used for every demolition or removal action** (removing a swim, a tree breaking the fence, and anything added later). The splash plays for carp crashes, and random 2–3.5 second sections of the duck recording for ducks and swans (one at a time). The synthesised versions are kept as fallbacks if a clip can't be decoded.
- **Car park vehicles:** each angler on the bank has a vehicle in the car park, parked in a slot by peg number (`carFor`, `drawCar`, `CAR_SLOTS`). The type (transit van, pickup, estate or hatchback), colour (red, blue, white or black) and which way it faces come from the angler's id, so the same angler always brings the same vehicle. Vehicles are drawn as small isometric boxes and depth-sorted with the other map objects.
- **Ducks and swans:** in the daytime, groups of mallards (1 to 4) or mute swans (1 or 2) fly in from the edge of the map. About two thirds land on the lake, swim about for 40 to 120 seconds and then run along the water to take off; the rest just fly over. Ducks quack, swans' wings throb in flight, and landings and take-offs splash. They all leave at dusk. Code: `spawnBirds`/`tickBirds`/`drawBirdsLow`/`drawBirdsHigh`, running in real time while the game isn't paused.
- **Debug menu:** hidden from players. Tap the "Settings" title in the cog menu 7 times to unlock it (it's always shown on localhost or with `?debug` in the URL). It can trigger otter prints, an otter getting in, an otter kill, a poacher raid, a tip-off, a tree on the fence and a fish splash (`Sim.debug(kind)`, queued into the next `advance()` so toasts and sounds fire normally), set money, and set the year, season, day and hour (`Sim.setDate`). The unlock is saved under `fishery-tycoon-debug`. Remove it before a public release if you don't want players finding it.
- **Debug hook:** `window.fisheryDebug = {Sim, save, carpSVG}`. It's used for testing and is only created when the page is served from `localhost` / `127.0.0.1`, so players on the published build can't use it to give themselves money.

## Features built so far
- **Map:** Willow Pond is generated from a fixed seed, with an island, depth shading, reeds, a footpath, a car park, a hut, and trees (oak, weeping willow, silver birch, Scots pine, hawthorn).
  - Swims are wooden platforms with peg boards, up to 6 at £250 each. Build mode has Place, Remove and Done.
  - The camera supports drag, pinch and wheel zoom.
- **Calendar:** 4 seasons of 30 days each, so a year is 120 days, plus weekdays. Per-day rates are scaled by `YS = 365/120`, so a carp still gets a full year of growth per in-game year.
- **Seasons and weather:** buds, autumn colours, falling leaves, bare winter trees, rain with ripples, snow that settles and melts, frost, fog, wind and cloud. Summer heatwave spells push the water to about 26°.
- **Fish:**
  - Every fish is an individual with variety, sex, age, weight, growth potential, health and wariness.
  - Growth depends on water temperature, feeding, stocking density and health. Fish lose weight in winter, and spawning in summer costs them weight but adds young fish.
  - Every fish gets an automatic name once seen at its specimen weight (`SPECIES[sp].nameAt` equals `spec`: carp 20lb, pike 20lb, barbel 12lb, bream 10lb, perch 3lb, rudd 2lb 8oz, roach 2lb), and the player can rename it.
  - Each fish has an SVG portrait (anatomically drawn carp, a different look for each variety), a weight graph (weighed every 10 days) and a capture history.
  - On the map, fish show as top-down carp shadows with smoothly swishing tails.
- **Hidden stock and netting:**
  - The player doesn't see what's in the lake. Each fish has `seen` ([day, lb] at its last sighting), `obs` (all sightings, which drive the weight graph), `how` (net, catch or stocked) and `seenHp`. Fish without `seen` are unknown. The true `lb`/`hist` still drive the simulation.
  - A fish becomes known when it's caught (catch reports), when the player stocks it, or when the lake is netted. Fry born in the lake are unknown until then, and the spawn toast no longer says how many survived.
  - **Net the lake** (Stock screen): £200 (ledger category "Netting") and the lake closes for 24 hours from now (`s.closed={from,until}` in absolute hours). Before confirming, the card lists who'll be hit: anglers on the bank are sent home with a refund (−1 rep each), bookings overlapping the closure are cancelled (−0.5 rep each), and requests for those dates are turned down. During the closure no requests are generated for it, there are no walk-ins, and `accept` refuses dates that overlap it. Netting stresses the fish a little (+0.25 wariness, −1% health). Results go to the inbox and every fish is marked as seen.
  - The Stock screen shows only known fish, at their last-seen weight with "Netted/Caught/Stocked N days ago". The stocking meter and the map's info panel use known fish only. The map shows shadows for a random ~60% of the fish, so it hints at the stock without counting it.
  - Carp are only named (auto or by the player) once they've been *seen* at their specimen weight or more, so an unseen big fish stays unnamed (and doesn't raise poaching risk) until it's caught or netted.
  - New games start with 7 to 10 carp (random per game via `s.stockSeed`; the map seed stays fixed). At most one is over 22lb (60% of games have one); the rest are 2 to 21lb.
- **Feeding:**

  | Level | Cost | Growth | Spawning | Bites |
  |---|---|---|---|---|
  | None | Free | None | Fewer young fish | More |
  | Light | £6 a day per 150lb of fish | Normal | Normal | Normal |
  | Heavy | £15 a day per 150lb of fish | 1.3× | More young fish | Fewer |

  Feed cost scales with `Sim.feedLb()`, the weight of carp plus non-predator shoals (pike and perch don't eat pellets), with a floor of 40% of the base price (`Sim.feedCost()`). A stocked lake pays about £800–900 a year more than the old flat rate.

  - Thirty days without food means starvation: carp lose weight and die. The inbox warns at 20 and 27 days.
- **Anglers:**
  - Anglers book through inbox requests, which the player must accept one by one; there is no "accept all". Walk-ins can also turn up in the morning.
  - Session types are day tickets, 24 hours and 48 hours, with bivvies glowing at night.
  - Bites depend on temperature, time of day, weather, how many fish there are, angler skill, feeding and oxygen.
  - Pop-ups show money paid, fish caught and records. When anglers leave, a speech bubble shows a happy face if they caught and a sad face if they blanked.
- **Records screen:** the lake record with a portrait, records for each variety, the top 10 captures, the latest catches, who's on the bank now, and this year's stats.
- **Business screen:**
  - **Prices:** what anglers expect to pay, demand bars, and peak pricing (+0% to +50%) for summer and weekends.
  - **Bookings:** a 10-day calendar that scrolls on its own, with a pinned peg column.
  - **Finance:** a ledger split by category and by season.
  - **Reviews:** star ratings plus generated comments. Scored in `Sim.depart`: a blank is never below 2 stars (winter blanks and good value can lift it to 3). Value is `fair price / ticket price`: under 0.85 costs stars, 1.1+ adds a bit, 1.25+ more, 1.5+ most ("Bargain ticket" comments).
  - **Cheap prices:** `priceFactor` = (fair/price)^1.8, capped at 2.6 (was 1.6), so tickets well under the fair price bring in noticeably more bookings and walk-ins as well as better reviews. The Prices tab labels these "Cheap" and "Very cheap". Sim (tend, 2 years): prices ×0.6 gives about 500 visits a year and reputation in the high 70s; default prices give about 320–385 visits and reputation around 55–70 but more money; prices ×1.4 give about 180 visits and reputation around 25.
- **Inbox badge and notifications:** the badge shows a number only for actionable items (booking requests). If there are only unread messages it shows a plain orange dot. Every message has an × to dismiss it, and there's a Dismiss all link. `assets/notification.mp3` (embedded as `NOTIFY_MP3`, played by `Snd.notify()`) plays when a new booking request arrives or an important message lands (kinds in `IMPORTANT`: hunger, fence, otter, oxygen, poach), at most once every 1.5 seconds.
- **Inbox:** booking requests, which expire after about 36 game hours or before the start date. An unanswered request is cancelled, and 70% of those anglers leave a 1 or 2 star review.
  - A receptionist (£25 a day) auto-accepts requests, and quits when money reaches £0 or below.
  - Messages include cancellations, no-shows, hunger warnings and incidents.
- **Reputation:** 0 to 100, shown as stars. It's driven by catches, value for money, blanks, missed requests and threats, and expectations rise as reputation does. It boosts demand and what anglers expect to pay.
- **Open/Closed status:** a pill next to the lake name in the header shows Open or Closed (tap it to open the Lake screen). The lake is closed while it's being netted or when the player closes it from the top of the Lake screen (`Sim.shut()`/`Sim.reopen()`, saved as `s.shut`). Closing sends anglers on the bank home with a refund (−1 reputation each), stops new booking requests and walk-ins, and cancels each booking that comes due while it's still closed (−0.5 reputation each). The Lake screen warns about all of this before closing.
- **Lake screen:**
  - **Water:** dissolved oxygen is simulated hourly (saturation, algae, respiration, wind, aerators), with a 48-hour graph.
    - Fish respiration is `Sim.o2Use()`: lb per acre / 400 × 0.35 mg/L an hour at 20°C, plus 0.025 per feeding level for rotting pellets, all scaled by 1.07^(T−20). Every species counts. Below 2.5 mg/L the other species die too. The Water tab shows this as "Oxygen used by fish" (Low/Moderate/High). In the sim, a normal lake (about 200–300 lb/acre) loses no fish. An overstocked one (about 500 lb/acre: 3 Doubles + 2 Silvers × 100 on top of the start stock, one aerator on Auto) loses about 15 carp in its first summer.
    - Below 4 mg/L the carp stop feeding; below 2.5 they die, the biggest first.
    - Aerators cost £600 each, with no limit on how many, and have Off, Auto and On settings, and cost £0.50 an hour each while running.
    - Aerators are placed by the player from Build > Aerator (or the Lake screen's "Place an aerator" button, which opens that mode). They must go on water, at least 2 tiles from another aerator; valid tiles glow green. Positions live in `s.aer.pos` (`Sim.placeAer`, `Sim.removeAer`, `Sim.canPlaceAer`), and `Sim.aerFix()` migrates old saves by putting their aerators at the deepest spots. Build > Demolish removes an aerator (refunds half, £300) or a swim; targets glow red.
    - There is no cap on swims or aerators; spacing (2 tiles apart) and money are the only limits.
    - Build UI: a compact bar with no text (Ross's call: it took too much screen). Four buttons: thumbnails of a swim and an aerator with their price in red, a bulldozer for Demolish with "+½" in green (half the cost back), and a tick for Done. Thumbnails are inline SVGs in `BICON`; buttons have aria-labels and titles. The info panel gets class `bmode`, which hides its title, text and close button. Each build or demolish fires `cashPop(x,y,v)`, a big red −£ or green +£ that flies up the screen from the tile (drawn in screen space by `drawCash()` at the end of `draw`).
  - **Fence:** 16 perimeter sections that wear down (storms and fallen trees make it worse). Below 25% a section has a gap.
    - Otters arrive in stages: prints first, then night visits, then kills. Repairs cost about £1.20 per % of damage.
  - **Security:**
    - Poaching risk is based on named fish and the lake record.
    - Defences: a locked gate (£300, −25%), CCTV (£1,200, −50%) and a night bailiff (£40 a day, −60%, who catches poachers half the time).
    - **Live raids:** a poacher appears on the bank with a head torch for 4 game hours. The game drops to 1× and the camera pans to them. Tapping them chases them off; missing them means 1 or 2 big fish are stolen. Tip-offs also drop the game to 1×.
- **Settings:** the cog button opens a menu of categories: Game options ("Pause while menus are open", on by default; rename the lake; centre the map), Sound (master on/off, volume, and on/off for Background, Weather and Effects) and New game.
- **Sound:** all procedural Web Audio (`Snd` object in the AUDIO section, no sound files). Weather beds (rain, wind, water), wildlife by season and time of day (songbirds, cuckoo, wood pigeon, ducks, tawny owl, crickets, frogs, carp crashing), a siren while poachers are on the bank, a low warning while the otter is in at night, and a per-peg bite alarm on each catch, only at 1× speed. Placing a swim plays the construction recording, and a tree coming down on the fence plays a creak, crack and crash. Carp crash out of the water at random, well-spaced times (`tickCrash`/`drawCrashes`: a leaping fish, spray and ripples, with a splash sound, a real recording from `assets/splash.mp3` embedded in index.html as base64 in `SPLASH_MP3`); they're more frequent at dawn, at dusk and in warm water, and only happen while time is running. Sounds go through three buses that can each be switched off: Background (wildlife, water, carp crashes), Weather (rain, wind) and Effects (alarms, warnings, building, trees). Settings are saved under `fishery-tycoon-audio`.
- **No fixed bills:** the only running costs are feeding, staff wages, aerator power, repairs and equipment.

## Design decisions the owner made (keep these)
- Seasons last 30 days.
- The speeds are pause, 1×, 10× and 50×. A 3× speed was removed. The speed buttons show the same pause, play and fast-forward icons as the speed status icon by the clock (`speedIcon(sp,"currentColor")`).
- Weather is shown as icons, not text. Money sits at the top right, with the time and date underneath, and the date has no "of 30".
- Lakes can be renamed, and there's no subheading under the lake name.
- Auto-accepting bookings is a paid feature (the receptionist). Requests must be accepted one at a time.
- There are no fixed insurance or upkeep bills. Negative money shows in red, and the receptionist quits when money reaches £0 or below.
- The bottom-bar tab is called Finance, not Money.
- Poachers are tapped to chase them off, and the game slows to 1× when they or a tip-off appear.
- Builds should be checked in headless Chrome or Playwright screenshots, and balance by simulating years in Node.

## Every species is treated the same
- The owner's rule: carp are not special in the UI. Different players focus on one species or a mix, so screens lead with specimens and the biggest fish in the lake, across all species. Carp keep their varieties (common, mirror, leather and so on) as extra detail only.
- `SPECIES` (Sim) holds the rules for all seven species, carp included: `ppl` (price per lb), `spec` (specimen weight), `nameAt` (weight at which a fish gets a name), `track` (weight at which a fish leaves its shoal and is tracked one by one), `pot`, `gr`, `adult`, `fec`, `life`, `mort`, `bite`. Helpers: `spOf(f)`, `SPN(f)`, `fishName0`, `kindName`; UI side `fishSVG`, `speciesArt`, `kindLabel`, `isSpecSeen`.
- Fish model: individual fish of any species live in `s.fish` (each has `f.sp`; `var` only for carp). Small fish live in bulk shoals in `s.shoals=[{id,sp,n,lb,pot,age,seen,src}]`. `promote()` (daily, after `shoalDaily`) turns shoal fish into individuals once they reach `track`. Stocking a pack at or above `track` adds individuals; smaller fish go to a shoal. Carp spawn now makes carp fry shoals.
- Old saves are migrated in `initBiz`: fish without `sp` become carp, `records.sp.carp` is built from `records.big`, and log/top entries get `sp`.
- `hook()` picks from individuals and shoals alike, weighted by `bite`. Every species counts toward catches, blanks, reviews (a specimen lifts the review) and `ys.bySp`. `fishPrice(f)` and `isSpecimen(f)` are generic. Predation, otters (fish of 3lb+), appeal (all individuals plus a little per shoal fish of 0.15lb+) and oxygen all count every species.

## Records and the record popup
- Each species has its own lake record in `records.sp[sp]`. `records.big` is the heaviest fish of any species (the Records hero), `records.vars` the carp variety records, `records.top` the top 30 across species (the Top 10 has a species filter), `records.log` the catch log.
- Catching a new species record that's at least half the specimen weight (`notable`) opens the full-screen record screen (`#recDlg`, `recordPopup(e)`, queued in `recQ`): species, a big picture of the fish, its weight, its name if it has one, a facts grid (species or carp variety, weight, name, who caught it, peg, date) and a line about the old record. The game is always paused while it's open (`recQ.length>0`), whatever the pause-in-menus setting. Smaller species records are only a toast. This is meant to feel like a big positive moment; keep it.
- Debug menu: "Lake record screen" buttons show it for the biggest fish in the lake or a pike, without changing any records.

## Stock screen layout
- Top tiles (specimens and the biggest fish), then a "Buy fish from the farm" button that opens the Fish farm sheet (`#shop`, `renderShop`) with packs grouped by species.
- Net the lake, stocking level and feeding programme come next.
- **Specimens:** every specimen you know about from any species, one row per fish, biggest first.
- **The rest of the stock:** one summary row per species (count, average, biggest). Rows for species with individual fish open a per-species list (`stockView=<species key>`, `speciesListHTML`), sortable, and each fish opens its detail page; back returns to where you came from (`stockFrom`).

## Netting and selling
- Netting the lake (`Sim.net()`, £200, closes the lake for 24 hours) opens the Netting results sheet (`renderNet`). It lists specimens first, then one section per species with individual fish and shoal rows, with sell buttons. Fry under 0.1lb are only counted.
- Fish can only be sold while the netting closure lasts (`Sim.canSellNet()`). There's no selling anywhere else.
- Prices: `SPECIES[sp].ppl` per lb (`fishPrice` for individuals, `shoalPrice` for shoals; a whole shoal sells with `sellShoal`). Specimens get a badge and a confirmation dialog (`#sellDlg`).

## Angler styles
- `STYLES` (Sim): carp anglers (the default) fish two rods on bite alarms and book any ticket. Float anglers (`a.st==='float'`) fish one stick float rod, book day tickets only, have no bivvy and no bite alarm sound, and sit on a seat box with a float on the water.
- Drawing (`drawSwim`): anglers are seated figures (legs, boots, jacket, arms, face, hair, cap; a red bobble hat in winter), drawn behind or in front of their gear depending on which way the swim faces. Carp anglers sit on a low chair behind a two-rod rod pod: front and back buzz bars on a centre pole, rods lying nearly horizontal, a bite alarm and a hanging bobbin under each rod. On a catch, `biteFx[a.id]` makes one alarm's tiny LED flash for about 4.5 seconds (the LED is invisible otherwise) and lifts its bobbin. Float anglers sit on a seat box holding the rod. Ross approved this look from a preview.
- `Sim.floatShare()` sets how many day-ticket bookings and walk-ins are float anglers: about 8% on a carp-only lake, up to about 58% with 150+ silvers and perch.
- Float anglers get their own bite rate from a density weighted by `STYLES.float.pref` (roach and rudd 3, perch 2.5, bream 1.6, carp and barbel about .3, pike .15), times 9, and can hook several fish an hour. `hook()` uses the same preferences to choose the fish. Their reviews judge numbers: five fish count like one carp.
- Sim (stock policy plus 150 silvers and 10 perch, 3 years): float anglers average about 3.6 fish a session, blank about 12% and leave about 4.6 stars. Carp anglers are unchanged.

## Species notes
- Packs (in `PACKS`, all with a `mix`): Carp Singles/Doubles/Premium strain, Silvers (50: 22 roach, 16 rudd, 12 bream, £300), Silvers × 100 (£550), Perch (5, £200), Barbel (3, £650), Pike (2, £450).
- `Sim.mergeShoals()` joins shoals of the same species within 35% of each other's weight.
- Daily: `predation()` then `shoalDaily()` then `promote()`. Pike eat fish under 20% of their own weight, perch fish under 8oz, individuals or shoals. Predators grow well only with prey. Barbel don't breed. Pike can die out.
- Angler target species (anglers who come for a particular species) are agreed for later.

## Balance notes (from simulated years, 6 swims)
- Default prices bring in about £4–5k profit a year at about 2.5–3 stars, from about 300 visits and about 250–300 catches a year, *if the player stocks the lake* (the `stock` policy: net on day 1, then 2 Singles + 2 Doubles packs, about £3.7k). Roughly 55–60% of sessions blank.
- A player who never stocks (the `tend` policy) still gets about 220–300 visits a year and £3.5–4.5k profit from the 7–10 starting fish, but blanks run at 60–70% and reputation drifts to around 1.5–2.5 stars. So new games aren't starved, but stocking pays.
- Because starting stock is small, two numbers were retuned for hidden stock: bite density is now `min(1.2, sqrt(fish/25))` (was `sqrt(fish/40)`), and lake appeal reaches full strength at 10 carp of 2lb+ (was 20).
- New games start with one aerator (on Auto). Without one, the first summer heatwave killed about 27 of 36 fish and reputation fell to zero within a year.
- Angler demand is scaled by the lake's appeal: stock (carp of 2lb or more, full appeal at 10+) times reputation (full appeal at 21 or more out of 100). A tended lake is unaffected; a neglected one stops earning, so cash drifts down by its feed and power costs instead of rising.
- Run `node tools/balance-sim.js index.html tend 4 [stock seed]` (policies: tend, stock, accept, neglect) to simulate years headlessly.
- A receptionist costs about £3k a year.

## Next steps (agreed roadmap)
1. **GitHub hosting:**
   - Create the public repo `fishery-tycoon` and turn on GitHub Pages.
   - Add a README.
   - ~~Remove `fisheryDebug` from the published build.~~ Done: it's now localhost-only.
2. **Phase 6, progression:**
   - Buy more lakes. Planned: Reed Mere (4 acres, 12 swims), Estate Lake (8 acres, 18), Gravel Pit (25 acres, 30, 50lb+) and a "Legend" water. Each would be unlocked with money and a star rating, and have its own map and simulation, chosen from a map screen.
   - Staff: a bailiff exists already. Add a groundskeeper (fence repairs), a fishery manager and a fish-care specialist.
   - A proper build menu: café, tackle shop, toilets, lodge and trees. Facilities would raise satisfaction and prices.
   - Possibly a secure stock pond for hiding named fish from poachers.
3. **Phase 7, polish:** sound, a tutorial, balancing, achievements, more events (disease, floods, herons) and save export or import.
