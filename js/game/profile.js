(function (MB) {
  const STORAGE_KEY = 'marimba_bolometer_profile_v1';
  const NAME_REGEX = /^[a-zA-Z0-9 _-]{2,20}$/;

  function validatePlayerName(rawName) {
    const name = String(rawName ?? '').trim();
    if (name.length < 2) {
      return { valid: false, name, error: 'Name must be at least 2 characters.' };
    }
    if (name.length > 20) {
      return { valid: false, name, error: 'Name must be 20 characters or fewer.' };
    }
    if (!NAME_REGEX.test(name)) {
      return { valid: false, name, error: 'Use letters, numbers, spaces, _ or - only.' };
    }
    return { valid: true, name, error: '' };
  }

  function calculateScore(state) {
    const heatPoints = (state.detectedCount ?? 0) * 250;
    const sensorPoints = state.sensorNetwork
      ? state.sensorNetwork.nodes.filter((n) => n.activated).length * 150
      : 0;
    const timeBonus = Math.round((state.timeRemaining ?? 0) * 10);
    const performanceBonus = Math.max(
      0,
      (state.matchedHits ?? 0) * 100 - (state.mismatchedHits ?? 0) * 25
    );
    return Math.max(0, heatPoints + sensorPoints + timeBonus + performanceBonus);
  }

  class ProfileStore {
    constructor(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
      this.storage = storage;
      this.data = this._defaultData();
      this.load();
    }

    _defaultData() {
      return {
        name: 'GUEST',
        registered: false,
        totalScore: 0,
        bestScores: {},
        completedLevels: [],
        totalObjectives: 0,
        leaderboard: [],
        updatedAt: null,
      };
    }

    load() {
      if (!this.storage) return this.data;
      try {
        const raw = this.storage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.data = { ...this._defaultData(), ...parsed };
        }
      } catch (_) {
        this.data = this._defaultData();
      }
      return this.data;
    }

    save() {
      this.data.updatedAt = new Date().toISOString();
      if (!this.storage) return;
      try {
        this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (_) {
        // Ignore storage quota errors gracefully
      }
    }

    register(rawName) {
      const check = validatePlayerName(rawName);
      if (!check.valid) return check;
      this.data.name = check.name;
      this.data.registered = true;
      this.save();
      return { valid: true, name: check.name, error: '' };
    }

    recordCompletion({ levelId, levelName, score, completionTime, objectivesCompleted }) {
      const prevBest = this.data.bestScores[levelId] ?? 0;
      if (score > prevBest) {
        this.data.bestScores[levelId] = score;
      }
      if (!this.data.completedLevels.includes(levelId)) {
        this.data.completedLevels.push(levelId);
      }
      this.data.totalScore += score;
      this.data.totalObjectives += objectivesCompleted;

      if (!Array.isArray(this.data.leaderboard)) {
        this.data.leaderboard = [];
      }
      this.data.leaderboard.push({
        name: this.data.name,
        levelId,
        levelName: levelName ?? `LEVEL ${levelId}`,
        score,
        completionTime: Number((completionTime ?? 0).toFixed(1)),
      });
      this.data.leaderboard.sort((a, b) => b.score - a.score || a.completionTime - b.completionTime);
      this.data.leaderboard = this.data.leaderboard.slice(0, 10);

      this.save();
      return this.data;
    }

    getLeaderboard(limit = 6) {
      return (this.data.leaderboard ?? []).slice(0, limit);
    }
  }

  MB.validatePlayerName = validatePlayerName;
  MB.calculateScore = calculateScore;
  MB.ProfileStore = ProfileStore;
})(window.MB = window.MB || {});
