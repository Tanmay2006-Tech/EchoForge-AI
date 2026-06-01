'use client';

import { create } from 'zustand';

const emptySim = null;

export const useEchoStore = create((set, get) => ({
  // ----- core
  simulations: [],
  currentSimulation: null,
  selectedBranchId: null,
  view: 'compose', // 'compose' | 'timeline' | 'compare'

  // ----- streaming (single)
  isSimulating: false,
  streamPhase: 'idle', // 'idle' | 'skeleton' | 'detailing' | 'done' | 'error'
  streamError: null,

  // ----- debate
  isDebating: false,
  debateText: '',

  // ----- compare mode
  isComparing: false,
  comparison: null, // { decisionA, decisionB, simA, simB, delta }
  compareStatus: { A: 'idle', B: 'idle', delta: 'idle' },

  // ----- setters
  setSimulations: (sims) => set({ simulations: sims }),
  setCurrent: (sim) => set({
    currentSimulation: sim,
    selectedBranchId: sim?.branches?.[0]?.id || null,
    view: 'timeline',
    debateText: '',
    streamPhase: 'done',
  }),
  setSelectedBranch: (id) => set({ selectedBranchId: id }),
  resetCurrent: () => set({
    currentSimulation: null,
    selectedBranchId: null,
    debateText: '',
    view: 'compose',
    streamPhase: 'idle',
    streamError: null,
    comparison: null,
    compareStatus: { A: 'idle', B: 'idle', delta: 'idle' },
  }),

  // streaming
  startStream: () => set({
    isSimulating: true,
    streamPhase: 'skeleton',
    streamError: null,
    currentSimulation: null,
    selectedBranchId: null,
    view: 'timeline',
  }),
  applyMeta: (meta) => set((s) => ({
    currentSimulation: { ...(s.currentSimulation || {}), ...meta, branches: s.currentSimulation?.branches || [] },
  })),
  applySkeleton: (branches) => set((s) => {
    const skeletons = branches.map((b) => ({ ...b, _loading: true }));
    return {
      currentSimulation: { ...(s.currentSimulation || {}), branches: skeletons },
      selectedBranchId: skeletons[0]?.id || null,
      streamPhase: 'detailing',
    };
  }),
  applyBranch: (branch) => set((s) => {
    const cur = s.currentSimulation || { branches: [] };
    const existing = cur.branches || [];
    const idx = existing.findIndex((b) => b.id === branch.id);
    const merged = { ...(existing[idx] || {}), ...branch, _loading: false, _arrivedAt: Date.now() };
    const next = [...existing];
    if (idx >= 0) next[idx] = merged; else next.push(merged);
    return { currentSimulation: { ...cur, branches: next } };
  }),
  finishStream: (id) => set((s) => ({
    isSimulating: false,
    streamPhase: 'done',
    currentSimulation: s.currentSimulation && { ...s.currentSimulation, id: id || s.currentSimulation.id },
  })),
  failStream: (msg) => set({ isSimulating: false, streamPhase: 'error', streamError: msg }),

  // debate
  setIsDebating: (v) => set({ isDebating: v }),
  appendDebate: (chunk) => set({ debateText: get().debateText + chunk }),
  resetDebate: () => set({ debateText: '' }),

  // compare
  startCompare: () => set({
    isComparing: true,
    comparison: { decisionA: '', decisionB: '', simA: { branches: [] }, simB: { branches: [] }, delta: null },
    compareStatus: { A: 'skeleton', B: 'skeleton', delta: 'idle' },
    view: 'compare',
  }),
  applyCompareEvent: (evt) => set((s) => {
    const cmp = s.comparison || { simA: { branches: [] }, simB: { branches: [] } };
    const sideKey = evt.side === 'A' ? 'simA' : 'simB';
    const targetSim = { ...(cmp[sideKey] || { branches: [] }) };
    if (evt.type === 'meta') Object.assign(targetSim, evt.data);
    if (evt.type === 'skeleton') targetSim.branches = (evt.data.branches || []).map((b) => ({ ...b, _loading: true }));
    if (evt.type === 'branch') {
      const branches = [...(targetSim.branches || [])];
      const idx = branches.findIndex((b) => b.id === evt.data.id);
      const merged = { ...(branches[idx] || {}), ...evt.data, _loading: false };
      if (idx >= 0) branches[idx] = merged; else branches.push(merged);
      targetSim.branches = branches;
    }
    if (evt.type === 'side-done') {
      // side complete
    }
    if (evt.type === 'delta') {
      return { comparison: { ...cmp, delta: evt.data }, compareStatus: { ...s.compareStatus, delta: 'done' } };
    }
    const status = { ...s.compareStatus };
    if (evt.type === 'branch') status[evt.side] = 'detailing';
    if (evt.type === 'side-done') status[evt.side] = 'done';
    return { comparison: { ...cmp, [sideKey]: targetSim, decisionA: evt.side === 'A' && evt.scenario ? evt.scenario : cmp.decisionA, decisionB: evt.side === 'B' && evt.scenario ? evt.scenario : cmp.decisionB }, compareStatus: status };
  }),
  finishCompare: () => set({ isComparing: false }),
}));
