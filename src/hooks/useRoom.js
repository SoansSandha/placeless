import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadClient, loadGameRoom } from '../lib/deferred';
import { playerMessage } from '../lib/playerMessage';
import { getPlayerId, saveName } from '../lib/player';

// Client-side checks matching create_room / join_room, so a bad field is caught
// before the round trip and shown next to that field.
export function nameError(name) {
  const length = name.trim().length;
  return length < 2 || length > 20 ? 'Enter a name of 2 to 20 characters.' : null;
}

export function codeError(code) {
  return /^[A-Z0-9]{4}$/.test(code.trim().toUpperCase()) ? null : 'Room codes are 4 letters or numbers.';
}

// What a database error tells the player, and the form field it's about, so it can
// be shown beside that field. The keys are the RAISE EXCEPTION messages in
// create_room / join_room (migrations 0003 and 0008); keep them in step. The words
// match what the database enforces: join_room only admits players while the room is
// in its lobby, which is when it's new and after the host starts a new game.
// Any other error is shown under the button as it comes.
const SERVER_ERRORS = {
  'Name must be 2 to 20 characters': { field: 'name', message: 'Enter a name of 2 to 20 characters.' },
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
    const name = username.trim();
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
    const name = username.trim();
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
