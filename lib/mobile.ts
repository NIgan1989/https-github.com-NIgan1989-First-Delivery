import { useEffect, useRef } from 'react';

/** Short vibration on supported phones (Android). iOS Safari ignores it silently. */
export const haptic = (pattern: number | number[] = 10) => {
  try { if ('vibrate' in navigator) navigator.vibrate(pattern); } catch {}
};

// One shared history entry for "a sheet is open", so sheets that replace each other
// (details → booking) don't fight over browser history.
const stack: { close: () => void }[] = [];
let hasEntry = false;
let popping = false;

// After a Back-driven close commits, keep one history entry while sheets remain open.
const rearm = () => {
  if (stack.length && !hasEntry) { window.history.pushState({ fdSheet: true }, ''); hasEntry = true; }
};

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (!hasEntry) return;
    hasEntry = false;
    const top = stack[stack.length - 1];
    if (top) { popping = true; top.close(); setTimeout(() => { popping = false; rearm(); }, 0); }
  });
}

/** The phone's Back button / back-swipe closes the top sheet instead of leaving the screen. */
export const useBackToClose = (onClose: () => void, enabled = true) => {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!enabled) return;
    const entry = { close: () => closeRef.current() };
    stack.push(entry);
    if (!hasEntry) { window.history.pushState({ fdSheet: true }, ''); hasEntry = true; }
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      if (popping) {
        // closed by Back; re-arm if other sheets are still open
        rearm();
        return;
      }
      // Closed with a button. Wait a tick: if another sheet opens right away, keep the entry for it.
      setTimeout(() => {
        if (stack.length === 0 && hasEntry && window.history.state?.fdSheet) {
          hasEntry = false;
          window.history.back();
        }
      }, 50);
    };
  }, [enabled]);
};

/**
 * Drag a bottom sheet down to close it (phones). Attach `handlers` to the grab area
 * and `sheetRef` to the sheet itself.
 */
export const useDragToClose = (onClose: () => void) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ y: number; t: number } | null>(null);
  const handlers = {
    onTouchStart: (e: React.TouchEvent) => { start.current = { y: e.touches[0].clientY, t: Date.now() }; },
    onTouchMove: (e: React.TouchEvent) => {
      if (!start.current || !sheetRef.current) return;
      const dy = Math.max(0, e.touches[0].clientY - start.current.y);
      sheetRef.current.style.transition = 'none';
      sheetRef.current.style.transform = `translateY(${dy}px)`;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!start.current || !sheetRef.current) return;
      const dy = Math.max(0, e.changedTouches[0].clientY - start.current.y);
      const fast = dy / Math.max(1, Date.now() - start.current.t) > 0.6;
      const el = sheetRef.current;
      el.style.transition = 'transform 200ms cubic-bezier(.2,.8,.2,1)';
      if (dy > 110 || (fast && dy > 40)) {
        el.style.transform = 'translateY(100%)';
        setTimeout(onClose, 180);
      } else {
        el.style.transform = '';
      }
      start.current = null;
    },
  };
  return { sheetRef, handlers };
};

/** Hide the bottom tab bar while the on-screen keyboard is open */
export const useKeyboardOpen = (cb: (open: boolean) => void) => {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const check = () => cb(vv.height < window.innerHeight * 0.75);
    vv.addEventListener('resize', check);
    return () => vv.removeEventListener('resize', check);
  }, []);
};
