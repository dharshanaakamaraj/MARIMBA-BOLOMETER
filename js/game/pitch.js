(function (MB) {
  const PITCH_BANDS = Object.freeze([
    Object.freeze({ id: 'C4', label: 'C4', freq: 261.63, color: '#22d3ee' }),
    Object.freeze({ id: 'E4', label: 'E4', freq: 329.63, color: '#34d399' }),
    Object.freeze({ id: 'G4', label: 'G4', freq: 392.0, color: '#f59e0b' }),
    Object.freeze({ id: 'B4', label: 'B4', freq: 493.88, color: '#e879f9' }),
  ]);

  class PitchSystem {
    constructor(bands = PITCH_BANDS) {
      this.bands = bands;
      this.activeIndex = 0;
    }

    getActivePitch() {
      return this.bands[this.activeIndex];
    }

    selectByIndex(index) {
      if (index < 0 || index >= this.bands.length) return this.getActivePitch();
      this.activeIndex = index;
      return this.getActivePitch();
    }

    cyclePrev() {
      this.activeIndex = (this.activeIndex - 1 + this.bands.length) % this.bands.length;
      return this.getActivePitch();
    }

    cycleNext() {
      this.activeIndex = (this.activeIndex + 1) % this.bands.length;
      return this.getActivePitch();
    }

    matchesTarget(targetPitchId) {
      return this.getActivePitch().id === targetPitchId;
    }
  }

  MB.PITCH_BANDS = PITCH_BANDS;
  MB.PitchSystem = PitchSystem;
})(window.MB = window.MB || {});
