import { useEffect, useRef } from 'react';

/**
 * Reports "typing" while the user has text in the input, and auto-clears
 * after a short idle period, on send, or when the panel closes.
 */
export function useTypingIndicator(
  value: string,
  onTypingChange?: (typing: boolean) => void
): void {
  const idleTimer = useRef<number | null>(null);
  const cbRef = useRef(onTypingChange);
  cbRef.current = onTypingChange;

  useEffect(() => {
    const cb = cbRef.current;
    if (!cb) return;
    if (idleTimer.current !== null) {
      window.clearTimeout(idleTimer.current);
      idleTimer.current = null;
    }
    if (value.trim().length > 0) {
      cb(true);
      idleTimer.current = window.setTimeout(() => cbRef.current?.(false), 4000);
    } else {
      cb(false);
    }
  }, [value]);

  useEffect(() => {
    return () => {
      if (idleTimer.current !== null) window.clearTimeout(idleTimer.current);
      cbRef.current?.(false);
    };
  }, []);
}
