import { useState } from 'react';
import { SiteHeader } from '../components/SiteHeader';
import { Footer } from '../components/Footer';
import { Button } from '../components/Button';
import { TextField, FieldError } from '../components/TextField';
import { useRoom } from '../hooks/useRoom';
import { getSavedName } from '../lib/player';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const CARD = 'bg-[#f6f9fc] dark:bg-[#1c1e54] p-10 md:p-12 rounded-[32px] border-2 border-[#e3e8ee] dark:border-[#2a2d5c] hover:border-[#533afd] dark:hover:border-[#665efd] transition-colors duration-300 shadow-xl';

export default function PlayHub() {
  useDocumentTitle('Play · Placeless');
  const { createRoom, joinRoom, loading, creating, joining, failure, clearFailure } = useRoom();
  const [createName, setCreateName] = useState(getSavedName);
  const [joinName, setJoinName] = useState(getSavedName);
  const [roomCode, setRoomCode] = useState('');

  // Each card shows only the errors from its own form, beside the field they're about.
  const errorFor = (action, field) =>
    failure?.action === action && failure.field === field ? failure.message : null;

  // Editing a field clears the error the last submit left, so a stale message
  // doesn't sit next to a value the player has already fixed.
  const edit = (setter) => (event) => {
    setter(event.target.value);
    if (failure) clearFailure();
  };

  const handleCreate = (event) => {
    event.preventDefault();
    createRoom(createName);
  };

  const handleJoin = (event) => {
    event.preventDefault();
    joinRoom(joinName, roomCode);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0b0d22] overflow-x-hidden flex flex-col">
      <SiteHeader />

      <main className="flex-grow pt-16 pb-[100px] px-6 flex flex-col items-center justify-center">
        <div className="max-w-[1000px] w-full">
          <div className="text-center mb-16">
            <h1 className="text-[48px] md:text-[64px] font-black tracking-[-2px] text-[#0d253d] dark:text-[#eef1fb] mb-4">
              Ready to Play?
            </h1>
            <p className="text-[20px] text-[#64748d] dark:text-[#8b95b8] font-medium max-w-[600px] mx-auto">
              Choose your path. Start a new deception or join an existing table.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className={CARD} aria-labelledby="create-heading">
              <div className="w-14 h-14 rounded-2xl bg-[#533afd] flex items-center justify-center text-white mb-8 shadow-lg shadow-[#533afd]/20">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-8 h-8" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              </div>
              <h2 id="create-heading" className="text-[32px] font-black tracking-[-1px] text-[#0d253d] dark:text-[#eef1fb] mb-4">Create Room</h2>
              <p className="text-[#64748d] dark:text-[#8b95b8] mb-10 font-medium">Be the host. Pick the timer and lead the hunt for the spy.</p>

              <form onSubmit={handleCreate} noValidate className="space-y-4">
                <TextField
                  id="create-name"
                  label="Your name"
                  placeholder="e.g. Sam"
                  autoComplete="nickname"
                  maxLength={20}
                  value={createName}
                  onChange={edit(setCreateName)}
                  error={errorFor('create', 'name')}
                />
                <Button type="submit" variant="primary" className="w-full py-5 text-xl" disabled={loading}>
                  {creating ? 'Creating...' : 'Create Room'}
                </Button>
                {errorFor('create', null) && <FieldError id="create-error">{errorFor('create', null)}</FieldError>}
              </form>
            </section>

            <section className={CARD} aria-labelledby="join-heading">
              <div className="w-14 h-14 rounded-2xl bg-[#533afd] flex items-center justify-center text-white mb-8 shadow-lg shadow-[#533afd]/20">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-8 h-8" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                </svg>
              </div>
              <h2 id="join-heading" className="text-[32px] font-black tracking-[-1px] text-[#0d253d] dark:text-[#eef1fb] mb-4">Join Room</h2>
              <p className="text-[#64748d] dark:text-[#8b95b8] mb-10 font-medium">Got a code? Enter it below to join your friends instantly.</p>

              <form onSubmit={handleJoin} noValidate className="space-y-4">
                <TextField
                  id="join-name"
                  label="Your name"
                  placeholder="e.g. Sam"
                  autoComplete="nickname"
                  maxLength={20}
                  value={joinName}
                  onChange={edit(setJoinName)}
                  error={errorFor('join', 'name')}
                />
                <TextField
                  id="join-code"
                  label="Room code"
                  placeholder="XKQT"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={4}
                  value={roomCode}
                  onChange={edit((value) => setRoomCode(value.toUpperCase()))}
                  error={errorFor('join', 'code')}
                  className="tracking-[4px] uppercase"
                />
                <Button type="submit" variant="secondary" className="w-full py-5 text-xl" disabled={loading}>
                  {joining ? 'Joining...' : 'Join Room'}
                </Button>
                {errorFor('join', null) && <FieldError id="join-error">{errorFor('join', null)}</FieldError>}
              </form>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
