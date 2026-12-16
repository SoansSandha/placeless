import { useCallback, useEffect, useRef } from 'react';

// A step that swaps the buttons under the player's focus moves focus to where the next
// step is, once that step has rendered. Call the returned function with a ref before
// the state change; the ref's element takes focus after the next render.
export function useFocusAfterRender() {
  const pending = useRef(null);
  useEffect(() => {
    const element = pending.current?.current;
    pending.current = null;
    if (element?.isConnected) element.focus({ preventScroll: true });
  });
  return useCallback((ref) => {
    pending.current = ref;
  }, []);
}
