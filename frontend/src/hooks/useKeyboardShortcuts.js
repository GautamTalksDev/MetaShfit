import { useEffect } from 'react';

/**
 * Global keyboard shortcuts: Ctrl+Shift+R refresh, Ctrl+Shift+D demo toggle.
 */
export function useKeyboardShortcuts({ onRefresh, onDemoToggle }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (!e.ctrlKey || !e.shiftKey) return;
      if (e.key === 'R') {
        e.preventDefault();
        onRefresh?.();
      }
      if (e.key === 'D') {
        e.preventDefault();
        onDemoToggle?.();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onRefresh, onDemoToggle]);
}
