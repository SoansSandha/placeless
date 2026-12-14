// The ticket number printed on your stub and your verdict ticket: six digits from the
// player's public row id, so it stays the same all game and reveals nothing.
export function serialFor(rowId) {
  if (!rowId) return null;
  const number = parseInt(rowId.replace(/-/g, '').slice(0, 8), 16) % 1_000_000;
  return String(number).padStart(6, '0');
}
