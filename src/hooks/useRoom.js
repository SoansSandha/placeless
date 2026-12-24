import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadClient, loadGameRoom } from '../lib/deferred';
import { playerMessage } from '../lib/playerMessage';
import { getPlayerId, saveName } from '../lib/player';

// Characters a name never needs. The invisible ones (soft hyphen, zero-width space,
// word joiner, byte-order mark, and the Hangul fillers, which Unicode counts as
// letters but print as nothing) let two names look alike; the direction controls
// can flip the text around a name. _clean_name (migration 0010) drops the same set.
const DROPPED = /[\u00AD\u200B\u2060\uFEFF\u115F\u1160\u3164\uFFA0\u202A-\u202E\u2066-\u2069]/g;

// The game calls each player "You" ("You voted for Sam"), so a player named You
// would make those lines read wrong for everyone else.
const RESERVED_NAME = '“You” is what the game calls each player. Pick another name.';

// The name as the room will show it: no invisible characters, and every run of
// spaces, tabs or line breaks made one space. The server does the same, so two
// names that look alike can't both get in.
export function normaliseName(name) {
  return name.replace(DROPPED, '').replace(/\s+/gu, ' ').trim();
}

const NAME_MIN = 2;
const NAME_MAX = 20;

// A name's length as the database counts it: characters (code points) once it's
// cleaned, not JavaScript's UTF-16 units, where most emoji count as 2.
function nameLength(name) {
  return [...normaliseName(name)].length;
}

// The maxLength for a name field holding `name`. The browser counts UTF-16 units, so a
// plain maxLength={20} stops a name with emoji in it early. This leaves room for every
// character the name has left, at up to 2 units each, and none once it has all 20.
// A long paste can still go over; nameError says so when the form is sent.
export function nameMaxLength(name) {
  return name.length + 2 * Math.max(0, NAME_MAX - nameLength(name));
}

// Client-side checks matching create_room / join_room, so a bad field is caught
// before the round trip and shown next to that field.
export function nameError(name) {
  const clean = normaliseName(name);
  const length = nameLength(name);
  if (length < NAME_MIN || length > NAME_MAX) return 'Enter a name of 2 to 20 characters.';
  // L and Nd are what [[:alnum:]] matches on our databases (their locale rules are ICU's).
  // Where the two still differ, the server decides, and its answer shows in the same place.
  if (!/[\p{L}\p{Nd}]/u.test(clean)) return 'Use at least one letter or number.';
  if (clean.toLowerCase() === 'you') return RESERVED_NAME;
  return null;
}

export function codeError(code) {
  return /^[A-Z0-9]{4}$/.test(code.trim().toUpperCase()) ? null : 'Room codes are 4 letters or numbers.';
}

// What a database error tells the player, and the form field it's about, so it can
// be shown beside that field. The keys are the RAISE EXCEPTION messages in
// create_room / join_room and _clean_name (migrations 0008 and 0010); keep them in
// step. The words match what the database enforces: join_room only admits players
// while the room is in its lobby, which is when it's new and after the host starts a
// new game. Any other error is shown under the button as it comes.
const SERVER_ERRORS = {
  'Name must be 2 to 20 characters': { field: 'name', message: 'Enter a name of 2 to 20 characters.' },
  'A name needs a letter or number': { field: 'name', message: 'Use at least one letter or number.' },
  'That name is reserved': { field: 'name', message: RESERVED_NAME },
  'That name is taken in this room': {
    field: 'name',
    message: 'That name is taken in this room. Try another, or add an initial.',
  },
  'Room not found': { field: 'code', message: 'There’s no room with that code. Check it with your host.' },
  'Game already in progress': {
    field: 'code',
    message: 'This room’s game has started. Players can join between games, when the host starts a new one.',
  },
  'This room is full': { field: 'code', message: 'This room is full. A room holds 15 players.' },
};

// Turns a failed request into what the form shows: the player's words for a known
// database error, else the message as it came.
function describeFailure(error, fallback) {
  const message = playerMessage(error, fallback);
  const known = SERVER_ERRORS[message];
  return known ?? { field: null, message };
}

// Room creation + joining. The inserts happen inside SECURITY DEFINER RPCs
// (create_room / join_room) so unique room codes, the 15-player capacity check,
// and duplicate-name protection are enforced atomically on the server — the
// previous client-side count-then-insert was open to a race at capacity.
export function useRoom() {
  // which request is in flight, so only the button that was pressed says so
  const [pending, setPending] = useState(null); // 'create' | 'join' | null
  // the last failed request: { action, field, message }, where field is 'name',
  // 'code' or null (an error about the whole form)
  const [failure, setFailure] = useState(null);
  const navigate = useNavigate();

  const fail = (action, field, message) => setFailure({ action, field, message });

  // The client comes from a file of its own (deferred.js), usually here long before
  // anyone presses a button. If it can't be fetched, nothing was sent, and the browser
  // won't fetch it again until the page reloads, so trying again wouldn't help.
  const getClient = async (action) => {
    try {
      return (await loadClient()).supabase;
    } catch (err) {
      console.error('Error loading the Supabase client:', err);
      fail(action, null, 'Couldn’t connect. Check your connection, then reload the page.');
      return null;
    }
  };

  // Waits for the room's file (usually here already) before opening the room. The
  // router keeps this page up until the room can show, so without the wait the button
  // would be ready to press again in between. If the file fails, the room says so.
  const openRoom = async (code) => {
    await loadGameRoom().catch(() => {});
    navigate(`/room/${code}`);
  };

  const createRoom = async (username) => {
    const name = normaliseName(username);
    const badName = nameError(name);
    if (badName) {
      fail('create', 'name', badName);
      return;
    }
    setPending('create');
    setFailure(null);
    try {
      const supabase = await getClient('create');
      if (!supabase) return;
      const { data, error: rpcError } = await supabase.rpc('create_room', {
        p_player_uuid: getPlayerId(),
        p_username: name,
      });
      if (rpcError) throw rpcError;
      saveName(name);
      await openRoom(data);
    } catch (err) {
      console.error('Error creating room:', err);
      const { field, message } = describeFailure(err, 'Couldn’t create the room. Try again.');
      fail('create', field, message);
    } finally {
      setPending(null);
    }
  };

  const joinRoom = async (username, roomCode) => {
    const name = normaliseName(username);
    const code = roomCode.toUpperCase().trim();
    const badName = nameError(name);
    if (badName) {
      fail('join', 'name', badName);
      return;
    }
    const badCode = codeError(code);
    if (badCode) {
      fail('join', 'code', badCode);
      return;
    }
    setPending('join');
    setFailure(null);
    try {
      const supabase = await getClient('join');
      if (!supabase) return;
      const { data, error: rpcError } = await supabase.rpc('join_room', {
        p_player_uuid: getPlayerId(),
        p_room_code: code,
        p_username: name,
      });
      if (rpcError) throw rpcError;
      saveName(name);
      await openRoom(data);
    } catch (err) {
      console.error('Error joining room:', err);
      const { field, message } = describeFailure(err, 'Couldn’t join the room. Try again.');
      fail('join', field, message);
    } finally {
      setPending(null);
    }
  };

  return {
    createRoom,
    joinRoom,
    loading: pending !== null,
    creating: pending === 'create',
    joining: pending === 'join',
    failure,
    clearFailure: () => setFailure(null),
  };
}
