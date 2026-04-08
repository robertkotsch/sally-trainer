# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

"Bring Sally Up" is a PWA workout timer/trainer for the push-up challenge based on the song "Flower" by Moby. It has two modes:
- **Full Challenge** — follows the exact song timing (30 reps across 4 blocks with hold phases, 3:26 total)
- **Training Mode** — configurable drills (Tempo Reps, Endurance Sets, Isometric Hold, Dead-Stop Press, Fatigue Ladder, Ramp Protocol)

## Running

```bash
npx serve . -p 8080    # static file server, no build step
```

Deployed to Railway via `railway.json` using the `serve` package.

## Architecture

Vanilla JS (ES modules), no framework, no bundler. Single-page app served as static files.

- `index.html` — all markup, both panels (challenge + training), finish overlays, info modal
- `styles.css` — all styling including light/dark themes via `data-theme` attribute and CSS custom properties
- `sw.js` — service worker with cache-first strategy; version tracked via `CACHE_NAME = 'sally-vX.XX'`
- `js/main.js` — entry point, DOM wiring, tab switching, service worker registration with update toast
- `js/challengeData.js` — timing constants and sequence builder for the full challenge (block structure: `BLOCKS = [8, 5, 5, 12]` reps with holds between)
- `js/challenge.js` — challenge mode state machine (start/pause/death/reset), `requestAnimationFrame` loop
- `js/drills.js` — drill catalogue with configurable `build(cfg)` functions that produce cue sequences
- `js/training.js` — training mode state machine, drill config UI builder, localStorage persistence
- `js/audio.js` — Web Audio API beeps + SpeechSynthesis voice mode, three-state cycle (beep/voice/off)
- `js/flash.js` — full-screen color flash on cue transitions
- `js/utils.js` — `fmt()` time formatting, `vibrate()` wrapper, `setBoxState()` DOM updater
- `js/theme.js` — auto/light/dark theme toggle with localStorage persistence
- `js/wakeLock.js` — Screen Wake Lock API to prevent screen dimming during workouts

## Key Patterns

- **Cue sequences** are arrays of `{ t, d, r?, lbl?, sub?, sn? }` objects where `t` is cue type (up/down/hold/rest/dead), `d` is duration in seconds. Challenge and training modes both iterate these via `requestAnimationFrame` loops.
- **State is module-scoped** — each mode (challenge.js, training.js) maintains its own running/paused/countdown state variables at module level.
- **localStorage keys**: `sallyHighscorePct`, `sallyTrainerConfig`, `sallyTheme`, `sallyAudioEnabled`, `sallyAudioMode`
- **Service worker versioning**: bump `CACHE_NAME` in `sw.js` and update the `ASSETS_TO_CACHE` array when adding new files. The app shows an update toast rather than auto-refreshing.
- **Fonts are self-hosted** in `fonts/` (no external CDN requests). `fonts_google.css` exists as reference but `fonts/fonts.css` is what's actually used.
- **No test framework** is configured.
