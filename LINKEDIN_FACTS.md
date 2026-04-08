# Bring Sally Up – App Facts for LinkedIn

## The Problem

In a loud and noisy gym environment, the "Flower" by Moby song used for the "Bring Sally Up" push-up challenge is barely audible. You can't hear the cues telling you when to go up or down. On top of that, if you tap out mid-challenge, there's no way to save your progress — you lose track of where you failed and can't measure improvement over time.

## The Solution

**Bring Sally Up – Trainer** is a Progressive Web App (PWA) that replaces the need for the song entirely. It provides visual and audio cues synchronized to the exact song timing, tracks your progress, saves your best score, and offers structured training drills to help you build up to completing the full challenge.

## App Name

- Full: **Bring Sally Up – Trainer**
- Short: **Sally Trainer**
- Tagline: **Push-Up System · Challenge + Training**

## Two Modes

### 1. Full Challenge Mode
- Follows the exact timing of "Flower" by Moby
- **30 reps** across **4 blocks** (8, 5, 5, 12 reps)
- Each rep cycle: **6 seconds** (2s up, 4s down)
- Hold phases between blocks (isometric bottom hold)
- Total duration: **3 minutes 26 seconds** (206 seconds)
- 2-second offset at the start to match the song intro
- Tracks reps completed, elapsed time, remaining time
- Visual rep dot tracker and cue sequence timeline
- **"Tapped Out" button** — records exactly where you failed
- **High score tracking** — saves your best percentage to localStorage

### 2. Training Mode
6 configurable drills, ordered by difficulty:

| # | Drill | Difficulty | Purpose |
|---|-------|-----------|---------|
| 1 | **Tempo Reps** | Easy | Match real song tempo (4s down, 2s up) |
| 2 | **Endurance Sets** | Easy | High-rep sets for cumulative fatigue resistance |
| 3 | **Isometric Hold** | Medium | Hold bottom position — trains the hardest parts |
| 4 | **Dead-Stop Press** | Medium | Full stop on floor, release tension, then press — builds raw concentric power |
| 5 | **Fatigue Ladder** | Hard | Increasing reps + hold — simulates block→hold pattern under fatigue |
| 6 | **Ramp Protocol** | Hard | Practice actual Sally segments progressively — add one segment per session |

- All drills are fully configurable (sets, reps, hold durations, rest periods)
- Drill configurations persist across sessions via localStorage

## Key Features

- **PWA** — installable on any device, works offline after first load
- **No account required** — zero sign-up, zero tracking, zero personal data collection
- **Audio cue system** — three-state cycle:
  - **Beep mode** — distinct frequency tones per cue type (880 Hz = up, 220 Hz = down, 440 Hz = hold, etc.)
  - **Voice mode** — spoken word cues via SpeechSynthesis API ("up", "down", "hold", "stop")
  - **Off** — silent, visual only
- **Visual flash system** — full-screen color flash on cue transitions (impossible to miss)
- **Screen Wake Lock** — prevents screen from dimming during workouts
- **Haptic feedback** — vibration on cue changes (on supported devices)
- **Progress bar** with percentage display
- **Cue sequence timeline** — see what's coming next
- **Countdown indicator** per cue with "next up" label
- **Light / Dark / Auto theme** — respects system preference or manual toggle
- **Privacy-first** — only localStorage for high score and preferences, no analytics, no cookies, no server-side storage
- **Finish overlay** — completion screen with stats (reps, time) and "Again" button
- **Pause/Resume** support with pause overlay
- **Update system** — service worker with cache-first strategy, manual update check, and update toast notification

## Tech Stack

- **Vanilla JavaScript** (ES Modules) — no framework, no bundler, no build step
- **Pure CSS** with custom properties for theming (`data-theme` attribute)
- **Web Audio API** for beep generation
- **SpeechSynthesis API** for voice cues
- **Screen Wake Lock API** to prevent screen dimming
- **Service Worker** for offline caching (cache-first strategy)
- **Self-hosted fonts** — zero external CDN requests
- **Deployed on Railway** via Nixpacks with `npx serve`

## Architecture

- Single-page application, ~10 JS modules, no dependencies
- All state is module-scoped (no global state, no store library)
- Cue sequences are arrays of `{ type, duration, rep, label, subtitle }` objects
- Both modes use `requestAnimationFrame` loops for precise timing
- Service worker versioning (currently v1.22) with asset caching

## Privacy Statement

> "This application uses your browser's local storage solely to save your high score directly on your device. We do not track you or collect any personal data."

## localStorage Keys Used

| Key | Purpose |
|-----|---------|
| `sallyHighscorePct` | Best challenge completion percentage |
| `sallyTrainerConfig` | Training drill configurations |
| `sallyTheme` | Theme preference (auto/light/dark) |
| `sallyAudioEnabled` | Audio on/off state |
| `sallyAudioMode` | Audio mode (beep/voice) |

## Numbers at a Glance

- **0** external dependencies
- **0** user data collected
- **0** accounts needed
- **30** reps in the full challenge
- **4** blocks in the song structure
- **6** training drills
- **3:26** total challenge duration
- **3** audio modes (beep / voice / off)
- **3** theme options (auto / light / dark)
- **v1.22** current version
