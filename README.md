# Brook House

A new website for Brook House, the gastropub and dining room at 65 New Kings Road, Fulham, London SW6 4SG. It replaces the WordPress site at brookhousefulham.com.

Plain static HTML and CSS, with one small script. No build step and no framework, so it runs on any static host.

## Pages

| URL | File | What's on it |
| --- | --- | --- |
| `/` | `index.html` | Hero with live open/closed status, dishes marquee, welcome, the bar / dining room / Sundays, steak by the gram, wine list in figures, hours and find us |
| `/menus/` | `menus/index.html` | Sample à la carte and Sunday menus, wine list download |
| `/reservations/` | `reservations/index.html` | Online booking (Resy), phone, booking policies, kitchen hours |
| `/contact/` | `contact/index.html` | Address, directions, phone and email, opening hours |
| any missing URL | `404.html` | Not-found page |

`/reservations/` and `/contact/` keep the old site's URLs, so existing links and search results still work.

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

## Common edits

- **Opening hours** live in three places: the table in `index.html`, the table in `contact/index.html`, and the `openingHoursSpecification` block near the top of `index.html` (the version search engines read). Change all three together. Each table row's `data-open` and `data-close` (24-hour times, `24:00` for midnight) drive the "Open now until…" line in the home page hero, so update those too. Kitchen hours appear on the home, reservations and contact pages.
- **Wine figures** on the home and menus pages (76 wines, 16 countries, 27 by the glass) were counted from the sample wine list PDF. Recount them when the list changes.
- **Dishes in the moving band** under the home hero are in `index.html` (the `marquee`, written twice so it loops seamlessly). Keep both copies the same.
- **Menus**: edit the dishes in `menus/index.html` and replace the PDFs in `assets/menus/` with the new ones, keeping the same file names.
- **Seasonal notice**: the bar at the top of each page hides itself after its `data-until` date. While today falls between `data-closed-from` and `data-closed-until`, the home page status reads "Closed today for Christmas". To post a new notice, change the text and dates on every page. To remove it, delete the line.
- **Booking**: the "Book a table" buttons open Resy's booking window for venue 7536. Resy's script loads only when someone clicks. The venue ID and widget key are at the top of `assets/js/site.js`. If Resy can't load, the button follows its own link to the reservations page, or to the phone number on the reservations page itself.

## Deploying

Upload the whole folder to any static host (Netlify, Cloudflare Pages, GitHub Pages, or a plain web server), then point brookhousefulham.com at it.

- The host should serve `404.html` for missing pages. Netlify, Cloudflare Pages and GitHub Pages do this automatically.
- `_redirects` sends the old WordPress menu PDF links to the new files. Netlify and Cloudflare Pages read it; on other hosts, set up the same redirects in the host's settings.
- `404.html` uses root-relative paths (`/assets/...`), so it expects the site at the domain root, not in a subfolder.
- After launch, make a test booking to confirm the Resy window works on the live domain, and resubmit `sitemap.xml` in Google Search Console. The old site's Search Console verification tag is kept in `index.html`.

## What changed from the old site

- All text, hours, contact details, menus and images come from the current brookhousefulham.com.
- Design: an evening palette taken from the room (bottle-green velvet, brass, the sage of the wordmark), arched frames echoing the bar's mirrors, and a vector version of the Brook House wordmark (`assets/img/wordmark.svg`, traced from the original logo) so it stays sharp at any size.
- Fonts (Cormorant Garamond, EB Garamond and Montserrat, OFL licensed, in `assets/fonts/`) are hosted with the site, not loaded from Google.
- Every photo is cropped from the two photographs on the current site. A proper shoot of the food, the room and the bar would be the biggest single upgrade.
- The Google Maps embed is replaced by a "Get directions" link, so no Maps API key and no third-party map script.
- Not carried over yet, pending a decision: the Google Tag Manager tag (it would need a cookie banner), the "Stay in the loop" newsletter form (needs the mailing-list provider's details), and the @BusStop_BBQ Instagram link from the old contact page.

## Credits

Fonts: Cormorant Garamond (Christian Thalmann), EB Garamond (The EB Garamond Project Authors) and Montserrat (The Montserrat Project Authors), SIL Open Font License 1.1; licence texts are in `assets/fonts/`. The background map shows Fulham in 1891.
