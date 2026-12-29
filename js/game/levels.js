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
    width: 960,
    height: 576,
    targetTemp: 298.0,
    spawn: { x: 480, y: 150 },
    createBars: () => buildBars(7, 130, 360, 14, 700),
  },
  {
    id: 2,
    name: 'RESONANCE ARRAY',
    width: 1440,
    height: 720,
    targetTemp: 300.5,
    spawn: { x: 240, y: 200 },
    createBars: () => buildBars(7, 220, 420, 28, 1000),
  },
  {
    id: 3,
    name: 'THERMAL CASCADE',
    width: 1600,
    height: 900,
    targetTemp: 302.0,
    spawn: { x: 200, y: 240 },
    createBars: () => buildBars(7, 260, 520, 34, 1080),
  },
];

export class LevelManager {
  constructor(levels = LEVELS) {
    this.levels = levels;
    this.currentIndex = 0;
  }

  getCurrentLevel() {
    return this.levels[this.currentIndex];
  }

  loadLevel(index) {
    const clamped = ((index % this.levels.length) + this.levels.length) % this.levels.length;
    this.currentIndex = clamped;
    return this.getCurrentLevel();
  }

  nextLevel() {
    return this.loadLevel(this.currentIndex + 1);
  }
}
