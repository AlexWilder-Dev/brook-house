# Brook House

A new website for Brook House, the gastropub and dining room at 65 New Kings Road, Fulham, London SW6 4SG. It replaces the WordPress site at brookhousefulham.com.

Plain static HTML and CSS, with one small script. No build step and no framework, so it runs on any static host.

## The site

The home page is one story, **an evening at Brook House**, told as you scroll. Each chapter holds the screen while its own scene plays, and a clock in the top bar keeps the story's time:

1. **Fulham, 1891.** The 1891 map zooms in on King's Road.
2. **Twelve o'clock.** The pub's green paintwork parts down the middle, gilt wordmark and all, onto the bar.
3. **Lunch.** The dining room opens out from a small frame to the whole screen; two AA Rosettes.
4. **Half past five.** A slow camera move across the bar, from the Brook House taps to the wine; the wine list counts up (76 wines, 16 countries, 27 by the glass).
5. **Six o'clock.** The same dining room, sunset turning to dusk; steak by weight, set in type.
6. **Nine o'clock.** The bar at night; the lamps come on one by one.
7. **Sunday.** The kitchen beside the roast, set down a line at a time.
8. **Last orders.** Booking, a live "open now" line, opening and kitchen hours, and how to find us.

| URL | File | |
| --- | --- | --- |
| `/` | `index.html` | The story, with booking (`#book`), hours (`#hours`) and directions (`#find`) at the end |
| `/menus/` | `menus/index.html` | Full sample à la carte and Sunday menus, wine figures and the wine list PDF |
| `/reservations/`, `/contact/` | redirect pages | Old URLs, sent to `/#book` and `/#find` |
| any missing URL | `404.html` | Not-found page |

How it's built: plain HTML and CSS, with GSAP and ScrollTrigger (scroll-linked animation) and Lenis (smooth scrolling) in `assets/vendor/`, driven by `assets/js/story.js`. Every picture is Brook House's own: the bar, the dining room, the taps, the kitchen shelf and the green paintwork all come from the current site's media library, as does the 1891 map. Movement is camera work on those photographs (push-ins, pans, a frame opening, the light changing), not illustration. Every word is in the HTML: without JavaScript, or with reduced motion switched on, each scene simply shows its finished state.

## Preview it

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Check it

```sh
python3 tools/check_site.py
```

Checks that every local link, image and anchor exists, every image has alt text, and every page has a title, a description and one `<h1>`.

## Pacing

The story never comes to rest between two states. Each scene lists its **rest points** (where it is meant to be seen) in `assets/js/story.js`, as `rests: [...]` from 0 (scene start) to 1 (scene end).

- When scrolling stops, the page settles on the next rest in the direction of travel. A nudge past 8% of the screen (about one mouse-wheel click) carries on to the next beat; anything smaller springs back. Tune with `COMMIT` and `IDLE` in the pacing block.
- Text lines are given windows (`beats`) and switch with a short timed fade at those points, so a line is never left half-faded. Camera moves (pans, push-ins, the doors) follow the scroll exactly.
- Wheel, trackpad, touch and keyboard all scroll natively; it is not a scroll hijack. On phones, snapping waits for momentum to finish, and touching the screen cancels a settle. Space, Page Up/Down and the arrow keys step one beat at a time.
- Below the last rest (the "Last orders" section) and on the menu page, scrolling is entirely free.

## Common edits

- **Opening hours** live in the table at the end of `index.html` (and the same block in `menus/index.html`), plus the `openingHoursSpecification` block in the `<head>` of `index.html`, which search engines read. Change them together. Each row's `data-open` and `data-close` (24-hour times, `24:00` for midnight) drive the "Open now, until…" line.
- **Story text** is ordinary HTML in `index.html`, one `<section class="scene">` per chapter. Timings live in `assets/js/story.js`, one block per scene; positions run from 0 (scene start) to 1 (scene end). A scene's `data-t0`/`data-t1` (minutes after midnight) set what the clock shows.
- **Steak weights and prices** are the `cuts` list in the dinner scene of `index.html`.
- **Awards** in the lunch scene (two AA Rosettes in 2026, one in 2023; The Good Food Guide 2023) come from badges in the current site's media library. Confirm the 2023 ones with Brook House before launch.
- **Wine figures** (76, 16, 27) were counted from the sample wine list PDF. Recount them when the list changes.
- **Menus**: edit `menus/index.html` and replace the PDFs in `assets/menus/`, keeping the file names.
- **Seasonal notice**: the bar at the top hides itself after `data-until`; between `data-closed-from` and `data-closed-until` the status reads "Closed today for Christmas". Change it in `index.html` and `menus/index.html`, or delete the line.
- **Booking** opens Resy's window for venue 7536 (settings at the top of `story.js`), loading Resy's script only when someone clicks. If Resy can't load, the button falls back to the phone number.

## Deploying

Upload the whole folder to any static host (Netlify, Cloudflare Pages, GitHub Pages, or a plain web server), then point brookhousefulham.com at it.

- The host should serve `404.html` for missing pages. Netlify, Cloudflare Pages and GitHub Pages do this automatically.
- `_redirects` sends the old WordPress menu PDF links to the new files. Netlify and Cloudflare Pages read it; on other hosts, set up the same redirects in the host's settings.
- `404.html` uses root-relative paths (`/assets/...`), so it expects the site at the domain root, not in a subfolder.
- After launch, make a test booking to confirm the Resy window works on the live domain, and resubmit `sitemap.xml` in Google Search Console. The old site's Search Console verification tag is kept in `index.html`.

## What changed from the old site

- All text, hours, contact details, menus and images come from the current brookhousefulham.com.
- The Brook House wordmark is redrawn as a vector (`assets/img/wordmark.svg`, traced from the original logo), so it stays sharp at any size.
- Fonts (EB Garamond and Montserrat, OFL licensed, in `assets/fonts/`) are hosted with the site, not loaded from Google.
- Photography: five of Brook House's own photographs from the current site. A new shoot (food, the kitchen, a full room at night) would slot straight into the same scenes.
- The Google Maps embed is replaced by a "Get directions" link, so no Maps API key and no third-party map script.
- Not carried over yet, pending a decision: the Google Tag Manager tag (it would need a cookie banner), the "Stay in the loop" newsletter form (needs the mailing-list provider's details), and the @BusStop_BBQ Instagram link from the old contact page.

## Credits

Fonts: EB Garamond (The EB Garamond Project Authors) and Montserrat (The Montserrat Project Authors), SIL Open Font License 1.1; licence texts are in `assets/fonts/`. GSAP (standard no-charge licence) and Lenis (MIT): see `assets/vendor/README.txt`. The background map shows Fulham in 1891.
