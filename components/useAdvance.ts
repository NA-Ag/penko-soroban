import { useEffect, useRef } from 'react';
import { useApp } from '../AppContext';

// Feedback timers belong to the mounted question. A translation or a new
// callback must not restart the clock or leave a stale answer scheduled.
export const useAdvance = (ready: boolean, next: () => void, ms: number) => {
  const { settings: { pace } } = useApp();
  const callback = useRef(next);
  useEffect(() => { callback.current = next; }, [next]);
  useEffect(() => {
    if (!ready || pace === 'manual') return;
    const timer = window.setTimeout(() => callback.current(), pace === 'slow' ? Math.max(2500, ms * 2) : ms);
    return () => window.clearTimeout(timer);
  }, [ready, pace, ms]);
  return ready && pace === 'manual';
};
