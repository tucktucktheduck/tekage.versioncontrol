// ═══════════════════════════════════════════════════════════
//  DYNAMIC COLOR SYSTEM
//  All hand colors flow from here. When the player changes
//  colors via the hex picker, everything updates immediately.
// ═══════════════════════════════════════════════════════════

/** Convert hex string "#rrggbb" to 0xRRGGBB integer */
export function hexToInt(hex) {
  return parseInt(hex.replace('#', ''), 16);
}

/** Convert 0xRRGGBB integer to "#rrggbb" string */
export function intToHex(n) {
  return '#' + n.toString(16).padStart(6, '0');
}

/** Lighten a hex int color by blending toward white */
export function lighten(color, amount) {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const lr = Math.round(r + (255 - r) * amount);
  const lg = Math.round(g + (255 - g) * amount);
  const lb = Math.round(b + (255 - b) * amount);
  return (lr << 16) | (lg << 8) | lb;
}

/** Blend between two hex int colors. t=0 → colorA, t=1 → colorB */
export function lerpColor(colorA, colorB, t) {
  const rA = (colorA >> 16) & 0xff, gA = (colorA >> 8) & 0xff, bA = colorA & 0xff;
  const rB = (colorB >> 16) & 0xff, gB = (colorB >> 8) & 0xff, bB = colorB & 0xff;
  const r = Math.round(rA + (rB - rA) * t);
  const g = Math.round(gA + (gB - gA) * t);
  const b = Math.round(bA + (bB - bA) * t);
  return (r << 16) | (g << 8) | b;
}

/**
 * The active color palette. Everything reads from here.
 * When colors change, call updateColors() then redraw.
 */
const colors = {
  // ── Hand colors (user-customizable) ──
  left: 0x3b82f6,
  leftLight: 0x60a5fa,
  right: 0xec4899,
  rightLight: 0xf472b6,

  // ── Fixed colors ──
  white: 0xffffff,
  purple: 0x9333ea,
  gray: 0x333333,
  grayDark: 0x1a1a1a,
  black: 0x000000,
};

/** Recalculate light variants from base colors */
export function updateColors(leftHex, rightHex) {
  colors.left = hexToInt(leftHex);
  colors.leftLight = lighten(colors.left, 0.3);
  colors.right = hexToInt(rightHex);
  colors.rightLight = lighten(colors.right, 0.3);
}

export default colors;
