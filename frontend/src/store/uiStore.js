import { create } from 'zustand';

/**
 * UI state: replay modal visibility and selected incident for replay.
 * Avoids prop drilling from conflicts/resolution log to ReplayModal.
 */
export const useUIStore = create((set) => ({
  replayOpen: false,
  selectedIncidentId: null,

  openReplay: (incidentId) => set({ replayOpen: true, selectedIncidentId: incidentId }),
  closeReplay: () => set({ replayOpen: false, selectedIncidentId: null }),
}));
