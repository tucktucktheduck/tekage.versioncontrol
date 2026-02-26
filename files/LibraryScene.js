// ═══════════════════════════════════════════════════════════
//  LIBRARY SCENE
//  Browse the free-midi-chords library and load progressions
//  directly into the game via mxLoadFromNotes().
// ═══════════════════════════════════════════════════════════

import { mxLoadFromNotes } from '../musicxml/fileHandler.js';

// ── Progression database (key × category × style) ──
const KEYS = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const CATEGORIES = ['Major', 'Minor', 'Modal'];
const STYLES = ['straight', 'pop', 'pop2', 'soul', 'hiphop2'];

// Common progressions as semitone arrays from root
// Each entry: [name, chords] where chords is array of semitone offsets for each chord root
const PROGRESSIONS = [
  ['I-V-vi-IV',     [0, 7, 9, 5]],
  ['I-IV-V',        [0, 5, 7]],
  ['I-vi-IV-V',     [0, 9, 5, 7]],
  ['ii-V-I',        [2, 7, 0]],
  ['I-IV-vi-V',     [0, 5, 9, 7]],
  ['vi-IV-I-V',     [9, 5, 0, 7]],
  ['I-iii-IV-V',    [0, 4, 5, 7]],
  ['I-V-IV',        [0, 7, 5]],
  ['I-ii-IV-V',     [0, 2, 5, 7]],
  ['I-IV-I-V',      [0, 5, 0, 7]],
  ['iii-vi-II-V',   [4, 9, 2, 7]],
  ['I-vi-ii-V',     [0, 9, 2, 7]],
];

// Chord intervals by category (semitones above root for triad)
const CHORD_INTERVALS = {
  Major: [0, 4, 7],
  Minor: [0, 3, 7],
  Modal: [0, 3, 7],  // Dorian-ish default
};

// Style rhythmic patterns (note durations in seconds per chord)
const STYLE_PATTERNS = {
  straight: { noteDur: 0.5, restDur: 0.0, chordsPerBeat: 2 },
  pop:      { noteDur: 0.4, restDur: 0.1, chordsPerBeat: 2 },
  pop2:     { noteDur: 0.35, restDur: 0.15, chordsPerBeat: 3 },
  soul:     { noteDur: 0.45, restDur: 0.05, chordsPerBeat: 2 },
  hiphop2:  { noteDur: 0.3, restDur: 0.2, chordsPerBeat: 4 },
};

const CAT_COLORS = { Major: 0x84cc16, Minor: 0xef4444, Modal: 0xa855f7 };
const CAT_HEX    = { Major: '#84cc16', Minor: '#ef4444', Modal: '#a855f7' };

export default class LibraryScene extends Phaser.Scene {
  constructor() { super({ key: 'LibraryScene' }); }

  create() {
    this._filters = { key: 'All', category: 'All', style: 'All', search: '' };
    this._page = 0;
    this._perPage = 8;
    this._allEntries = this._buildEntries();
    this._filtered = [...this._allEntries];

    this._drawBackground();
    this._drawHeader();
    this._drawFilters();
    this._drawGrid();
    this._drawBackButton();
    this._drawSearchBox();
  }

  _buildEntries() {
    const entries = [];
    for (const key of KEYS) {
      for (const cat of CATEGORIES) {
        for (const style of STYLES) {
          for (const [name, chords] of PROGRESSIONS) {
            entries.push({ key, category: cat, style, name, chords });
          }
        }
      }
    }
    return entries;
  }

  _drawBackground() {
    this.add.rectangle(960, 540, 1920, 1080, 0x0a0a0f).setDepth(0);
    // Subtle grid lines
    const g = this.add.graphics().setDepth(0);
    g.lineStyle(1, 0x1a1a2e, 0.5);
    for (let x = 0; x < 1920; x += 60) g.lineBetween(x, 0, x, 1080);
    for (let y = 0; y < 1080; y += 60) g.lineBetween(0, y, 1920, y);
  }

  _drawHeader() {
    this.add.text(960, 40, '♪ CHORD LIBRARY', {
      fontFamily: 'Rajdhani', fontSize: '42px', color: '#e2e8f0', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(10);

    this.add.text(960, 82, 'Browse chord progressions from the free-midi-chords collection',{
      fontFamily: 'Rajdhani', fontSize: '18px', color: '#64748b',
    }).setOrigin(0.5).setDepth(10);

    // Divider
    const g = this.add.graphics().setDepth(10);
    g.lineStyle(2, 0x3b82f6, 0.6);
    g.lineBetween(100, 100, 1820, 100);
  }

  _drawFilters() {
    const y = 130;

    // Key filter
    this.add.text(60, y, 'KEY:', { fontFamily: 'Rajdhani', fontSize: '16px', color: '#94a3b8', fontStyle: 'bold' }).setDepth(10);
    const keyOptions = ['All', ...KEYS];
    let kx = 110;
    for (const k of keyOptions) {
      const btn = this._filterBtn(kx, y, k, 'key', k === '#' ? 36 : (k === 'All' ? 50 : 42));
      kx += btn.width + 6;
    }

    // Category filter
    this.add.text(60, y + 40, 'CAT:', { fontFamily: 'Rajdhani', fontSize: '16px', color: '#94a3b8', fontStyle: 'bold' }).setDepth(10);
    const catOptions = ['All', ...CATEGORIES];
    let cx = 110;
    for (const c of catOptions) {
      const btn = this._filterBtn(cx, y + 40, c, 'category', c === 'All' ? 50 : 80);
      cx += btn.width + 6;
    }

    // Style filter
    this.add.text(60, y + 80, 'STYLE:', { fontFamily: 'Rajdhani', fontSize: '16px', color: '#94a3b8', fontStyle: 'bold' }).setDepth(10);
    const styleOptions = ['All', ...STYLES];
    let sx = 115;
    for (const s of styleOptions) {
      const btn = this._filterBtn(sx, y + 80, s, 'style', s === 'All' ? 50 : 90);
      sx += btn.width + 6;
    }
  }

  _filterBtn(x, y, label, filterKey, w = 60) {
    const h = 28;
    const isActive = () => this._filters[filterKey] === label;
    const bg = this.add.rectangle(x + w/2, y + h/2, w, h, 0x1e293b).setDepth(10).setInteractive({ useHandCursor: true });
    const txt = this.add.text(x + w/2, y + h/2, label, {
      fontFamily: 'Rajdhani', fontSize: '13px', color: isActive() ? '#3b82f6' : '#94a3b8', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(11);

    const refresh = () => {
      const active = isActive();
      bg.setStrokeStyle(active ? 2 : 1, active ? 0x3b82f6 : 0x334155);
      txt.setColor(active ? '#3b82f6' : '#94a3b8');
    };
    refresh();

    bg.on('pointerdown', () => {
      this._filters[filterKey] = label;
      this._page = 0;
      this._applyFilters();
      // Refresh all filter buttons
      this.scene.restart(); // Simple approach: restart scene with filters saved
    });

    bg.on('pointerdown', () => {
      this._filters[filterKey] = label;
      this._page = 0;
      this._applyFiltersAndRedraw();
    });

    return { width: w, height: h };
  }

  _applyFilters() {
    const f = this._filters;
    this._filtered = this._allEntries.filter(e => {
      if (f.key !== 'All' && e.key !== f.key) return false;
      if (f.category !== 'All' && e.category !== f.category) return false;
      if (f.style !== 'All' && e.style !== f.style) return false;
      if (f.search) {
        const q = f.search.toLowerCase();
        if (!e.name.toLowerCase().includes(q) && !e.key.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }

  _applyFiltersAndRedraw() {
    this._applyFilters();
    this._clearGrid();
    this._drawGrid();
  }

  _gridCards = [];
  _pageBtns = [];

  _clearGrid() {
    for (const obj of this._gridCards) obj.destroy();
    this._gridCards = [];
    for (const obj of this._pageBtns) obj.destroy();
    this._pageBtns = [];
  }

  _drawGrid() {
    const startY = 290;
    const cardW = 430, cardH = 130;
    const cols = 4, rows = 2;
    const gapX = 20, gapY = 14;
    const totalW = cols * cardW + (cols - 1) * gapX;
    const startX = (1920 - totalW) / 2;

    const pageEntries = this._filtered.slice(this._page * this._perPage, (this._page + 1) * this._perPage);

    for (let i = 0; i < pageEntries.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = startX + col * (cardW + gapX) + cardW / 2;
      const cy = startY + row * (cardH + gapY) + cardH / 2;
      this._drawCard(cx, cy, cardW, cardH, pageEntries[i]);
    }

    this._drawPagination(startY + rows * (cardH + gapY) + 20);
  }

  _drawCard(cx, cy, w, h, entry) {
    const objs = [];
    const catColor = CAT_COLORS[entry.category] || 0xffffff;
    const catHex = CAT_HEX[entry.category] || '#ffffff';

    const bg = this.add.rectangle(cx, cy, w, h, 0x0f172a).setDepth(20).setInteractive({ useHandCursor: true });
    bg.setStrokeStyle(1, 0x1e293b);
    objs.push(bg);

    // Color accent bar on left
    const bar = this.add.rectangle(cx - w/2 + 4, cy, 4, h - 4, catColor).setDepth(21);
    objs.push(bar);

    // Key badge
    const keyBg = this.add.rectangle(cx - w/2 + 40, cy - h/2 + 20, 44, 24, catColor, 0.15).setDepth(21);
    const keyTxt = this.add.text(cx - w/2 + 40, cy - h/2 + 20, entry.key, {
      fontFamily: 'Rajdhani', fontSize: '14px', color: catHex, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(22);
    objs.push(keyBg, keyTxt);

    // Category
    const catTxt = this.add.text(cx - w/2 + 90, cy - h/2 + 20, entry.category.toUpperCase(), {
      fontFamily: 'Rajdhani', fontSize: '12px', color: '#64748b', fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(22);
    objs.push(catTxt);

    // Progression name
    const nameTxt = this.add.text(cx - w/2 + 15, cy - h/2 + 48, entry.name, {
      fontFamily: 'Rajdhani', fontSize: '20px', color: '#e2e8f0', fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(22);
    objs.push(nameTxt);

    // Style tag
    const styleTxt = this.add.text(cx - w/2 + 15, cy + h/2 - 22, '♩ ' + entry.style, {
      fontFamily: 'Rajdhani', fontSize: '13px', color: '#475569',
    }).setOrigin(0, 0.5).setDepth(22);
    objs.push(styleTxt);

    // PLAY button
    const playBtnBg = this.add.rectangle(cx + w/2 - 52, cy, 80, 34, 0x3b82f6).setDepth(22).setInteractive({ useHandCursor: true });
    const playBtnTxt = this.add.text(cx + w/2 - 52, cy, '▶ PLAY', {
      fontFamily: 'Rajdhani', fontSize: '15px', color: '#fff', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(23);
    objs.push(playBtnBg, playBtnTxt);

    // Hover effects
    bg.on('pointerover', () => {
      bg.setStrokeStyle(2, catColor, 0.5);
      bg.setFillStyle(0x1e293b);
    });
    bg.on('pointerout', () => {
      bg.setStrokeStyle(1, 0x1e293b);
      bg.setFillStyle(0x0f172a);
    });
    playBtnBg.on('pointerover', () => playBtnBg.setFillStyle(0x2563eb));
    playBtnBg.on('pointerout', () => playBtnBg.setFillStyle(0x3b82f6));

    playBtnBg.on('pointerdown', () => this._playEntry(entry));
    playBtnTxt.on('pointerdown', () => this._playEntry(entry));

    this._gridCards.push(...objs);
  }

  _drawPagination(y) {
    const totalPages = Math.ceil(this._filtered.length / this._perPage);
    if (totalPages <= 1) return;

    const pageText = this.add.text(960, y + 20, `Page ${this._page + 1} / ${totalPages}  (${this._filtered.length} results)`, {
      fontFamily: 'Rajdhani', fontSize: '16px', color: '#64748b',
    }).setOrigin(0.5).setDepth(20);
    this._pageBtns.push(pageText);

    if (this._page > 0) {
      const prev = this.add.text(820, y + 20, '◄ PREV', {
        fontFamily: 'Rajdhani', fontSize: '18px', color: '#3b82f6', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(20).setInteractive({ useHandCursor: true });
      prev.on('pointerdown', () => { this._page--; this._clearGrid(); this._drawGrid(); });
      this._pageBtns.push(prev);
    }
    if (this._page < totalPages - 1) {
      const next = this.add.text(1100, y + 20, 'NEXT ►', {
        fontFamily: 'Rajdhani', fontSize: '18px', color: '#3b82f6', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(20).setInteractive({ useHandCursor: true });
      next.on('pointerdown', () => { this._page++; this._clearGrid(); this._drawGrid(); });
      this._pageBtns.push(next);
    }
  }

  _drawBackButton() {
    const btn = this.add.text(60, 40, '← BACK', {
      fontFamily: 'Rajdhani', fontSize: '22px', color: '#64748b', fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(50).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#e2e8f0'));
    btn.on('pointerout', () => btn.setColor('#64748b'));
    btn.on('pointerdown', () => {
      this._destroySearchInput();
      this.scene.start('MainScene');
    });
  }

  _searchInput = null;

  _drawSearchBox() {
    // HTML input overlay for search
    const existing = document.getElementById('libSearchInput');
    if (existing) existing.remove();

    const input = document.createElement('input');
    input.id = 'libSearchInput';
    input.type = 'text';
    input.placeholder = 'Search progressions...';
    input.value = this._filters.search;
    input.style.cssText = `
      position: fixed;
      right: 80px;
      top: 120px;
      width: 220px;
      height: 32px;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 6px;
      color: #e2e8f0;
      font-family: Rajdhani, sans-serif;
      font-size: 15px;
      padding: 0 10px;
      z-index: 9999;
      outline: none;
    `;
    document.body.appendChild(input);
    this._searchInput = input;

    input.addEventListener('input', () => {
      this._filters.search = input.value;
      this._page = 0;
      this._applyFiltersAndRedraw();
    });
  }

  _destroySearchInput() {
    if (this._searchInput) {
      this._searchInput.remove();
      this._searchInput = null;
    }
    const el = document.getElementById('libSearchInput');
    if (el) el.remove();
  }

  _playEntry(entry) {
    const notes = this._buildNotesFromEntry(entry);
    this._destroySearchInput();
    mxLoadFromNotes(notes, `${entry.key} ${entry.category} - ${entry.name}`);
    this.scene.start('MainScene');
  }

  _buildNotesFromEntry(entry) {
    const rootMidi = this._keyToRootMidi(entry.key, entry.category);
    const intervals = CHORD_INTERVALS[entry.category] || [0, 4, 7];
    const pattern = STYLE_PATTERNS[entry.style] || STYLE_PATTERNS.straight;
    const notes = [];
    let time = 0;
    const repetitions = 4; // Play each progression 4 times

    for (let rep = 0; rep < repetitions; rep++) {
      for (const chordRoot of entry.chords) {
        // Build chord notes
        for (const interval of intervals) {
          const midi = rootMidi + chordRoot + interval;
          if (midi >= 21 && midi <= 108) {
            notes.push({ midi, startSec: time, durationSec: pattern.noteDur });
          }
        }
        time += pattern.noteDur + pattern.restDur;
      }
    }
    return notes;
  }

  _keyToRootMidi(key, category) {
    const keyIndex = KEYS.indexOf(key);
    const base = 60; // Middle C
    let root = base + keyIndex;
    if (category === 'Minor') root -= 3; // Relative minor
    return root;
  }

  shutdown() {
    this._destroySearchInput();
  }
}
