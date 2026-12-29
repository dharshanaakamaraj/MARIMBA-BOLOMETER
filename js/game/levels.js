function buildBars(count, startX, centerY, gap = 14, totalWidth = 700) {
  const bars = [];
  const barWidth = (totalWidth - gap * (count - 1)) / count;
  for (let i = 0; i < count; i++) {
    const barHeight = 210 - i * 16;
    bars.push({
      index: i,
      label: String(i + 1),
      x: startX + i * (barWidth + gap),
      y: centerY - barHeight / 2,
      width: barWidth,
      height: barHeight,
      energy: 0,
      thermal: 0.15,
    });
  }
  return bars;
}

export const LEVELS = [
  {
    id: 1,
    name: 'CALIBRATION CHAMBER',
    timerSeconds: 90,
    bpm: 90,
    width: 960,
    height: 576,
    targetTemp: 298.0,
    unlocked: true,
    spawn: { x: 480, y: 150 },
    createBars: () => buildBars(7, 130, 360, 14, 700),
  },
  {
    id: 2,
    name: 'RESONANCE ARRAY',
    timerSeconds: 80,
    bpm: 96,
    width: 1440,
    height: 720,
    targetTemp: 300.5,
    unlocked: true,
    spawn: { x: 240, y: 200 },
    createBars: () => buildBars(7, 220, 420, 28, 1000),
  },
  {
    id: 3,
    name: 'THERMAL CASCADE',
    timerSeconds: 70,
    bpm: 100,
    width: 1600,
    height: 900,
    targetTemp: 302.0,
    unlocked: true,
    spawn: { x: 200, y: 240 },
    createBars: () => buildBars(7, 260, 520, 34, 1080),
  },
  {
    id: 4,
    name: 'BOLOMETER CORE',
    timerSeconds: 90,
    bpm: 108,
    width: 1800,
    height: 1000,
    targetTemp: 304.0,
    unlocked: true,
    spawn: { x: 280, y: 260 },
    createBars: () => buildBars(7, 320, 580, 40, 1160),
  },
  {
    id: 5,
    name: 'HARMONIC SINGULARITY',
    timerSeconds: 120,
    bpm: 116,
    width: 2048,
    height: 1152,
    targetTemp: 306.5,
    unlocked: true,
    spawn: { x: 320, y: 300 },
    createBars: () => buildBars(7, 384, 660, 48, 1280),
  },
];

export class LevelManager {
  constructor(levels = LEVELS) {
    this.levels = levels;
    this.currentIndex = 0;
  }

  getAllLevels() {
    return this.levels;
  }

  getCurrentLevel() {
    return this.levels[this.currentIndex];
  }

  loadLevel(index) {
    const clamped = ((index % this.levels.length) + this.levels.length) % this.levels.length;
    this.currentIndex = clamped;
    return this.getCurrentLevel();
  }

  selectLevelById(id) {
    const idx = this.levels.findIndex((lvl) => lvl.id === id);
    if (idx === -1) return null;
    return this.loadLevel(idx);
  }

  nextLevel() {
    return this.loadLevel(this.currentIndex + 1);
  }
}
