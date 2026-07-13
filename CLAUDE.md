# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```
npm install       # install deps
npm run dev        # start Vite dev server
npm run build       # production build
npm run preview      # preview production build
```

There is no lint or test setup in this repository.

## Architecture

This is a Korean-language "Sim Racing Strategy Advisor" for **ACC** (Assetto Corsa Competizione) and **LMU** (Le Mans Ultimate) — given a circuit, car, race format, tires, and weather, it produces a pit-stop/fuel/tire strategy.

The repo currently contains **two independent, non-integrated implementations** of the same concept:

1. **`index.html`** — a fully self-contained vanilla HTML/CSS/JS app (all markup, styles, and logic inline in one file, no build step, no network calls). This is the app that actually runs: it has no `<div id="root">` and no `<script src="/main.jsx">`, so `npm run dev` serves this static calculator directly rather than mounting the React app below. It supports two modes (race strategy and qualifying fuel planning) driven by a deterministic calculation engine:
   - `CIRCUIT_DATA` — per-circuit lap time and fuel-per-lap tables (separate columns for ACC GT3, LMU Hypercar, LMP2, GTE).
   - `LMU_CAR_CLASS` / `ACC_CAR_MOD` — map specific cars to a fuel class or per-car fuel modifier.
   - `calcRace()` / `calcQuali()` — compute laps, total fuel, pit-stop count/timing, and tire choice (`autoTire()`) from the above tables plus user inputs (tank sizes, pit duration, weather).
   - `renderRace()` / `renderQuali()` — build the results HTML from the calc output.
   - All UI strings and generated strategy text are Korean.

2. **`App.jsx`** (mounted by `main.jsx` into `#root`) — a React component intended to be Vite's entry point, but not currently wired up since `index.html` lacks the mount point/script tag described above. Instead of a local calc engine, it sends the race setup as a prompt directly to `https://api.anthropic.com/v1/messages` from the browser and expects a JSON-shaped strategy response back (see the `prompt` string in `analyze()` in `App.jsx` for the exact expected JSON schema). Note this fetch call has no API key/auth header, so it will not succeed as written.

When making changes, check which of the two implementations you're actually being asked to affect — logic and data (circuits, cars, fuel/tire tables) are duplicated with drift between them (e.g. `App.jsx`'s `GAMES` object is a simplified subset of `index.html`'s `CIRCUIT_DATA`/`GAMES` tables). Both share the same visual design language: dark carbon-fiber cockpit theme, amber (`#f5a623`) accent, JetBrains Mono (data/labels) + Inter (body) fonts.
