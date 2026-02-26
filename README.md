# Tekage v2 — Modular Architecture

## Quick Start
```bash
npm install
npm run dev      # → http://localhost:5173
npm run build    # → dist/
```

## Folder Structure
```
tekage/
├── index.html                     # Shell + modals + overlays (More, Remap, InOut, Summary)
├── package.json / vite.config.js
└── src/
    ├── main.js                    # Entry: boots Phaser with 3 scenes, wires DOM
    ├── styles.css                 # All CSS
    │
    ├── core/                      # Shared foundations (no Phaser dependency)
    │   ├── constants.js           # Layout dims, piano data, FALL_SPEED (unified)
    │   ├── state.js               # ALL mutable state (resets on reload)
    │   ├── settings.js            # Toggles: piano viz, blind mode, stats, etc.
    │   ├── colors.js              # Dynamic color system (hex picker → everything updates)
    │   ├── keyMapping.js          # Remappable key→note bindings (integrates w/ solver)
    │   └── unzip.js               # MiniUnzip for .mxl files
    │
    ├── audio/
    │   ├── engine.js              # Web Audio synth: playNote, stopNote, noteToFreq
    │   └── noteMap.js             # getNote() — key→note (respects keyMapping.js)
    │
    ├── musicxml/
    │   ├── parser.js              # MusicXML → timed note events
    │   ├── fileHandler.js         # .mxl/.xml loading, part selection, solver trigger
    │   ├── controls.js            # Play/pause, mute, volume, speed, map, sliders
    │   └── playback.js            # Unified falling notes (same speed/height for both lanes)
    │
    ├── solver/
    │   ├── dagSolver.js           # Beam-search Viterbi DP (NO hand crossing, custom keymaps)
    │   └── solverVisuals.js       # Keyboard-lane blocks + shift tap blocks (clean borders)
    │
    ├── scoring/
    │   ├── timingJudge.js         # Perfect/good/miss timing windows
    │   ├── scoreTracker.js        # Real-time accuracy, streak, notes hit
    │   └── glowEffect.js         # Trapezoid glow: hand color → white gradient
    │
    ├── ui/
    │   ├── piano.js               # 88-key piano, range overlays, key feedback, toggleable
    │   ├── scrubber.js            # Seek bar (FIXED drag), in/out loop support
    │   ├── randomNotes.js         # Random note spawner (for Beginner scene)
    │   ├── statsPanel.js          # Right-side real-time stats display
    │   ├── hubButtons.js          # Play (→Upload+Library) / Beginner / More
    │   └── moreOverlay.js         # Wires HTML toggles ↔ settings + colors
    │
    ├── scene/
    │   ├── MainScene.js           # Gameplay: keyboard + piano + hub + stats + scoring
    │   ├── LibraryScene.js        # Song browser (Firebase/Supabase stub)
    │   └── BeginnerScene.js       # Hub: 4 mode selection
    │
    └── beginner/                  # Each mode = separate file (update without touching game)
        ├── autoSlowDown.js        # Mode 1: exponential deceleration + auto-shift toggle
        ├── practiceShifting.js    # Mode 2: Get to Dot + Random Shift Blocks
        ├── playRandomNotes.js     # Mode 3: relocated random spawner
        └── oneHandMode.js         # Mode 4: single slice, unified shift keys, hand swap

## Bug Fixes (v1 → v2)
- **DAG no-crossing**: Right hand lowest ≥ left hand highest (overlap OK)
- **Unified falling speed**: Keyboard + piano lanes share FALL_SPEED (200px/s), same height, synced arrival
- **Spacebar**: MusicXML play/pause only
- **Scrubber drag**: Fixed — pointer events properly track drag + seek
- **Clean note borders**: Consecutive same-key notes render as separate bordered rectangles
- **Key binding fix**: Keys bind to note NAMES; shifting changes octave, not the binding
- **Default octaves**: Left = 3, Right = 5

## New Features
- Scoring (accuracy, streak, longest streak, notes hit/total) — real-time + end summary
- Early/late trapezoid glow (gradient: perfect = hand color, off = white)
- Stats panel (right side, toggleable from More)
- 3-button hub: Play (hover → Upload + Library), Beginner, More
- Custom key remapping (integrates with DAG solver)
- Color customization (hex picker, immediate updates)
- In/out loop points on scrubber (I/O hotkeys)
- First-press start toggle (vs 2-second delay)
- Piano visualizer toggle, blind mode toggle
- Stukage workstation link (new tab, URL placeholder)
- Extended keyboard placeholder (future)

## How to Extend
| Want to…                        | Edit…                          |
|---------------------------------|-------------------------------|
| Add a synth sound               | `audio/engine.js`             |
| Change keyboard layout          | `core/constants.js`           |
| Add MusicXML features           | `musicxml/parser.js`          |
| Tweak solver algorithm          | `solver/dagSolver.js`         |
| Add hotstreak animations        | `scoring/glowEffect.js`       |
| Update beginner modes           | `beginner/*.js`               |
| Style the menus                 | `styles.css` + `index.html`   |
| Connect song library            | `scene/LibraryScene.js`       |
| Add extended keyboard           | `core/constants.js` + `core/keyMapping.js` |
```
