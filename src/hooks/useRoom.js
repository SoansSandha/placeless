import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, playerMessage } from '../lib/supabase';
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

// Which form field a database error is about, so it can be shown beside that
// field. The keys are the RAISE EXCEPTION messages in create_room / join_room
// (migrations 0003 and 0008); keep them in step. Any other error is shown under
// the button.
const ERROR_FIELDS = {
  'Name must be 2 to 20 characters': 'name',
  'That name is taken in this room': 'name',
  'Room not found': 'code',
  'Game already in progress': 'code',
  'This room is full': 'code',
};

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
      const { data, error: rpcError } = await supabase.rpc('create_room', {
        p_player_uuid: getPlayerId(),
        p_username: name,
      });
      if (rpcError) throw rpcError;
      saveName(name);
      navigate(`/room/${data}`);
    } catch (err) {
      console.error('Error creating room:', err);
      const message = playerMessage(err, 'Couldn’t create the room. Please try again.');
      fail('create', ERROR_FIELDS[message] ?? null, message);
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
      const { data, error: rpcError } = await supabase.rpc('join_room', {
        p_player_uuid: getPlayerId(),
        p_room_code: code,
        p_username: name,
      });
      if (rpcError) throw rpcError;
      saveName(name);
      navigate(`/room/${data}`);
    } catch (err) {
      console.error('Error joining room:', err);
      const message = playerMessage(err, 'Couldn’t join the room. Please try again.');
      fail('join', ERROR_FIELDS[message] ?? null, message);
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
