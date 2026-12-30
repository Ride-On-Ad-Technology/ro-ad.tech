# Ro-ad website

Plain HTML, CSS and JavaScript. No build step or runtime dependencies.
Live at https://ro-ad.tech/, hosted on Vercel, which deploys every push to `main`.

## Run and check

From this repository, run:
```sh
python3 -m http.server 8127 --bind 127.0.0.1
python3 tools/check.py
```
Open http://127.0.0.1:8127/. Links work at a domain root and under /ro-ad.tech/.
The standard-library checker verifies local files and anchors, placeholder links,
identical navigation/footer apart from current-page markers, unique metadata,
one h1 per page, current-page marks and removal of the old email.
Navigation and footer are static HTML repeated in every page: update all together.

## Pages

- index.html: original hero wording, scroll film, product summary, contact link.
- product.html: central control, offline playback, passenger sensing, both films.
- contact.html: email address and a form that opens an email draft.
- pricing.html, coverage.html, proof-of-play.html, case-studies.html, ad-specs.html.
- partner.html, how-it-pays.html, support.html, driver-faq.html.
- about.html, careers.html, press.html.
- privacy.html, terms.html, cookies.html: plain drafts with review comments.
- 404.html: recovery links for unknown pages.

## Content and privacy

Contact: business@ro-ad.tech, including the footer and app.js.
The form prepares a mailto draft. It sends no requests and saves no entries.
The visitor reviews and sends the draft in their email program.
The site uses no analytics, cookies or browser storage. Vercel hosts it.
Google Fonts loads Plus Jakarta Sans; films are served as local files.

Product wording was checked against roadOs docs and player code.
GPS is available rather than guaranteed. Saved videos play offline; records send
later. Ultrasonic passenger sensing uses no camera or microphone. Playback
records do not measure attention or audience size. No customers, results, prices,
fleet totals, earnings, jobs or social accounts are invented.

The owner must confirm current availability and commercial terms, supply real
case studies when available, confirm any final creative requirements, and have
Privacy, Terms and Cookies reviewed by a lawyer.

## Design and browser review

Shared styles: styles.css. app.js retains the home film's car, statement and CNG
scroll sequence. Reduced motion shows static posters and captions with no
autoplay. Product films have native controls. assets/*.mp4 are unchanged.

tools/screenshots.mjs uses Node built-ins and a local headless Chrome debugging
endpoint, without adding site dependencies. With the HTTP server running:
```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --remote-debugging-port=9337 --user-data-dir="$(mktemp -d /tmp/ro-ad-chrome.XXXXXX)" --no-first-run --no-default-browser-check about:blank
node tools/screenshots.mjs
```
It captures every page at 1280 and 375 pixels, the film phases and reduced-motion
evidence, and checks overflow, JS errors and form labels. Results live in the
Git-ignored screenshots/review/ folder. Override CHROME_PORT, SITE_URL and
SCREENSHOT_DIR if needed.
