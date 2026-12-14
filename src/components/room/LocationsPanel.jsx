import { useId, useState } from 'react';
import { LOCATIONS } from '../../data/locations';
import { FILTER_INPUT, matchPlaces, placeButton } from './placeStyles';

/**
 * The Locations list laid open beside the players on laptops (from 1024px), where there
 * is room to keep it in view all round instead of behind a button. It is the sheet's
 * list: the same places, filter and coral pick, and the same for every player (the No
 * Tell Rule). Picking a place only arms the confirm on your stub, as a vote does; Playing
 * decides what a confirm sends, so this list never knows who is reading it.
 *
 * Places run down three columns in alphabetical order, so a name is found by its first
 * letter. `onPick(place, element)` hands over the element to return focus to.
 */
export function LocationsPanel({ picked, onPick }) {
  const [query, setQuery] = useState('');
  const headingId = useId();
  const hintId = useId();
  const matches = matchPlaces(query);

  // Type, Enter, Enter: Enter in the filter picks the first match, and the stub's
  // confirm takes focus.
  const handleFilterKey = (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (matches.length > 0) onPick(matches[0], event.currentTarget);
  };

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="text-body-lg leading-[1.1] font-extrabold">
        Locations
      </h2>
      <p id={hintId} className="mt-1 text-small text-quiet">
        Every place a round can be. If you’re the Spy, pick the one you think it is.
      </p>
      <label className="mt-3 block">
        <span className="sr-only">Filter places</span>
        <input
          type="text"
          inputMode="search"
          enterKeyHint="go"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleFilterKey}
          aria-describedby={hintId}
          placeholder={`Type to filter ${LOCATIONS.length} places`}
          className={FILTER_INPUT}
        />
      </label>

      {matches.length > 0 ? (
        <div role="group" aria-label="Places" className="mt-3 columns-3 gap-1.5">
          {matches.map((place) => {
            const isPicked = place === picked;
            return (
              <button
                key={place}
                type="button"
                aria-pressed={isPicked}
                onClick={(event) => onPick(place, event.currentTarget)}
                className={`mb-1.5 block w-full break-inside-avoid ${placeButton(isPicked)}`}
              >
                {place}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 px-1 py-[18px] text-body text-quiet">
          No place matches “{query.trim()}”. Try fewer letters.
        </p>
      )}
    </section>
  );
}
