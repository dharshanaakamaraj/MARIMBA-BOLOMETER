(function (MB) {
  class SensorNetwork {
    constructor(nodes) {
      this.nodes = nodes;
      this.nodeMap = new Map(nodes.map((n) => [n.id, n]));
      this.links = [];
      for (const node of nodes) {
        for (const reqId of node.requires) {
          this.links.push({ from: reqId, to: node.id });
        }
      }
      this.exitUnlocked = false;
    }

    areDependenciesMet(node) {
      return node.requires.every((reqId) => this.nodeMap.get(reqId)?.activated);
    }

    tryActivate(nodeId, pitchId) {
      const node = this.nodeMap.get(nodeId);
      if (!node) return { ok: false, reason: 'NOT_FOUND' };
      if (node.activated) return { ok: false, reason: 'ALREADY_ACTIVE' };

      if (!this.areDependenciesMet(node)) {
        node.flash = 0.6;
        return { ok: false, reason: 'DEPENDENCY_LOCKED' };
      }

      if (node.pitchId !== pitchId) {
        node.flash = 0.6;
        return { ok: false, reason: 'PITCH_MISMATCH' };
      }

      node.activated = true;
      if (node.isMaster) {
        this.exitUnlocked = true;
      }
      return { ok: true, node, exitUnlocked: this.exitUnlocked };
    }
  }

  function createSensorNetworkForLevel(level) {
    const w = level.width ?? 960;
    const h = level.height ?? 576;
    const PITCH_BANDS = MB.PITCH_BANDS;

    const nodes = [
      {
        id: 'N1',
        x: Math.round(w * 0.22),
        y: Math.round(h * 0.35),
        radius: 18,
        pitchId: PITCH_BANDS[0].id,
        color: PITCH_BANDS[0].color,
        requires: [],
        activated: false,
        flash: 0,
        isMaster: false,
      },
      {
        id: 'N2',
        x: Math.round(w * 0.42),
        y: Math.round(h * 0.22),
        radius: 18,
        pitchId: PITCH_BANDS[1].id,
        color: PITCH_BANDS[1].color,
        requires: ['N1'],
        activated: false,
        flash: 0,
        isMaster: false,
      },
      {
        id: 'N3',
        x: Math.round(w * 0.42),
        y: Math.round(h * 0.78),
        radius: 18,
        pitchId: PITCH_BANDS[2].id,
        color: PITCH_BANDS[2].color,
        requires: ['N1'],
        activated: false,
        flash: 0,
        isMaster: false,
      },
      {
        id: 'N4',
        x: Math.round(w * 0.64),
        y: Math.round(h * 0.5),
        radius: 18,
        pitchId: PITCH_BANDS[3].id,
        color: PITCH_BANDS[3].color,
        requires: ['N2', 'N3'],
        activated: false,
        flash: 0,
        isMaster: false,
      },
      {
        id: 'MASTER',
        x: Math.round(w * 0.84),
        y: Math.round(h * 0.5),
        radius: 24,
        pitchId: PITCH_BANDS[0].id,
        color: '#facc15',
        requires: ['N4'],
        activated: false,
        flash: 0,
        isMaster: true,
      },
    ];

    return new SensorNetwork(nodes);
  }

  MB.SensorNetwork = SensorNetwork;
  MB.createSensorNetworkForLevel = createSensorNetworkForLevel;
})(window.MB = window.MB || {});
