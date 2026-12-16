import { useState, useEffect, useCallback } from 'react';

// The lights on the counter: 'dark' (night) or 'light' (day), mirrored onto <html> as
// the `.dark` class (the same class the no-flash script in index.html sets before
// paint). Until the player picks one, the device's setting decides, and the page
// follows it if it changes. Only a pick is saved (D8).
const STORAGE_KEY = 'placeless_theme';
const DEVICE_DARK = '(prefers-color-scheme: dark)';
// A page can show two switches at once (the header's and, on a phone, the footer's), so
// a pick is announced to every copy of the hook.
const PICK_EVENT = 'placeless:theme-pick';

function readPick() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    return null; // storage blocked: follow the device
  }
}

export function useTheme() {
  const [pick, setPick] = useState(readPick);
  const [deviceDark, setDeviceDark] = useState(() => window.matchMedia(DEVICE_DARK).matches);
  const theme = pick ?? (deviceDark ? 'dark' : 'light');

  useEffect(() => {
    const query = window.matchMedia(DEVICE_DARK);
    const onChange = (event) => setDeviceDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onPick = (event) => setPick(event.detail);
    window.addEventListener(PICK_EVENT, onPick);
    return () => window.removeEventListener(PICK_EVENT, onPick);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    // The phone's status bar matches the counter, read from the page so it can't drift
    // from the colour tokens.
    const statusBar = document.querySelector('meta[name="theme-color"]');
    if (statusBar) statusBar.content = getComputedStyle(document.body).backgroundColor;
  }, [theme]);

  const chooseTheme = useCallback((next) => {
    setPick(next);
    window.dispatchEvent(new CustomEvent(PICK_EVENT, { detail: next }));
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked: the pick lasts until the page is closed
    }
  }, []);

  return { theme, chooseTheme };
}
