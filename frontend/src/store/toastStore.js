import { create } from 'zustand';

export const useToastStore = create((set) => ({
  toasts: [],

  add: (message, type = 'info') => {
    const id = Math.random().toString(36).slice(2);
    set((s) => ({
      toasts: [...s.toasts, { id, message, type }].slice(-5),
    }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },

  remove: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
