import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, playerMessage } from '../lib/supabase';
import { getPlayerId } from '../lib/player';

// Room creation + joining. The inserts happen inside SECURITY DEFINER RPCs
// (create_room / join_room) so unique room codes, the 15-player capacity check,
// and duplicate-name protection are enforced atomically on the server — the
// previous client-side count-then-insert was open to a race at capacity.
export function useRoom() {
  // which request is in flight, so only the button that was pressed says so
  const [pending, setPending] = useState(null); // 'create' | 'join' | null
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const createRoom = async (username) => {
    const name = username.trim();
    if (name.length < 2 || name.length > 20) {
      setError('Name must be 2 to 20 characters');
      return;
    }
    setPending('create');
    setError(null);
    try {
      const { data, error: rpcError } = await supabase.rpc('create_room', {
        p_player_uuid: getPlayerId(),
        p_username: name,
      });
      if (rpcError) throw rpcError;
      navigate(`/room/${data}`);
    } catch (err) {
      console.error('Error creating room:', err);
      setError(playerMessage(err, 'Couldn’t create the room. Please try again.'));
    } finally {
      setPending(null);
    }
  };

  const joinRoom = async (username, roomCode) => {
    const name = username.trim();
    const code = roomCode.toUpperCase().trim();
    if (name.length < 2 || name.length > 20) {
      setError('Name must be 2 to 20 characters');
      return;
    }
    if (code.length !== 4) {
      setError('Room code must be 4 characters');
      return;
    }
    setPending('join');
    setError(null);
    try {
      const { data, error: rpcError } = await supabase.rpc('join_room', {
        p_player_uuid: getPlayerId(),
        p_room_code: code,
        p_username: name,
      });
      if (rpcError) throw rpcError;
      navigate(`/room/${data}`);
    } catch (err) {
      console.error('Error joining room:', err);
      setError(playerMessage(err, 'Couldn’t join the room. Please try again.'));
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
    error,
  };
}
