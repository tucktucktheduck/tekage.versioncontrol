# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install       # Install dependencies
npm run dev       # Dev server → http://localhost:5173 (auto-opens browser)
npm run build     # Production build → dist/
npm run preview   # Preview production build
```

No test runner is configured. Manual browser testing is the primary verification method.

## Architecture Overview

Tekage is a browser-based piano game built on **Phaser 3** (WebGL, 1920×1080) + **Vite**. It is a **multi-page app** with two HTML entry points: `index.html` (main game) and `library.html` (song browser). The Library button navigates via `window.location.href = '/library.html'` rather than a Phaser scene switch.

### State & Settings (No Persistence)

All runtime state lives in **`src/core/state.js`** — a single exported singleton object. Everything resets on page load. Phaser object references (rectangles, text nodes, etc.) are stored in `state` alongside game data. When switching between Phaser scenes, call `resetBeginnerState()` to clear stale Phaser refs before the scene's `removeAll()` destroys them.

**`src/core/settings.js`** holds user-facing toggles (piano visualizer, blind mode, loop points, etc.), also session-only.

### Data Flow: File → Game

```
File upload / Library card click
  → fileHandler.mxHandleFile() / mxLoadFromNotes()
  → parser.mxParseMusicXML() or midiParser.parseMidi()
  → produces: [{ midi, startSec, durationSec }]
  → dagSolver.solvePlan()          ← assigns each note to a hand+key+octave
  → solverVisuals.solverBuildLookups() + solverPrepareBlocks()
  → state.mxLoaded = true          ← MainScene.update() starts rendering
```

The DAG solver output (`state.solverPlan`) is the canonical source for what key to press and when. `solverVisuals.js` renders this as falling blocks in the keyboard lane.

### Scene Structure

- **MainScene** (`src/scene/MainScene.js`) — exported as plain `create()`/`update()` functions, wrapped in a class in `main.js`. Handles: keyboard rendering, piano, hub buttons, MusicXML controls, scoring, key input.
- **BeginnerScene** (`src/scene/BeginnerScene.js`) — Phaser class. Hub UI for 4 practice modes. Each mode is lazy-imported from `src/beginner/*.js`. Uses `cleanupMode()` + `resetBeginnerState()` to avoid listener stacking.
- **LibraryScene** (`src/scene/LibraryScene.js`) — served on `library.html`. Song browser; calls `mxLoadFromNotes()` then redirects back to `index.html`.

### Key Modules

| Module | Purpose |
|--------|---------|
| `src/core/constants.js` | Layout geometry (pixel positions, keyboard rows, `FALL_SPEED = 200 px/s`), 88-key piano data |
| `src/core/keyMapping.js` | Live `leftMap`/`rightMap` (key→note name). `setBinding()` for remapping; `getSolverKeyArrays()` feeds the solver |
| `src/solver/dagSolver.js` | Beam-search Viterbi DP. Assigns notes to left/right hand with no-crossing constraint. Works identically for MusicXML and MIDI inputs |
| `src/musicxml/playback.js` | Advances `state.mxCurTime`, spawns/moves piano-lane falling notes, handles loop points |
| `src/solver/solverVisuals.js` | Spawns/moves keyboard-lane falling blocks and shift-tap indicator blocks |
| `src/audio/engine.js` | Web Audio API synth (8 instruments, no sample files). `playNote(key, noteWithOctave)` / `stopNote(key)` |
| `src/audio/noteMap.js` | `getNote(key)` — combines `keyMapping.leftMap`/`rightMap` with current octave/semitone state |
| `src/scoring/timingJudge.js` | Perfect/good/miss windows. `judgeNote(noteIdx, curTime)` writes to `state.score.hitDetails` |
| `src/scoring/glowEffect.js` | Trapezoid glow animation on key press (hand color → white gradient based on timing quality) |
| `src/ui/scrubber.js` | Seek bar with drag support. `mxSeekTo(sec)` clears played sets and repositions all falling notes |

### Two Falling Note Lanes (Both Use `FALL_SPEED`)

- **Piano lane** (`musicxml/playback.js`): Notes fall toward the 88-key piano graphic at bottom. Height = `FALL_SPEED × durationSec`.
- **Keyboard lane** (`solver/solverVisuals.js`): Solver-assigned blocks fall toward the physical keyboard layout in the center. Uses the same `FALL_SPEED` so both lanes are synchronized.

### Key Bindings (Non-Note Keys)

| Key | Action |
|-----|--------|
| Tab | Left octave +1 |
| ShiftL | Left octave −1 |
| Q | Left semitone +1 |
| A | Left semitone −1 |
| Enter | Right octave +1 |
| ShiftR | Right octave −1 |
| P | Right semitone +1 |
| ; | Right semitone −1 |
| Space | MusicXML play/pause |
| I / O | Set loop in/out (when InOut overlay is open) |

### `files/` Directory

Contains integration artifacts for v3.1 features (MIDI support, Library scene, Instruments panel). See `files/INTEGRATION.md` for instructions. These files are meant to be copied into `src/` to replace existing files — they are not live source.
