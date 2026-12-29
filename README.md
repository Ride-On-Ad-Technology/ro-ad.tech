# Ro-ad — landing page

Simple, dependency-free marketing landing page for Ro-ad (company: Ro-ad Tech; in-car ad screens, Dhaka).
Plain HTML/CSS/JS, no build step.

## Run

```sh
cd landing
python3 -m http.server 8080   # then open http://127.0.0.1:8080/
```
(Opening `index.html` directly also works, but a server is better for video playback.)

## Sections (top to bottom)

1. **Nav** — logo left, links right, turns solid once you scroll off the hero.
2. **Hero** — top-left title + subtitle; the video peeks at the bottom so you scroll into it.
3. **Scroll video stage** — a sticky full-screen video. As you scroll it reveals to full-bleed,
   the first caption fades over the car shot, then it **crossfades to the CNG clip** with a second caption.
4. **Matrix** — the six promises, each with a detail.
5. **How it works** — three steps.
6. **Stats band** — count-up numbers (placeholders).
7. **Contact** — form that opens a pre-filled email (no backend yet).
8. **Footer**.

## Drop in the real videos

Put two files in `assets/` (the page already points at them):

- `assets/hero.mp4` — the backseat / car shot (camera pulls back to reveal the ad screen).
- `assets/cng.mp4` — the CNG (auto-rickshaw) shot.

Encode short, silent, loopable clips, e.g.:

```sh
ffmpeg -i source.mov -an -vf "scale=1920:-2" -c:v libx264 -crf 23 -movflags +faststart -t 8 assets/hero.mp4
```

Until then, the gradient SVG posters in `assets/` stand in.

## Edit the copy / numbers

- Headlines, captions and card text: in `index.html`.
- Stat numbers: the `data-to` / `data-suffix` attributes on the `.stat-num` spans.
- Contact email: the `mailto:` address in `app.js` (currently `hello@road.example`).
- Colors / spacing: CSS variables at the top of `styles.css` (`--accent` is the Ro-ad amber).

## Scroll-timing knobs

All in `app.js` `update()`:
- `--r` reveal ramp, `--cng` crossfade window (`step(0.46, 0.58, p)`),
- caption fade windows in the two `capOpacity(...)` calls.
Make the `.stage-wrap` taller/shorter in `styles.css` (`height: 320vh`) to slow/speed the whole sequence.
