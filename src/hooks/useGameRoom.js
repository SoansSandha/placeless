import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { playerMessage } from '../lib/playerMessage';
import { getPlayerId } from '../lib/player';

// One action fans out into a burst of realtime events (start_game updates every
// player row and the room), so bursts this close together share one re-sync.
const REFETCH_DEBOUNCE_MS = 150;

// Must stay well under the 90 seconds heartbeat() waits before handing host over.
const HEARTBEAT_INTERVAL_MS = 20000;

// The realtime connection: 'connecting' until the first join, then 'live' or 'lost'.
// `since` is when it last changed, so the room bar can tell a blip from an outage.
function connectionState(status) {
  return { status, since: Date.now() };
}

/**
 * The live game-room data layer. Subscribes to Supabase Realtime as a *signal*
 * to refetch through the safe views/RPCs (it never trusts realtime payloads for
 * secret data). Handles reconnect-on-mount and automatic host promotion, and
 * exposes every game action as a thin wrapper over a SECURITY DEFINER RPC.
 *
 * Derived `phase` mirrors rooms.status: lobby → playing → voting → ended. The
 * round starts immediately (no separate reveal step); `current_round` /
 * `round_count` drive the multi-round flow.
 */
export function useGameRoom(code) {
  const roomCode = (code || '').toUpperCase();
  const playerUuid = getPlayerId();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [me, setMe] = useState(null); // { id, username, is_host, is_ready, is_spy, location }
  // Who you voted for this round, or null. Nobody else's vote is readable while a
  // vote is open (0009); the room carries only the count, as rooms_public.votes_cast.
  const [myVote, setMyVote] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  // { message, phase }: the error is only shown while the game is still in the
  // phase it happened in, so e.g. "Voting is not active" can't linger on results
  const [actionError, setActionError] = useState(null);
  const [clockOffset, setClockOffset] = useState(0); // serverNow - clientNow, ms
  const [connection, setConnection] = useState(() => connectionState('connecting'));

  // --- fetchers (RLS + column grants keep secrets out of these results) ------
  const fetchRoom = useCallback(async () => {
    const { data, error } = await supabase
      .from('rooms_public').select('*').eq('room_code', roomCode).maybeSingle();
    if (error) { console.error('fetchRoom', error); return undefined; }
    setRoom(data);
    return data;
  }, [roomCode]);

  const fetchPlayers = useCallback(async () => {
    const { data, error } = await supabase
      .from('players_public').select('*').eq('room_code', roomCode).order('joined_at', { ascending: true });
    if (error) { console.error('fetchPlayers', error); return; }
    setPlayers(data || []);
  }, [roomCode]);

  const fetchMe = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_my_player', {
      p_player_uuid: playerUuid, p_room_code: roomCode,
    });
    if (error) { console.error('fetchMe', error); return null; }
    const mine = data && data.length ? data[0] : null;
    setMe(mine);
    return mine;
  }, [playerUuid, roomCode]);

  const fetchMyVote = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_my_vote', {
      p_player_uuid: playerUuid, p_room_code: roomCode,
    });
    if (error) { console.error('fetchMyVote', error); return; }
    setMyVote(data ?? null);
  }, [playerUuid, roomCode]);

  const fetchResults = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_results', { p_room_code: roomCode });
    if (error) { console.error('fetchResults', error); return; }
    if (data && data.length) setResults(data[0]);
  }, [roomCode]);

  // --- initial load / reconnect ----------------------------------------------
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const r = await fetchRoom();
      if (!active) return;
      if (!r) { setNotFound(true); setLoading(false); return; }
      const mine = await fetchMe();
      if (!active) return;
      if (!mine) {
        // We're not seated in this room yet — almost always someone who opened a
        // shared link. Send them to Join with the code prefilled so they only
        // need to add a name (also covers expired/removed/wrong-device cases).
        navigate(`/play/join?code=${roomCode}`, { replace: true });
        return;
      }
      await fetchPlayers();
      // if we reconnected mid-vote / after the round, load that phase's data too
      if (r.status === 'voting') await fetchMyVote();
      if (r.status === 'ended') await fetchResults();
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [roomCode, fetchRoom, fetchMe, fetchPlayers, fetchMyVote, fetchResults, navigate]);

  // --- full re-sync ------------------------------------------------------------
  // Realtime events can be missed: a backgrounded tab or a dropped socket misses
  // them outright, and a DELETE on a filtered subscription is never delivered (so
  // a player leaving only shows up through leave_room's touch of the room row).
  // So every signal re-reads the whole room instead of guessing which part changed.
  const refetchAll = useCallback(async () => {
    const r = await fetchRoom();
    if (!r) return; // fetch failed, or the room is gone (the page shows it closed)
    // drop a finished round's results so they can't flash up when the next round ends
    if (r.status !== 'ended') setResults(null);
    // a vote from an earlier round is not this round's pick
    if (r.status !== 'voting') setMyVote(null);
    const reads = [fetchMe(), fetchPlayers()];
    if (r.status === 'voting') reads.push(fetchMyVote());
    if (r.status === 'ended') reads.push(fetchResults());
    await Promise.all(reads);
  }, [fetchRoom, fetchMe, fetchPlayers, fetchMyVote, fetchResults]);

  const refetchTimer = useRef(null);
  const scheduleRefetch = useCallback(() => {
    clearTimeout(refetchTimer.current);
    refetchTimer.current = setTimeout(refetchAll, REFETCH_DEBOUNCE_MS);
  }, [refetchAll]);

  // Don't let a pending re-sync fire after the room unmounts. The ref object is
  // copied so the cleanup reads the timer that is pending at unmount time.
  useEffect(() => {
    const timer = refetchTimer;
    return () => clearTimeout(timer.current);
  }, []);

  // --- realtime: any change to this room is a signal to re-sync ---------------
  // Not the votes table: players can't read it (0009), and a binding to a table
  // you can't read leaves the whole channel joined but silent. A vote still
  // arrives: cast_vote touches the room row, and rooms_public carries the count.
  useEffect(() => {
    // removeChannel reports CLOSED on the way out; that's us leaving, not a drop.
    let active = true;
    const setStatus = (status) => {
      if (!active) return;
      // A run of errors while the client retries is one outage: keep when it began.
      setConnection((current) => (current.status === status ? current : connectionState(status)));
    };

    const channel = supabase
      .channel(`room:${roomCode}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `room_code=eq.${roomCode}` },
        scheduleRefetch)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'players', filter: `room_code=eq.${roomCode}` },
        scheduleRefetch)
      // SUBSCRIBED fires on the first join and again after every automatic rejoin,
      // so this catches up on whatever changed while the socket was down (and in
      // the gap between the initial load and the subscription going live).
      // CHANNEL_ERROR, TIMED_OUT and CLOSED all mean no live updates; the client
      // keeps retrying on its own and reports SUBSCRIBED when it's back.
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setStatus('live');
          scheduleRefetch();
        } else {
          setStatus('lost');
        }
      });

    // The socket can take half a minute to notice the network is gone; the browser
    // knows at once. A socket that survived a short drop never rejoins, so check it
    // directly when the network comes back.
    const onOffline = () => setStatus('lost');
    const onOnline = () => { if (channel.state === 'joined') setStatus('live'); };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    // Always clean up the subscription on unmount to avoid leaks / dupes.
    return () => {
      active = false;
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      supabase.removeChannel(channel);
    };
  }, [roomCode, scheduleRefetch]);

  // A backgrounded tab (phones especially) can sit on a dead socket for minutes
  // and miss every event in that window, so re-sync as soon as the player is back.
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') scheduleRefetch(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', scheduleRefetch);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', scheduleRefetch);
    };
  }, [scheduleRefetch]);

  // --- clock sync: learn the server's clock once so the countdown can correct for
  // a skewed local clock (otherwise a fast client sits stuck at 00:00) -----------
  useEffect(() => {
    let active = true;
    supabase.rpc('server_time').then(({ data, error }) => {
      if (error) { console.error('server_time', error); return; }
      if (active && data) setClockOffset(new Date(data).getTime() - Date.now());
    });
    return () => { active = false; };
  }, []);

  // --- host promotion: if the room has no host, the eldest player self-promotes
  useEffect(() => {
    if (!players.length || !me) return;
    if (players.some((p) => p.is_host)) return;
    const eldest = players[0]; // already ordered by joined_at
    if (eldest && eldest.id === me.id) {
      // single guarded RPC (WHERE no host exists) — race-safe across clients. A
      // failure is retried on the next roster change, and heartbeat() also fills
      // an empty host seat, so it's logged rather than shown.
      supabase.rpc('promote_host', { p_player_uuid: playerUuid, p_room_code: roomCode })
        .then(({ error }) => { if (error) console.error('promote_host', error); });
    }
  }, [players, me, playerUuid, roomCode]);

  // --- heartbeat: tells the server this player is still here, so heartbeat() can
  // hand host to the next player if the host vanishes without pressing Leave (the
  // server waits 90s). Beating every 20s stays inside that even when a background
  // tab's timers are throttled to about once a minute. The same 90s limit marks a
  // player as away (0008): away players are left out of the vote counts.
  const meId = me?.id;
  useEffect(() => {
    if (!meId) return; // only seated players heartbeat
    const beat = () => {
      supabase.rpc('heartbeat', { p_player_uuid: playerUuid, p_room_code: roomCode })
        .then(({ error }) => {
          if (error) { console.error('heartbeat', error); return; }
          // Going away fires no realtime event (presence is private and unpublished),
          // so re-read the roster's is_away flags on every beat.
          fetchPlayers();
        });
    };
    beat();
    const interval = setInterval(beat, HEARTBEAT_INTERVAL_MS);
    // a tab coming back from the background reports in at once, not up to 20s later
    const onVisible = () => { if (document.visibilityState === 'visible') beat(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [meId, playerUuid, roomCode, fetchPlayers]);

  // --- actions ----------------------------------------------------------------
  // which phase (and round) the game is in; an action's error belongs to it
  const phaseKey = room ? `${room.status}:${room.current_round}` : null;

  const call = useCallback(async (fn, extra = {}) => {
    setActionError(null);
    const { error } = await supabase.rpc(fn, { p_player_uuid: playerUuid, p_room_code: roomCode, ...extra });
    if (error) {
      console.error(`${fn} failed`, error);
      setActionError({ message: playerMessage(error), phase: phaseKey });
      return false;
    }
    return true;
  }, [playerUuid, roomCode, phaseKey]);

  const setTimer   = useCallback((minutes) => call('set_timer', { p_minutes: minutes }), [call]);
  const setRounds  = useCallback((count) => call('set_rounds', { p_count: count }), [call]);
  const startGame  = useCallback(() => call('start_game'), [call]);
  const nextRound  = useCallback(() => call('next_round'), [call]);
  const callVote   = useCallback(() => call('call_vote'), [call]);
  const promoteToHost = useCallback((targetId) => call('transfer_host', { p_target_id: targetId }), [call]);
  const castVote   = useCallback((accusedId) => call('cast_vote', { p_accused_id: accusedId }), [call]);
  const spyGuess   = useCallback((location) => call('spy_guess', { p_location: location }), [call]);
  const playAgain  = useCallback(() => call('play_again'), [call]);

  // expire_timer takes no player param; safe to call from any client (idempotent).
  // Server-time-gated, so it only flips playing -> voting once the round clock has
  // truly elapsed. Log failures so a missing/denied RPC never fails silently.
  const expireTimer = useCallback(() => {
    supabase.rpc('expire_timer', { p_room_code: roomCode }).then(({ error }) => {
      if (error) console.error('expire_timer', error);
    });
  }, [roomCode]);

  // vote timer ran out — any client may call this on its local countdown; the
  // server only resolves once the 5-minute window has truly elapsed, so this
  // cannot be used to end a vote early.
  const expireVote = useCallback(() => {
    supabase.rpc('expire_vote', { p_room_code: roomCode }).then(({ error }) => {
      if (error) console.error('expire_vote', error);
    });
  }, [roomCode]);

  // host force-resolves the vote (e.g. an AFK player) — host check is server-side
  const skipVote = useCallback(() => call('skip_vote'), [call]);

  const leaveRoom = useCallback(async () => {
    setActionError(null);
    const { error } = await supabase.rpc('leave_room', { p_player_uuid: playerUuid, p_room_code: roomCode });
    // 23503 (foreign key): the room was already deleted, so there's nothing to leave
    if (error && error.code !== '23503') {
      // stay put: navigating away would leave the player seated with no way back
      console.error('leave_room failed', error);
      setActionError({
        message: 'Couldn’t leave the room. Check your connection and try again.',
        phase: phaseKey,
      });
      return;
    }
    navigate('/play');
  }, [playerUuid, roomCode, navigate, phaseKey]);

  // derived phase — the round starts immediately, so there's no separate reveal step
  const phase = room ? room.status : null; // lobby | playing | voting | ended

  return {
    roomCode, room, players, me, myVote, results, phase,
    loading, notFound, clockOffset, connection,
    actionError: actionError && actionError.phase === phaseKey ? actionError.message : null,
    setTimer, setRounds, startGame, nextRound, callVote, promoteToHost, castVote,
    spyGuess, expireTimer, expireVote, skipVote, playAgain, leaveRoom,
  };
}
