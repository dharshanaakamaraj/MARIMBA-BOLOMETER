(function (MB) {
  MB.CONFIG = Object.freeze({
    PROJECT_NAME: 'MARIMBA BOLOMETER',
    PROJECT_ID: 'G0797',
    PHASE: 11,
    CANVAS_WIDTH: 960,
    CANVAS_HEIGHT: 576,
    MAX_DT: 0.05,
    COLORS: Object.freeze({
      BACKGROUND: '#0e131b',
      GRID: '#182130',
      TEXT_PRIMARY: '#e6edf7',
      TEXT_MUTED: '#7f8ea3',
      ACCENT_AMBER: '#f59e0b',
      ACCENT_CYAN: '#22d3ee',
      BAR_BASE: '#1f2937',
      BAR_BORDER: '#374151',
    }),
    BAR_COUNT: 7,
  });
})(window.MB = window.MB || {});
