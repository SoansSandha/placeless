import { LOCATIONS } from '../../data/locations';

// The filter and the place buttons, shared by the Locations sheet (phones and tablets)
// and the Locations panel beside the players (laptops), so the list looks and behaves
// the same wherever a player reads it.

export const FILTER_INPUT =
  'h-12 w-full rounded-control border-3 border-input-edge bg-white px-3.5 text-[17px] font-[550] text-ink placeholder:text-placeholder focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus';

// A picked place fills coral, the colour of you and your secret, whoever picks it.
export function placeButton(picked) {
  return `press min-h-12 cursor-pointer rounded-control px-3 py-1.5 text-left text-[16px] leading-[1.15] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ${
    picked ? 'bg-coral font-extrabold text-ink' : 'bg-row font-[650] text-on-counter hover:bg-row-hover'
  }`;
}

export function matchPlaces(query) {
  const needle = query.trim().toLowerCase();
  return needle ? LOCATIONS.filter((place) => place.toLowerCase().includes(needle)) : LOCATIONS;
}
