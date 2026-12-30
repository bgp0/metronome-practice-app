# ♪ TempoLab — Metronome & Practice Timer

A responsive browser metronome for musicians: steady Web Audio clicks, tap tempo, time signatures with an accented downbeat, classical tempo-marking presets, and a practice-session timer with a goal progress bar. No dependencies, no build step.

**Live demo:** https://bgp0.github.io/metronome-practice-app/

![TempoLab screenshot](screenshot.png)

## Features

- **40–208 BPM** via slider, −/+ steppers, arrow keys, or **tap tempo** (averages your last taps within 2.5 s)
- **Time signatures** 2/4, 3/4, 4/4 and 6/8 with animated beat dots; the first beat is accented (higher click, amber dot) and the accent can be switched off
- **Tempo markings** — Grave, Largo, Adagio, Andante, Moderato, Allegro, Vivace, Presto presets, and the current marking name updates as you change tempo
- **Practice session** — beats, bars and elapsed time counted only while running, with a configurable minute goal and progress bar
- Volume control, optional silent mode (visual only), keyboard shortcuts (`Space`, `←`/`→`, `T`)
- Fully responsive; works offline once loaded

## Tech & design decisions

- HTML, CSS and vanilla JavaScript only — zero external dependencies
- **Lookahead scheduling:** a 25 ms timer schedules clicks 0.12 s ahead on the Web Audio clock instead of trusting `setInterval` for the beat itself, so timing stays steady even if the main thread hiccups
- The click is synthesized (short oscillator blip, G6 accent / C6 normal) — no audio files to load
- Visual beat dots are driven from the same scheduled audio times via `requestAnimationFrame`, keeping light and sound in sync
- Changing tempo or time signature mid-run takes effect from the next scheduled beat; no restart needed

## Project structure

```
metronome-practice-app/
├── index.html      # page structure
├── css/style.css   # dark stage theme, responsive layout
├── js/main.js      # scheduler, tap tempo, session stats
├── screenshot.png
└── LICENSE
```

## Getting started

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

Press **Start** (browsers require a user gesture before audio can play), pick a tempo marking or tap your own tempo, and play along.

## Roadmap

- Subdivisions (eighths, triplets, sixteenths)
- Gradual tempo ramp for speed practice
- Saved practice history in `localStorage`

## License

MIT — see [LICENSE](LICENSE).
