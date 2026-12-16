import { useEffect, useState } from 'react';
import { loadClient } from '../lib/deferred';

/**
 * What an invite link can show before you join: the room's settings and who is in it.
 * `status` is 'loading', 'ready' (with `room` and `players`), 'missing' (no such room
 * right now) or 'failed' (the read went wrong: the ticket falls back to the game's
 * general terms, and joining still works).
 *
 * The client comes from its own file (deferred.js), as on every site page.
 */
export function useRoomPreview(code) {
  const [preview, setPreview] = useState({ code, status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const { supabase } = await loadClient();
        // Both views are readable without joining (their RLS policies are `using (true)`):
        // rooms_public leaves out the location, and players_public leaves out is_spy and
        // the player's own id. Only columns every deployed schema has are named.
        const [roomRead, playersRead] = await Promise.all([
          supabase
            .from('rooms_public')
            .select('status, timer_duration, round_count')
            .eq('room_code', code)
            .maybeSingle(),
          supabase
            .from('players_public')
            .select('username, is_host, is_away')
            .eq('room_code', code)
            .order('joined_at', { ascending: true }),
        ]);
        if (roomRead.error) throw roomRead.error;
        if (playersRead.error) throw playersRead.error;
        if (cancelled) return;
        setPreview(
          roomRead.data
            ? { code, status: 'ready', room: roomRead.data, players: playersRead.data ?? [] }
            : { code, status: 'missing' },
        );
      } catch (error) {
        console.error('useRoomPreview', error);
        if (!cancelled) setPreview({ code, status: 'failed' });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [code]);

  // A new code shows 'loading' at once, not the last room's details.
  return preview.code === code ? preview : { code, status: 'loading' };
}
