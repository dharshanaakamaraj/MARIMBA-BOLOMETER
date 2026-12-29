(function (MB) {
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

  const LEVELS = [
    {
      id: 1,
      name: 'RESONANCE CHAMBER',
      timerSeconds: 90,
      bpm: 90,
      width: 960,
      height: 576,
      targetTemp: 298.0,
      unlocked: true,
      theme: {
        bgTop: '#070d1a',
        bgBottom: '#0d192e',
        grid: 'rgba(34, 211, 238, 0.14)',
        stageRing: 'rgba(20, 184, 166, 0.22)',
        accent: '#2dd4bf',
        barGlow: '#fbbf24',
        spotlight: 'rgba(34, 211, 238, 0.12)',
      },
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
      theme: {
        bgTop: '#0d0b1a',
        bgBottom: '#191436',
        grid: 'rgba(167, 139, 250, 0.12)',
        stageRing: 'rgba(56, 189, 248, 0.22)',
        accent: '#a78bfa',
        barGlow: '#38bdf8',
        spotlight: 'rgba(167, 139, 250, 0.14)',
      },
      spawn: { x: 240, y: 360 },
      platforms: [
        { id: 'west', x: 80, y: 120, width: 320, height: 480 },
        { id: 'north', x: 520, y: 90, width: 380, height: 220 },
        { id: 'south', x: 520, y: 410, width: 380, height: 220 },
        { id: 'east', x: 1020, y: 140, width: 340, height: 440 },
      ],
      bridges: [
        { id: 'b1', x: 400, y: 170, width: 120, height: 56 },
        { id: 'b2', x: 400, y: 490, width: 120, height: 56 },
        { id: 'b3', x: 682, y: 310, width: 56, height: 100 },
        { id: 'b4', x: 900, y: 170, width: 120, height: 56 },
        { id: 'b5', x: 900, y: 490, width: 120, height: 56 },
      ],
      createBars: () => buildBars(7, 560, 200, 14, 300),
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
      theme: {
        bgTop: '#160b0e',
        bgBottom: '#291218',
        grid: 'rgba(251, 146, 60, 0.11)',
        stageRing: 'rgba(244, 63, 94, 0.22)',
        accent: '#fb923c',
        barGlow: '#f43f5e',
        spotlight: 'rgba(251, 146, 60, 0.13)',
      },
      spawn: { x: 140, y: 140 },
      walls: [
        { x: 340, y: 0, width: 40, height: 620 },
        { x: 680, y: 280, width: 40, height: 620 },
        { x: 1020, y: 0, width: 40, height: 620 },
        { x: 1280, y: 280, width: 40, height: 620 },
      ],
      dampeners: [
        { id: 1, x: 510, y: 450, radius: 26 },
        { id: 2, x: 860, y: 450, radius: 26 },
        { id: 3, x: 1170, y: 450, radius: 26 },
      ],
      hazards: [
        { id: 1, x: 510, y: 220, startX: 410, endX: 640, radius: 14, speed: 105, dir: 1 },
        { id: 2, x: 860, y: 680, startX: 750, endX: 980, radius: 14, speed: 115, dir: -1 },
        { id: 3, x: 1170, y: 220, startX: 1090, endX: 1240, radius: 14, speed: 110, dir: 1 },
      ],
      createBars: () => buildBars(7, 460, 740, 20, 680),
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
      theme: {
        bgTop: '#071412',
        bgBottom: '#0d2622',
        grid: 'rgba(52, 211, 153, 0.11)',
        stageRing: 'rgba(250, 204, 21, 0.2)',
        accent: '#34d399',
        barGlow: '#facc15',
        spotlight: 'rgba(52, 211, 153, 0.13)',
      },
      spawn: { x: 240, y: 500 },
      platforms: [
        { id: 'west', x: 80, y: 260, width: 320, height: 480 },
        { id: 'north', x: 560, y: 120, width: 420, height: 240 },
        { id: 'south', x: 560, y: 640, width: 420, height: 240 },
        { id: 'east', x: 1180, y: 260, width: 520, height: 480 },
      ],
      bridges: [
        { id: 'b1', x: 400, y: 300, width: 160, height: 40 },
        { id: 'b2', x: 400, y: 660, width: 160, height: 40 },
        { id: 'b3', x: 750, y: 360, width: 40, height: 280 },
        { id: 'b4', x: 980, y: 280, width: 200, height: 40 },
        { id: 'b5', x: 980, y: 680, width: 200, height: 40 },
      ],
      dampeners: [
        { id: 1, x: 770, y: 240, radius: 24 },
        { id: 2, x: 770, y: 760, radius: 24 },
      ],
      hazards: [
        { id: 1, x: 1320, y: 380, startX: 1220, endX: 1640, radius: 14, speed: 120, dir: 1 },
        { id: 2, x: 1520, y: 620, startX: 1220, endX: 1640, radius: 14, speed: 120, dir: -1 },
      ],
      createBars: () => buildBars(7, 1220, 500, 16, 440),
    },
    {
      id: 5,
      name: 'GRAND BOLOMETER VAULT',
      timerSeconds: 120,
      bpm: 116,
      width: 2048,
      height: 1152,
      targetTemp: 306.5,
      unlocked: true,
      theme: {
        bgTop: '#12081c',
        bgBottom: '#241038',
        grid: 'rgba(232, 121, 249, 0.11)',
        stageRing: 'rgba(251, 191, 36, 0.24)',
        accent: '#e879f9',
        barGlow: '#fbbf24',
        spotlight: 'rgba(232, 121, 249, 0.14)',
      },
      spawn: { x: 260, y: 576 },
      platforms: [
        { id: 'west', x: 80, y: 180, width: 440, height: 792 },
        { id: 'north', x: 680, y: 80, width: 688, height: 260 },
        { id: 'south', x: 680, y: 812, width: 688, height: 260 },
        { id: 'sanctuary', x: 760, y: 420, width: 528, height: 312 },
        { id: 'east', x: 1528, y: 180, width: 440, height: 792 },
      ],
      bridges: [
        { id: 'b1', x: 520, y: 220, width: 160, height: 48 },
        { id: 'b2', x: 520, y: 884, width: 160, height: 48 },
        { id: 'b3', x: 1000, y: 340, width: 48, height: 80 },
        { id: 'b4', x: 1000, y: 732, width: 48, height: 80 },
        { id: 'b5', x: 1288, y: 552, width: 240, height: 48 },
      ],
      dampeners: [
        { id: 1, x: 300, y: 360, radius: 26 },
        { id: 2, x: 1024, y: 210, radius: 26 },
        { id: 3, x: 1024, y: 942, radius: 26 },
        { id: 4, x: 1748, y: 420, radius: 26 },
      ],
      hazards: [
        { id: 1, x: 300, y: 760, startX: 140, endX: 460, radius: 14, speed: 125, dir: 1 },
        { id: 2, x: 900, y: 210, startX: 740, endX: 1300, radius: 14, speed: 130, dir: 1 },
        { id: 3, x: 1150, y: 942, startX: 740, endX: 1300, radius: 14, speed: 130, dir: -1 },
        { id: 4, x: 1748, y: 720, startX: 1580, endX: 1910, radius: 14, speed: 125, dir: -1 },
      ],
      createBars: () => buildBars(7, 824, 576, 14, 400),
    },
  ];

  class LevelManager {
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

  MB.LEVELS = LEVELS;
  MB.LevelManager = LevelManager;
})(window.MB = window.MB || {});
