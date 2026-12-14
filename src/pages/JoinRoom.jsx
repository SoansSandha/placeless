import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SiteHeader } from '../components/SiteHeader';
import { Footer } from '../components/Footer';
import { Button } from '../components/Button';
import { TextField, FieldError } from '../components/TextField';
import { useRoom } from '../hooks/useRoom';
import { getSavedName } from '../lib/player';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function JoinRoom() {
  useDocumentTitle('Join a Room · Placeless');
  const { joinRoom, loading, failure, clearFailure } = useRoom();
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState(getSavedName);
  // Prefilled from a shared invite link (?code=XKQT); uppercase it so a
  // lowercased URL still shows the canonical code.
  const [roomCode, setRoomCode] = useState((searchParams.get('code') || '').toUpperCase());

  const errorFor = (field) => (failure?.field === field ? failure.message : null);

  // Editing a field clears the error the last submit left behind.
  const edit = (setter) => (event) => {
    setter(event.target.value);
    if (failure) clearFailure();
  };

  const handleJoin = (event) => {
    event.preventDefault();
    joinRoom(username, roomCode);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0b0d22] overflow-x-hidden flex flex-col">
      <SiteHeader />

      <main className="flex-grow pt-16 pb-[100px] px-6 flex flex-col items-center justify-center">
        <div className="max-w-[500px] w-full">
          <div className="bg-[#f6f9fc] dark:bg-[#1c1e54] p-10 md:p-12 rounded-[32px] border-2 border-[#e3e8ee] dark:border-[#2a2d5c] shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-[#533afd] flex items-center justify-center text-white mb-8 shadow-lg shadow-[#533afd]/20">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-8 h-8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
              </svg>
            </div>

            <h1 className="text-[32px] font-black tracking-[-1px] text-[#0d253d] dark:text-[#eef1fb] mb-4">Join Room</h1>
            <p className="text-[#64748d] dark:text-[#8b95b8] mb-10 font-medium">Enter your details to jump into the action.</p>

            <form onSubmit={handleJoin} noValidate className="space-y-4">
              <TextField
                id="name"
                label="Your name"
                placeholder="e.g. Sam"
                autoComplete="nickname"
                maxLength={20}
                value={username}
                onChange={edit(setUsername)}
                error={errorFor('name')}
              />
              <TextField
                id="code"
                label="Room code"
                placeholder="XKQT"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={4}
                value={roomCode}
                onChange={edit((value) => setRoomCode(value.toUpperCase()))}
                error={errorFor('code')}
                className="tracking-[4px] uppercase"
              />
              <Button type="submit" variant="primary" className="w-full py-5 text-xl" disabled={loading}>
                {loading ? 'Joining...' : 'Join Room'}
              </Button>
              {errorFor(null) && <FieldError id="join-error">{errorFor(null)}</FieldError>}
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
