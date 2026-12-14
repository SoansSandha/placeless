import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SiteHeader } from '../components/SiteHeader';
import { Footer } from '../components/Footer';
import { Button, ButtonLink } from '../components/Button';
import { TextField } from '../components/TextField';
import { codeError } from '../hooks/useRoom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

// Most people who land on a wrong URL were trying to reach a room, so the page
// offers the code field straight away instead of only a link home.
export default function NotFound() {
  useDocumentTitle('Page not found · Placeless');
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    const badCode = codeError(roomCode);
    if (badCode) {
      setError(badCode);
      return;
    }
    navigate(`/play/join?code=${roomCode.trim().toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0b0d22] overflow-x-hidden flex flex-col">
      <SiteHeader />

      <main className="flex-grow pt-16 pb-[100px] px-6 flex flex-col items-center justify-center">
        <div className="max-w-[500px] w-full">
          <h1 className="text-[40px] md:text-[48px] font-black tracking-[-1.5px] text-[#0d253d] dark:text-[#eef1fb] mb-4 text-center">
            This page doesn't exist
          </h1>
          <p className="text-[#64748d] dark:text-[#8b95b8] font-medium mb-10 text-center">
            Looking for a game? Enter the room code your friends shared.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <TextField
              id="code"
              label="Room code"
              placeholder="XKQT"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={4}
              value={roomCode}
              onChange={(event) => {
                setRoomCode(event.target.value.toUpperCase());
                setError(null);
              }}
              error={error}
              className="tracking-[4px] uppercase"
            />
            <Button type="submit" variant="primary" className="w-full py-5 text-xl">
              Join Room
            </Button>
          </form>

          <div className="mt-6 text-center">
            <ButtonLink to="/" variant="ghost" className="px-6 py-3 text-sm">
              Back to home
            </ButtonLink>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
