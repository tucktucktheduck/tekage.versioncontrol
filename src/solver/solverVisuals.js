// ═══════════════════════════════════════════════════════════
//  SOLVER VISUAL BLOCKS
//  Keyboard-lane note blocks and shift/tap blocks.
//  UNIFIED: same height as piano lane, synced arrival.
//  FIXED: clean borders for consecutive same-key notes.
// ═══════════════════════════════════════════════════════════

import state from '../core/state.js';
import settings from '../core/settings.js';
import colors from '../core/colors.js';
import { ANTENNA_BLOCK_WIDTH, FALL_SPEED } from '../core/constants.js';
import { updateOct } from '../ui/piano.js';


export function solverBuildLookups(plan) {
  state.solverNoteMap = new Map();
  state.solverShifts = [];
  for (const entry of plan) {
    if (entry.type === 'note') state.solverNoteMap.set(entry.noteIndex, { hand: entry.hand, key: entry.key });
    else if (entry.type === 'shift') state.solverShifts.push(entry);
  }
}

export function mxSpawnKeyboardNote(scene, noteData, noteIndex, hand, keyName) {
  const keyObj = state.keyObjects[keyName];
  if (!keyObj) return;

  const color = hand === 'left' ? colors.left : colors.right;
  // UNIFIED: same height calc as piano lane
  const noteHeight = Math.max(noteData.durationSec * FALL_SPEED, 4);
  const fallDist = keyObj.portBottom - keyObj.antennaTop;
  const travelSec = fallDist / FALL_SPEED;
  const spawnTimeSec = noteData.startSec - travelSec;

  state.mxKeyboardNotes.push({
    noteIndex, key: keyName, hand,
    startSec: noteData.startSec,
    durationSec: noteData.durationSec,
    spawnTimeSec, noteHeight, color,
    currentY: keyObj.antennaTop - noteHeight / 2,
    antennaBlock: null, portBlock: null,
    antennaDeleted: false, spawned: false, deleted: false,
  });
}

export function mxSpawnShiftBlock(scene, shiftEntry) {
  const keyObj = state.keyObjects[shiftEntry.key];
  if (!keyObj) return;

  const color = shiftEntry.hand === 'left' ? colors.left : colors.right;
  const noteHeight = 20;
  const fallDist = keyObj.portBottom - keyObj.antennaTop;
  const travelSec = fallDist / FALL_SPEED;
  const spawnTimeSec = shiftEntry.timeSec - travelSec;

  state.mxShiftBlocks.push({
    key: shiftEntry.key, hand: shiftEntry.hand,
    timeSec: shiftEntry.timeSec,
    action: shiftEntry.action || null,   // e.g. 'octave+', 'octave-', 'semi+', 'semi-'
    delta: shiftEntry.delta ?? null,     // numeric fallback
    spawnTimeSec, noteHeight, color,
    currentY: keyObj.antennaTop - noteHeight / 2,
    antennaBlock: null, portBlock: null,
    antennaDeleted: false, spawned: false, deleted: false, fired: false, isTap: true,
  });
}

/** Helper: render a block in a clipping region */
function renderBlock(scene, existing, cx, visTop, visBot, width, color, depth, strokeWidth) {
  const visH = visBot - visTop;
  if (visH <= 0) return existing;
  if (!existing) {
    const block = scene.add.rectangle(cx, (visTop + visBot) / 2, width, visH, color, 0.9);
    block.setStrokeStyle(strokeWidth, color);
    block.setDepth(depth);
    return block;
  }
  existing.setPosition(cx, (visTop + visBot) / 2);
  existing.setSize(width, visH);
  return existing;
}

export function mxUpdateKeyboardNotes(scene, delta) {
  if (!state.solverReady || !state.mxLoaded) return;
  if (!settings.fallingBlocksOn) return;

  for (const kn of state.mxKeyboardNotes) {
    if (kn.spawned || kn.deleted) continue;
    if (state.mxCurTime >= kn.spawnTimeSec && state.mxCurTime < kn.startSec + kn.durationSec + 2) kn.spawned = true;
  }

  for (let i = state.mxKeyboardNotes.length - 1; i >= 0; i--) {
    const kn = state.mxKeyboardNotes[i];
    if (!kn.spawned || kn.deleted) continue;

    const keyObj = state.keyObjects[kn.key];
    if (!keyObj) { kn.deleted = true; continue; }

    // UNIFIED: Time-based positioning — bottom edge arrives at portBottom at startSec
    const bottomY = keyObj.portBottom + (state.mxCurTime - kn.startSec) * FALL_SPEED;
    const noteTop = bottomY - kn.noteHeight;
    const noteBottom = bottomY;

    if (noteTop > keyObj.portBottom + 20) {
      if (kn.antennaBlock) kn.antennaBlock.destroy();
      if (kn.portBlock) kn.portBlock.destroy();
      kn.deleted = true;
      continue;
    }

    // Antenna region
    if (!kn.antennaDeleted) {
      if (noteTop >= keyObj.antennaBottom) {
        if (kn.antennaBlock) kn.antennaBlock.destroy();
        kn.antennaDeleted = true;
      } else {
        const visTop = Math.max(noteTop, keyObj.antennaTop);
        const visBot = Math.min(noteBottom, keyObj.antennaBottom);
        if (visBot > visTop) {
          kn.antennaBlock = renderBlock(scene, kn.antennaBlock, keyObj.centerX, visTop, visBot, ANTENNA_BLOCK_WIDTH, kn.color, 5, 3);
        }
      }
    }

    // Port region — CLEAN BORDERS: each block gets its own crisp rectangle
    if (noteBottom >= keyObj.portTop) {
      const visTop = Math.max(noteTop, keyObj.portTop);
      const visBot = Math.min(noteBottom, keyObj.portBottom);
      if (visBot > visTop && visTop < keyObj.portBottom) {
        kn.portBlock = renderBlock(scene, kn.portBlock, keyObj.centerX, visTop, visBot, keyObj.width - 10, kn.color, 3, 3);
      }
    }
  }

  state.mxKeyboardNotes = state.mxKeyboardNotes.filter(kn => !kn.deleted);
}

export function mxUpdateShiftBlocks(scene, delta) {
  if (!state.solverReady || !state.mxLoaded) return;
  if (!settings.fallingBlocksOn) return;

  for (const sb of state.mxShiftBlocks) {
    if (sb.spawned || sb.deleted) continue;
    if (state.mxCurTime >= sb.spawnTimeSec && state.mxCurTime < sb.timeSec + 2) sb.spawned = true;
  }

  for (let i = state.mxShiftBlocks.length - 1; i >= 0; i--) {
    const sb = state.mxShiftBlocks[i];
    if (!sb.spawned || sb.deleted) continue;

    const keyObj = state.keyObjects[sb.key];
    if (!keyObj) { sb.deleted = true; continue; }

    // UNIFIED: Time-based positioning — bottom edge arrives at portBottom at timeSec
    const bottomY = keyObj.portBottom + (state.mxCurTime - sb.timeSec) * FALL_SPEED;
    const noteTop = bottomY - sb.noteHeight;
    const noteBottom = bottomY;

    if (noteTop > keyObj.portBottom + 20) {
      if (sb.antennaBlock) sb.antennaBlock.destroy();
      if (sb.portBlock) sb.portBlock.destroy();
      if (settings.autoShiftOn && !sb.fired) {
        sb.fired = true;
        applyShift(sb);
      }
      sb.deleted = true;
      continue;
    }

    if (!sb.antennaDeleted) {
      if (noteTop >= keyObj.antennaBottom) {
        if (sb.antennaBlock) sb.antennaBlock.destroy();
        sb.antennaDeleted = true;
      } else {
        const visTop = Math.max(noteTop, keyObj.antennaTop);
        const visBot = Math.min(noteBottom, keyObj.antennaBottom);
        if (visBot > visTop) sb.antennaBlock = renderBlock(scene, sb.antennaBlock, keyObj.centerX, visTop, visBot, ANTENNA_BLOCK_WIDTH, sb.color, 5, 3);
      }
    }

    if (noteBottom >= keyObj.portTop) {
      const visTop = Math.max(noteTop, keyObj.portTop);
      const visBot = Math.min(noteBottom, keyObj.portBottom);
      if (visBot > visTop && visTop < keyObj.portBottom) {
        sb.portBlock = renderBlock(scene, sb.portBlock, keyObj.centerX, visTop, visBot, keyObj.width - 10, sb.color, 3, 3);
      }
    }
  }

  state.mxShiftBlocks = state.mxShiftBlocks.filter(sb => !sb.deleted);
}

export function mxClearSolverBlocks() {
  for (const kn of state.mxKeyboardNotes) {
    if (kn.antennaBlock) kn.antennaBlock.destroy();
    if (kn.portBlock) kn.portBlock.destroy();
  }
  state.mxKeyboardNotes = [];
  for (const sb of state.mxShiftBlocks) {
    if (sb.antennaBlock) sb.antennaBlock.destroy();
    if (sb.portBlock) sb.portBlock.destroy();
  }
  state.mxShiftBlocks = [];
  state.mxKeyboardPlayed.clear();
  state.mxShiftPlayed.clear();
}

export function solverPrepareBlocks(scene) {
  if (!state.solverReady || !state.mxScene) return;
  mxClearSolverBlocks();
  for (const entry of state.solverPlan) {
    if (entry.type === 'note') {
      const noteData = state.mxNotes[entry.noteIndex];
      if (noteData) mxSpawnKeyboardNote(scene, noteData, entry.noteIndex, entry.hand, entry.key);
    } else if (entry.type === 'shift') {
      mxSpawnShiftBlock(scene, entry);
    }
  }
}



// ── AUTO-SHIFT HELPER ──
function applyShift(sb) {
  if (!state.mxScene) return;
  if (sb.hand === 'left') {
    if (sb.action === 'octave+') state.octaveLeft = Math.min(7, state.octaveLeft + 1);
    else if (sb.action === 'octave-') state.octaveLeft = Math.max(0, state.octaveLeft - 1);
    else if (sb.action === 'semi+') state.semitoneLeft += 1;
    else if (sb.action === 'semi-') state.semitoneLeft -= 1;
    // Fallback: if shift entry just has a numeric delta
    else if (typeof sb.delta === 'number') state.octaveLeft = Math.min(7, Math.max(0, state.octaveLeft + sb.delta));
  } else {
    if (sb.action === 'octave+') state.octaveRight = Math.min(7, state.octaveRight + 1);
    else if (sb.action === 'octave-') state.octaveRight = Math.max(0, state.octaveRight - 1);
    else if (sb.action === 'semi+') state.semitoneRight += 1;
    else if (sb.action === 'semi-') state.semitoneRight -= 1;
    else if (typeof sb.delta === 'number') state.octaveRight = Math.min(7, Math.max(0, state.octaveRight + sb.delta));
  }
  updateOct(state.mxScene);
}