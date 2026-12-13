import { useEffect, useId, useState } from 'react';
import { RoomFrame } from './RoomFrame';
import { PlayerBoard } from './PlayerBoard';
import { Stub } from './Stub';
import { NumberSetting } from './NumberSetting';

// The server needs 3 players who aren't away to start (start_game, 0008); a room
// holds up to 15.
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 15;
const COPIED_MS = 2500;

// Buttons printed on the coral stub. Both carry a 3px edge, so switching between them
// doesn't move the label.
const INK =
  'press cursor-pointer border-ink bg-ink text-white hover:border-ink-hover hover:bg-ink-hover';
const INK_OUTLINE = 'press cursor-pointer border-ink bg-transparent text-ink';
const DISABLED = 'cursor-not-allowed border-transparent bg-disabled text-disabled';
const STUB_BUTTON =
  'min-h-[54px] rounded-control border-3 px-2.5 py-1.5 text-body-lg leading-[1.1] font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink';

// A setting shows the server's value, except right after the host changes it: the new
// value shows at once and stays until the server has it, so a quick + + doesn't flicker
// back. A failed save shows the server's value again (the room shows the error).
function useSettingDraft(serverValue, save, editable) {
  const [draft, setDraft] = useState(null);
  if (draft !== null && (draft === serverValue || !editable)) setDraft(null);
  const change = async (value) => {
    setDraft(value);
    if (!(await save(value))) setDraft(null);
  };
  return [draft ?? serverValue, change];
}

function settingsSummary(minutes, rounds) {
  return `${minutes} min a round · ${rounds} ${rounds === 1 ? 'round' : 'rounds'}`;
}

// The host's settings: one row that opens into two number settings.
function GameSettings({ minutes, rounds, onMinutes, onRounds }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="mt-3 max-w-[560px] rounded-control bg-row">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 rounded-control px-4 py-2.5 text-left hover:bg-row-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
      >
        <span className="min-w-0">
          <span className="block text-label uppercase text-quiet">Settings</span>
          <span className="mt-0.5 block text-body-lg">{settingsSummary(minutes, rounds)}</span>
        </span>
        <span className="shrink-0 text-body font-bold text-quiet underline underline-offset-4">
          {open ? 'Done' : 'Change'}
        </span>
      </button>
      {open && (
        <div id={panelId} className="flex flex-wrap gap-x-10 gap-y-4 px-4 pt-2 pb-4">
          <NumberSetting
            label="Round length"
            value={minutes}
            min={3}
            max={15}
            format={(value) => `${value} min`}
            fewerLabel="Fewer minutes"
            moreLabel="More minutes"
            onChange={onMinutes}
          />
          <NumberSetting
            label="Rounds"
            value={rounds}
            min={1}
            max={10}
            fewerLabel="Fewer rounds"
            moreLabel="More rounds"
            onChange={onRounds}
          />
        </div>
      )}
    </div>
  );
}

// Your stub in the lobby: the room code, Share invite, and for the host Start the round.
function LobbyStub({ room, players, me, isHost, here, away, startGame }) {
  const labelId = useId();
  const reasonId = useId();
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const canStart = here >= MIN_PLAYERS;
  const host = players.find((player) => player.is_host);

  useEffect(() => {
    if (!copied) return undefined;
    const id = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(id);
  }, [copied]);

  // The invite opens Join with the code filled in. On a phone the share sheet sends it
  // straight to a chat; elsewhere it's copied. Clipboard needs a secure context, which
  // localhost and the live https site both are.
  const shareInvite = async () => {
    const url = `${window.location.origin}/room/${room.room_code}`;
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: 'Placeless', text: `Join my Placeless room: ${room.room_code}`, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return; // the player closed the share sheet
        console.error('shareInvite', error);
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch (error) {
      // Clipboard can be blocked; the prompt still lets the player copy the link by hand.
      console.error('copyInviteLink', error);
      window.prompt('Copy this invite link:', url);
    }
  };

  const start = async () => {
    setStarting(true);
    if (!(await startGame())) setStarting(false);
  };

  // Once the round can start, Start is the one ink button and Share steps back to an
  // outline. The two never swap places, so the third player joining can't move Start
  // under a finger that was reaching for Share.
  const ready = isHost && canStart;

  return (
    <Stub labelledBy={labelId} name={me?.username} playerId={me?.id}>
      <p id={labelId} className="text-label uppercase text-ink-on-stock">
        Room code
      </p>
      <p className="mt-1 text-headline font-stretch-[66%] tracking-[0.06em] tabular-nums min-[760px]:text-[66px]">
        {room.room_code}
      </p>

      <div
        className={`mt-4 grid gap-2.5 min-[760px]:grid-cols-1 min-[760px]:gap-2 ${
          isHost ? 'grid-cols-2' : 'grid-cols-1'
        }`}
      >
        <button type="button" onClick={shareInvite} className={`${STUB_BUTTON} ${ready ? INK_OUTLINE : INK}`}>
          {copied ? 'Link copied' : 'Share invite'}
        </button>
        {isHost && (
          // aria-disabled, not disabled: a screen reader can still reach it and hear why.
          <button
            type="button"
            aria-disabled={!canStart}
            aria-describedby={canStart ? undefined : reasonId}
            onClick={canStart && !starting ? start : undefined}
            className={`${STUB_BUTTON} ${canStart ? INK : DISABLED}`}
          >
            Start the round
          </button>
        )}
      </div>

      {/* The line stays when the round becomes ready and only its words change: the stub
          is docked to the bottom, so a line vanishing would drop Start under a finger. */}
      {isHost && (
        <p id={reasonId} className="mt-2.5 text-small font-bold text-ink-on-stock">
          {canStart ? `${here} here · ready to start` : `Needs ${MIN_PLAYERS} players to start · ${here} here`}
          {!canStart && away > 0 && `, ${away} away`}
        </p>
      )}
      {!isHost && (
        <p role="status" className="mt-2.5 text-small font-bold text-ink-on-stock">
          Waiting for {host ? host.username : 'the host'} to start
        </p>
      )}
      <p role="status" className="sr-only">
        {copied ? 'Invite link copied' : ''}
      </p>
    </Stub>
  );
}

export function Lobby({ game }) {
  const { room, players, me, setTimer, setRounds, startGame, promoteToHost } = game;
  const isHost = Boolean(me?.is_host);
  const here = players.filter((player) => !player.is_away).length;
  const away = players.length - here;
  const [minutes, changeMinutes] = useSettingDraft(room.timer_duration, setTimer, isHost);
  const [rounds, changeRounds] = useSettingDraft(room.round_count, setRounds, isHost);

  const status = (
    <div>
      {/* Counts players in as they join, for a screen reader too. */}
      <p aria-live="polite" className="text-body font-semibold min-[760px]:text-[18px]">
        {here} here{away > 0 && ` · ${away} away`} · up to {MAX_PLAYERS}
      </p>
      {isHost ? (
        <GameSettings minutes={minutes} rounds={rounds} onMinutes={changeMinutes} onRounds={changeRounds} />
      ) : (
        <p className="mt-1.5 text-small text-quiet">{settingsSummary(minutes, rounds)}, set by the host</p>
      )}
    </div>
  );

  return (
    <RoomFrame
      game={game}
      status={status}
      stub={
        <LobbyStub
          room={room}
          players={players}
          me={me}
          isHost={isHost}
          here={here}
          away={away}
          startGame={startGame}
        />
      }
    >
      <div className="px-4 min-[760px]:px-0">
        <PlayerBoard players={players} meId={me?.id} showPoints={false} onMakeHost={isHost ? promoteToHost : null} />
      </div>
    </RoomFrame>
  );
}
