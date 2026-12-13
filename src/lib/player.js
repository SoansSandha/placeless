/**
 * Manages the anonymous player identity using localStorage.
 * This UUID persists across sessions and uniquely identifies a player
 * even if they use the same display name as others.
 */

const PLAYER_ID_KEY = 'placeless_player_id';
const PLAYER_NAME_KEY = 'placeless_player_name';

export function getPlayerId() {
  let playerId = localStorage.getItem(PLAYER_ID_KEY);

  if (!playerId) {
    playerId = crypto.randomUUID();
    localStorage.setItem(PLAYER_ID_KEY, playerId);
  }

  return playerId;
}

// The name used in the last room this player created or joined, so the forms can
// fill it in next time. It's only a display name: the UUID above is the identity.
export function getSavedName() {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch {
    return ''; // storage blocked (e.g. some private modes): start with an empty field
  }
}

export function saveName(name) {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // storage blocked: the name just won't be remembered
  }
}
