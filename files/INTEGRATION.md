# Tekage v3.1 — Integration Guide
## Summary of Changes

---

## Files to Copy

Copy these files to your project at the paths shown:

| Generated File | Destination |
|---|---|
| `midiParser.js` | `src/musicxml/midiParser.js` |
| `fileHandler.js` | `src/musicxml/fileHandler.js` *(replaces existing)* |
| `LibraryScene.js` | `src/scene/LibraryScene.js` *(replaces existing)* |
| `engine.js` | `src/audio/engine.js` *(replaces existing)* |
| `moreOverlay.js` | `src/ui/moreOverlay.js` *(replaces existing)* |
| `hubButtons.js` | `src/ui/hubButtons.js` *(replaces existing)* |

---

## 1. Add LibraryScene to Phaser Config (`src/main.js`)

Import and add LibraryScene to the game scenes list:

```js
import LibraryScene from './scene/LibraryScene.js';

// In your Phaser.Game config:
scene: [MainScene, BeginnerScene, LibraryScene]
```

---

## 2. Wire Library button in MainScene

In your `MainScene.js` (or wherever `createHubButtons` is called), add an `onLibrary` callback:

```js
createHubButtons(this, {
  onUpload: () => { /* existing upload logic */ },
  onLibrary: () => {
    this.scene.start('LibraryScene');
  },
  onBeginner: () => { /* existing beginner logic */ },
  onMore: () => openMoreOverlay(),
});
```

The `hubButtons.js` already has a fallback that calls `scene.scene.start('LibraryScene')` if no `onLibrary` callback is provided, so this is optional but explicit.

---

## 3. File upload — update the accept attribute

In `index.html`, find the hidden file input and update the `accept` attribute to include MIDI:

```html
<!-- Find your hidden file input, update accept to include midi -->
<input type="file" id="fileInput" accept=".xml,.musicxml,.mxl,.mid,.midi" style="display:none">
```

---

## 4. Update `index.html` MORE overlay

Replace your existing `#moreOverlay` div content with the structure from `more-overlay-html-snippet.html`.

**Key structural changes:**
- Added tab bar: `Settings | Instruments | Remap | Loop`
- Added `<div id="instrumentGrid" class="instrument-grid">` inside the Instruments tab pane
- Changed "esteka" → "Stukage" on the `#btnStukage` button label

**Minimum required HTML structure inside the overlay:**
```html
<div class="more-tabs">
  <button class="more-tab-btn active" data-tab="settings">Settings</button>
  <button class="more-tab-btn" data-tab="instruments">Instruments</button>
  <button class="more-tab-btn" data-tab="remap">Remap Keys</button>
  <button class="more-tab-btn" data-tab="loop">Loop</button>
</div>

<!-- Settings tab (existing content) -->
<div id="tab-settings" class="more-tab-pane active">
  <!-- your existing toggles, color pickers, etc. -->
  <button id="btnStukage">🔗 Open Stukage</button>
</div>

<!-- New: Instruments tab -->
<div id="tab-instruments" class="more-tab-pane">
  <div id="instrumentGrid" class="instrument-grid"></div>
</div>

<!-- Remap tab (was a separate overlay, now a tab) -->
<div id="tab-remap" class="more-tab-pane">
  <div id="remapGrid" class="remap-grid"></div>
</div>

<!-- Loop tab -->
<div id="tab-loop" class="more-tab-pane">
  <button id="btnInOut">🔁 Open Loop Editor</button>
</div>
```

---

## 5. Add CSS to `styles.css`

Append all the rules from `styles-additions.css` to your existing `src/styles.css`.

---

## 6. Settings — add `stukageUrl`

In `src/core/settings.js`, ensure you have:

```js
stukageUrl: 'https://stukage.com',  // or your actual URL
```

---

## What Each Change Does

### 🎵 Library Scene (Feature 1)
- Clicking **LIBRARY** under the PLAY button launches `LibraryScene`
- Browse 8,800+ chord progressions filtered by key, category (Major/Minor/Modal), style, and search
- Each card has a **PLAY** button — instantly generates note data and loads it into the game exactly like an uploaded file
- Back button returns to MainScene

### 📁 MIDI Import (Feature 2)
- The file handler now detects `.mid` / `.midi` extensions
- `midiParser.js` parses the binary MIDI format: handles Format 0/1/2, tempo maps, running status, Note On/Off events
- Parsed notes feed into the same `mxLoadFromNotes()` → `solvePlan()` → MainScene pipeline
- The DAG solver already handles any flat note array, so MIDI files are solved the same way as MusicXML

### 🎹 Instruments Panel (Feature 3)
- **8 instruments** available under MORE → Instruments tab:
  - Grand Piano, Upright Piano, Electric Piano (FM), Synth Lead, Pipe Organ, Vibraphone, Soft Pad, Harpsichord
- All synthesized via Web Audio API — zero latency, no sample files needed
- Selection persists for the session; clicking a card highlights it with a cyan border

### 🔗 Stukage Fix (Feature 4)
- All occurrences of "esteka" → "stukage" in `moreOverlay.js`
- `#btnStukage` opens `settings.stukageUrl` in a new tab

---

## DAG Solver — No Changes Needed

The existing `dagSolver.js` works for MIDI files as-is. MIDI notes are parsed into the same `{ midi, startSec, durationSec }` format that MusicXML produces, so `solvePlan()` handles them identically. No modifications required.
