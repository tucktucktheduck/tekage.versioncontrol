import state from '../core/state.js';
import settings from '../core/settings.js';
import colors, { lerpColor } from '../core/colors.js';
import { getTimingGradient } from './timingJudge.js';

const GLOW_DURATION = 600;

export function spawnGlow(scene, keyId, hand, quality, timingOffset) {
  if (!settings.earlyLateAnimationOn) return;
  if (quality === 'miss') return;

  const keyObj = state.keyObjects[keyId];
  if (!keyObj) return;

  const baseColor = hand === 'left' ? colors.left : colors.right;
  const gradient = getTimingGradient(timingOffset);
  const glowColor = lerpColor(baseColor, colors.white, gradient);

  const g = scene.add.graphics();
  g.setDepth(15);

  const cx = keyObj.centerX;
  const bottom = keyObj.portBottom;  // anchor to bottom of key, grows downward
  const glowW = keyObj.width * 2.5;
  const glowH = 90;

  // Scale layers by accuracy: perfect = 6, good = 3, edge = 1
  const maxLayers = 6;
  const layers = Math.max(1, Math.round(maxLayers * (1 - gradient)));

  for (let l = 1; l <= layers; l++) {
    const t = l / layers;
    const alpha = (1 - t) * 0.5;
    const w = glowW * t;
    const h = glowH * t;
    g.fillStyle(glowColor, alpha);
    g.fillEllipse(cx, bottom + (glowH * 0.25), w, h);
  }

  state.glowEffects.push({
    graphics: g,
    startTime: performance.now(),
    duration: GLOW_DURATION,
  });
}

export function updateGlowEffects() {
  const now = performance.now();
  for (let i = state.glowEffects.length - 1; i >= 0; i--) {
    const glow = state.glowEffects[i];
    const elapsed = now - glow.startTime;
    const progress = elapsed / glow.duration;
    if (progress >= 1) {
      glow.graphics.destroy();
      state.glowEffects.splice(i, 1);
    } else {
      // Ease out — fast flash then slow fade
      const alpha = Math.pow(1 - progress, 1.5);
      glow.graphics.setAlpha(alpha);
    }
  }
}