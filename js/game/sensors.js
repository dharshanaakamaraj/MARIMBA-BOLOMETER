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

    tryActivate(nodeId, pitchId, isOffBeat = false) {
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

      if (node.beatWindow === 'on' && isOffBeat) {
        node.flash = 0.6;
        return { ok: false, reason: 'BEAT_MISMATCH' };
      }
      if (node.beatWindow === 'off' && !isOffBeat) {
        node.flash = 0.6;
        return { ok: false, reason: 'BEAT_MISMATCH' };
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

    if (level.id === 2) {
      return new SensorNetwork([
        {
          id: 'N1',
          x: 240,
          y: 220,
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
          x: 610,
          y: 160,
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
          x: 610,
          y: 520,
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
          x: 820,
          y: 200,
          radius: 18,
          pitchId: PITCH_BANDS[3].id,
          color: PITCH_BANDS[3].color,
          requires: ['N2'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N5',
          x: 820,
          y: 520,
          radius: 18,
          pitchId: PITCH_BANDS[0].id,
          color: PITCH_BANDS[0].color,
          requires: ['N3'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'MASTER',
          x: 1190,
          y: 360,
          radius: 24,
          pitchId: PITCH_BANDS[1].id,
          color: '#facc15',
          requires: ['N4', 'N5'],
          activated: false,
          flash: 0,
          isMaster: true,
        },
      ]);
    }

    if (level.id === 3) {
      return new SensorNetwork([
        {
          id: 'N1',
          x: 180,
          y: 740,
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
          x: 520,
          y: 740,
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
          x: 520,
          y: 160,
          radius: 18,
          pitchId: PITCH_BANDS[2].id,
          color: PITCH_BANDS[2].color,
          requires: ['N2'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N4',
          x: 860,
          y: 160,
          radius: 18,
          pitchId: PITCH_BANDS[3].id,
          color: PITCH_BANDS[3].color,
          requires: ['N3'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N5',
          x: 1160,
          y: 740,
          radius: 18,
          pitchId: PITCH_BANDS[0].id,
          color: PITCH_BANDS[0].color,
          requires: ['N4'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'MASTER',
          x: 1450,
          y: 450,
          radius: 24,
          pitchId: PITCH_BANDS[2].id,
          color: '#facc15',
          requires: ['N5'],
          activated: false,
          flash: 0,
          isMaster: true,
        },
      ]);
    }

    if (level.id === 4) {
      return new SensorNetwork([
        {
          id: 'N1',
          x: 240,
          y: 350,
          radius: 18,
          pitchId: PITCH_BANDS[0].id,
          color: PITCH_BANDS[0].color,
          beatWindow: 'on',
          requires: [],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N2',
          x: 660,
          y: 220,
          radius: 18,
          pitchId: PITCH_BANDS[1].id,
          color: PITCH_BANDS[1].color,
          beatWindow: 'off',
          requires: ['N1'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N3',
          x: 660,
          y: 780,
          radius: 18,
          pitchId: PITCH_BANDS[2].id,
          color: PITCH_BANDS[2].color,
          beatWindow: 'on',
          requires: ['N1'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N4',
          x: 880,
          y: 220,
          radius: 18,
          pitchId: PITCH_BANDS[3].id,
          color: PITCH_BANDS[3].color,
          beatWindow: 'off',
          requires: ['N2'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N5',
          x: 880,
          y: 780,
          radius: 18,
          pitchId: PITCH_BANDS[0].id,
          color: PITCH_BANDS[0].color,
          beatWindow: 'on',
          requires: ['N3'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'MASTER',
          x: 1580,
          y: 500,
          radius: 24,
          pitchId: PITCH_BANDS[2].id,
          color: '#facc15',
          beatWindow: 'off',
          requires: ['N4', 'N5'],
          activated: false,
          flash: 0,
          isMaster: true,
        },
      ]);
    }

    if (level.id === 5) {
      return new SensorNetwork([
        {
          id: 'N1',
          x: 300,
          y: 440,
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
          x: 840,
          y: 210,
          radius: 18,
          pitchId: PITCH_BANDS[1].id,
          color: PITCH_BANDS[1].color,
          beatWindow: 'on',
          requires: ['N1'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N3',
          x: 840,
          y: 942,
          radius: 18,
          pitchId: PITCH_BANDS[2].id,
          color: PITCH_BANDS[2].color,
          beatWindow: 'off',
          requires: ['N1'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N4',
          x: 880,
          y: 576,
          radius: 18,
          pitchId: PITCH_BANDS[3].id,
          color: PITCH_BANDS[3].color,
          requires: ['N2', 'N3'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N5',
          x: 1168,
          y: 576,
          radius: 18,
          pitchId: PITCH_BANDS[0].id,
          color: PITCH_BANDS[0].color,
          beatWindow: 'on',
          requires: ['N4'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'N6',
          x: 1748,
          y: 340,
          radius: 18,
          pitchId: PITCH_BANDS[1].id,
          color: PITCH_BANDS[1].color,
          beatWindow: 'off',
          requires: ['N5'],
          activated: false,
          flash: 0,
          isMaster: false,
        },
        {
          id: 'MASTER',
          x: 1748,
          y: 576,
          radius: 24,
          pitchId: PITCH_BANDS[2].id,
          color: '#facc15',
          requires: ['N6'],
          activated: false,
          flash: 0,
          isMaster: true,
        },
      ]);
    }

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
