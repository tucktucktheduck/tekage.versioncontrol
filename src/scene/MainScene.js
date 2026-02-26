// ═══════════════════════════════════════════════════════════
//  MAIN SCENE — create()
//  Hub buttons + keyboard + piano + scrubber + input handlers
//  Spacebar = MusicXML play/pause
// ═══════════════════════════════════════════════════════════

import state from '../core/state.js';
import settings from '../core/settings.js';
import colors from '../core/colors.js';
import {
  keyboardLayout, keyGap, PORT_HEIGHT, ANTENNA_HEIGHT, ANTENNA_WIDTH,
  rowYPositions, FALL_SPEED, ANTENNA_BLOCK_WIDTH, MAX_CONCURRENT_NOTES,
} from '../core/constants.js';
import { leftMap, rightMap, fnKeys, isLeftKey } from '../core/keyMapping.js';
import { initAudio, playNote, stopNote } from '../audio/engine.js';
import { getNote } from '../audio/noteMap.js';
import { drawPiano, updateOct, pressKey, releaseKey } from '../ui/piano.js';
import { createScrubber, updateScrubber } from '../ui/scrubber.js';
import { createHubButtons } from '../ui/hubButtons.js';
import { openMoreOverlay } from '../ui/moreOverlay.js';
import { createStatsPanel, updateStatsPanel } from '../ui/statsPanel.js';
import { mxTogglePlay, mxToggleMute, mxToggleVolSlider, mxToggleSpdSlider, mxShowMusicMap, mxUpdateButtons } from '../musicxml/controls.js';
import { mxUpdateFallingNotes } from '../musicxml/playback.js';
import { mxUpdateKeyboardNotes, mxUpdateShiftBlocks } from '../solver/solverVisuals.js';
import { updateGlowEffects } from '../scoring/glowEffect.js';
import { judgeNote, GOOD_WINDOW } from '../scoring/timingJudge.js';
import { spawnGlow } from '../scoring/glowEffect.js';
import { midiToNoteName } from '../audio/engine.js';

export function create() {
  const s = this;
  state.mxScene = s;

  // ── TITLE ──
  const title = s.add.text(1920 - 50, 65, 'TEKAGE', {
    fontFamily: 'Orbitron', fontSize: '72px', color: '#fff',
  }).setOrigin(1, 0);
  title.setShadow(0, 0, '#3b82f6', 30, false, true);
  title.setStroke('#3b82f6', 2);
  title.setFixedSize(520, 0);

  // ── HUB BUTTONS (Play/Beginner/More) ──
  createHubButtons(s, {
    onUpload: () => document.getElementById('mxFileInput').click(),
    onLibrary: () => { window.location.href = '/library.html'; },
    onBeginner: () => s.scene.start('BeginnerScene'),
    onMore: () => openMoreOverlay(),
  });

  // ── RIGHT BUTTONS (MusicXML controls — hidden until song loaded) ──
  const rightBtnX = 1920 - 50 - 100;
  const btnW = 200, btnH = 55;
  const rightSpacing = btnH + 12;
  const middleRowY = rowYPositions[1];
  const rightStartY = middleRowY - rightSpacing * 2.5;

  function makeRightBtn(idx, label, strokeColor, cb) {
    const y = rightStartY + idx * rightSpacing;
    const btn = s.add.rectangle(rightBtnX, y, btnW, btnH, colors.black).setInteractive();
    btn.setStrokeStyle(3, strokeColor);
    const txt = s.add.text(rightBtnX, y, label, {
      fontFamily: 'Rajdhani', fontSize: '22px', color: '#fff', fontStyle: 'bold',
    }).setOrigin(0.5);
    btn.on('pointerdown', cb);
    return { btn, txt };
  }

  const r1 = makeRightBtn(1, '▶ PLAY', colors.right, () => mxTogglePlay());
  state.btnPlay = r1.btn; state.btnPlayText = r1.txt;
  const r2 = makeRightBtn(2, '🔊 MUTE', colors.left, () => mxToggleMute());
  state.btnMute = r2.btn; state.btnMuteText = r2.txt;
  const r3 = makeRightBtn(3, '🔉 VOLUME', colors.right, () => mxToggleVolSlider());
  state.btnVolume = r3.btn; state.btnVolumeText = r3.txt;
  const r4 = makeRightBtn(4, '🗺 MAP', colors.left, () => { if (state.mxLoaded) mxShowMusicMap(); });
  state.btnMap = r4.btn; state.btnMapText = r4.txt;
  const r5 = makeRightBtn(5, '⏩ SPEED', colors.right, () => mxToggleSpdSlider());
  state.btnSpeed = r5.btn; state.btnSpeedText = r5.txt;
  mxUpdateButtons();

  // ── STATS PANEL ──
  createStatsPanel(s);

  // ── KEYBOARD LAYOUT ──
  keyboardLayout.forEach((row, ri) => {
    let x = row.startX;
    row.keys.forEach((keyData) => {
      let lk;
      if (keyData.key === 'ShiftL') lk = 'shift_l';
      else if (keyData.key === 'ShiftR') lk = 'shift_r';
      else lk = keyData.key.toLowerCase();

      let dk;
      if (keyData.key === 'Tab') dk = 'TAB';
      else if (keyData.key === 'Enter') dk = 'ENTE';
      else if (keyData.key === 'ShiftL' || keyData.key === 'ShiftR') dk = 'SHIF';
      else dk = keyData.key.toUpperCase();

      const isGreyed = (lk === 'g' || lk === 'h');
      const noteInfo = isGreyed ? null : getNote(lk);
      const isShiftL = keyData.key === 'ShiftL', isShiftR = keyData.key === 'ShiftR';
      const isShift = isShiftL || isShiftR;
      const isFn = keyData.key === 'Tab' || keyData.key === 'Enter' || isShift || lk === 'q' || lk === 'a' || lk === 'p' || lk === ';';

      let fill = colors.grayDark, stroke = colors.gray, isBlack = noteInfo && noteInfo.includes('#');
      const keyY = row.y, portTop = keyY - PORT_HEIGHT / 2, portBottom = keyY + PORT_HEIGHT / 2;

      if (noteInfo && !isFn) {
        fill = isBlack ? colors.grayDark : colors.white;
        stroke = isLeftKey(lk) ? colors.left : colors.right;
        s.add.rectangle(x + keyData.w / 2, (portTop - ANTENNA_HEIGHT + portTop) / 2, ANTENNA_WIDTH, ANTENNA_HEIGHT, stroke, 0.4).setDepth(0);
      }
      if (isFn) {
        if (keyData.key === 'Tab' || lk === 'q' || lk === 'a' || isShiftL) stroke = colors.left;
        else if (keyData.key === 'Enter' || lk === 'p' || lk === ';' || isShiftR) stroke = colors.right;
        s.add.rectangle(x + keyData.w / 2, (portTop - ANTENNA_HEIGHT + portTop) / 2, ANTENNA_WIDTH, ANTENNA_HEIGHT, stroke, 0.4).setDepth(0);
      }

      const rect = s.add.rectangle(x + keyData.w / 2, keyY, keyData.w - 6, PORT_HEIGHT - 6, fill);
      rect.setStrokeStyle(4, stroke);
      const lc = fill === colors.white ? '#000' : '#fff';
      const label = s.add.text(x + keyData.w / 2, keyY - 12, dk, { fontFamily: 'Rajdhani', fontSize: '16px', color: lc, fontStyle: 'bold' }).setOrigin(0.5);

      let nLabel = null;
      if (noteInfo && !isFn) {
        // Show note NAME only (e.g., "C", "F#") — never changes with shifting
        const noteName = leftMap[lk] || rightMap[lk] || '';
        nLabel = s.add.text(x + keyData.w / 2, keyY + 14, noteName, {
          fontFamily: 'Rajdhani', fontSize: '14px', color: isBlack ? '#60a5fa' : '#3b82f6', fontStyle: 'bold',
        }).setOrigin(0.5);
      }
      if (lk === 'q') s.add.text(x + keyData.w / 2, keyY + 14, '+1', { fontFamily: 'Rajdhani', fontSize: '13px', color: '#3b82f6', fontStyle: 'bold' }).setOrigin(0.5);
      else if (lk === 'a') s.add.text(x + keyData.w / 2, keyY + 14, '-1', { fontFamily: 'Rajdhani', fontSize: '13px', color: '#3b82f6', fontStyle: 'bold' }).setOrigin(0.5);
      else if (lk === 'p') s.add.text(x + keyData.w / 2, keyY + 14, '+1', { fontFamily: 'Rajdhani', fontSize: '13px', color: '#ec4899', fontStyle: 'bold' }).setOrigin(0.5);
      else if (lk === ';') s.add.text(x + keyData.w / 2, keyY + 14, '-1', { fontFamily: 'Rajdhani', fontSize: '13px', color: '#ec4899', fontStyle: 'bold' }).setOrigin(0.5);

      state.keyObjects[lk] = {
        rect, label, nLabel, fill, stroke, isBlack, isFn,
        centerX: x + keyData.w / 2, centerY: keyY, width: keyData.w, height: PORT_HEIGHT, rowIndex: ri,
        antennaTop: portTop - ANTENNA_HEIGHT, antennaBottom: portTop, portTop, portBottom,
      };
      x += keyData.w + keyGap;
    });
  });

  drawPiano(s);
  createScrubber(s);

  // ── KEY INPUT ──
  s.input.keyboard.on('keydown', e => {
    let k = e.key.toLowerCase();
    initAudio();

    // Spacebar = MusicXML play/pause
    if (k === ' ') { e.preventDefault(); mxTogglePlay(); return; }

    if (k === 'shift' && e.location === 1) k = 'shift_l';
    if (k === 'shift' && e.location === 2) k = 'shift_r';
    state.physicallyPressedKeys.add(k);

    // First-press start mode
    if (state.mxWaitingForFirstPress && state.mxLoaded) {
      state.mxWaitingForFirstPress = false;
      state.mxPlaying = true;
      state.mxLastTs = null;
      mxUpdateButtons();
    }

    // Octave shifts
    if (k === 'tab') { e.preventDefault(); state.octaveLeft = Math.min(7, state.octaveLeft + 1); updateOct(s); return; }
    if (k === 'shift_l') { state.octaveLeft = Math.max(0, state.octaveLeft - 1); updateOct(s); return; }
    if (k === 'enter') { state.octaveRight = Math.min(7, state.octaveRight + 1); updateOct(s); return; }
    if (k === 'shift_r') { state.octaveRight = Math.max(0, state.octaveRight - 1); updateOct(s); return; }
    // Semitone shifts
    if (k === 'q') { state.semitoneLeft += 1; updateOct(s); return; }
    if (k === 'a') { state.semitoneLeft -= 1; updateOct(s); return; }
    if (k === 'p') { state.semitoneRight += 1; updateOct(s); return; }
    if (k === ';') { state.semitoneRight -= 1; updateOct(s); return; }

    if (e.repeat) return;
    if (!state.keyObjects[k]) return;
    const note = getNote(k);
    if (!note) return;

    const noteName = note.match(/^([A-G]#?)/)[1];
    const isLeftHand = isLeftKey(k);

    state.activeKeys.forEach((activeNote, activeKey) => {
      const activeNoteName = activeNote.match(/^([A-G]#?)/)[1];
      const activeIsLeftHand = isLeftKey(activeKey);
      if (activeNoteName === noteName && activeIsLeftHand === isLeftHand && activeKey !== k) {
        stopNote(activeKey, true);
        state.activeKeys.delete(activeKey);
        releaseKey(activeKey, activeNote, s);
      }
    });

    state.activeKeys.set(k, note);
    pressKey(k, s);
    playNote(k, note);

    // ── TIMING JUDGMENT + GLOW ──
    if (state.mxLoaded && state.mxPlaying) {
      const hand = isLeftHand ? 'left' : 'right';
      let bestIdx = -1, bestOffset = Infinity;
      for (let i = 0; i < state.mxNotes.length; i++) {
        if (state.score.hitDetails.has(i)) continue; // already judged
        const mn = state.mxNotes[i];
        if (midiToNoteName(mn.midi) !== note) continue;
        const offset = Math.abs(state.mxCurTime - mn.startSec);
        if (offset <= GOOD_WINDOW && offset < bestOffset) {
          bestOffset = offset;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        const quality = judgeNote(bestIdx, state.mxCurTime);
        spawnGlow(s, k, hand, quality, bestOffset);
      }
    }
  });

  s.input.keyboard.on('keyup', e => {
    let k = e.key.toLowerCase();
    if (k === ' ') return;
    if (k === 'shift' && e.location === 1) k = 'shift_l';
    if (k === 'shift' && e.location === 2) k = 'shift_r';
    state.physicallyPressedKeys.delete(k);
    if (fnKeys.has(k)) return;
    if (!state.keyObjects[k]) { if (state.activeAudio.has(k)) stopNote(k, true); return; }
    stopNote(k);
    if (state.activeKeys.has(k)) {
      const note = state.activeKeys.get(k);
      state.activeKeys.delete(k);
      releaseKey(k, note, s);
    }
  });
}

// ── UPDATE ──
export function update(time, delta) {
  mxUpdateFallingNotes(this, delta);
  mxUpdateKeyboardNotes(this, delta);
  mxUpdateShiftBlocks(this, delta);
  updateScrubber();
  updateStatsPanel();
  updateGlowEffects();
}
