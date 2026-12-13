import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { GradientMesh } from '../components/GradientMesh';
import { Button } from '../components/Button';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

// Every rule on this page mirrors what the game enforces in the database
// functions (supabase/migrations/, mainly 0003 and 0008). Change both together.
const STEPS = [
  {
    step: '1',
    title: 'Set up the game',
    body: 'The host creates a room and shares the code. Once at least 3 players have joined (a room holds up to 15), the host picks how long each round lasts (3 to 15 minutes) and how many rounds to play (1 to 10), then starts the game.',
  },
  {
    step: '2',
    title: 'Everyone gets a secret',
    body: 'Each round, one player is secretly made the Spy. Everyone else is shown the same secret location. The Spy is not. The clock starts straight away.',
  },
  {
    step: '3',
    title: 'Ask questions, give answers',
    body: 'Over voice or video, take turns asking each other questions about the location. Be specific enough to prove you belong, but not so specific that you hand the Spy the answer.',
  },
  {
    step: '4',
    title: 'The Spy can guess',
    body: 'The Spy does not know the location and is trying to work it out from the conversation. Until a vote starts, the Spy can guess the location at any time. A guess ends the round, right or wrong.',
  },
  {
    step: '5',
    title: 'Call a vote',
    body: 'Anyone can call for a vote, and take it back if they change their mind. The vote starts once at least half the players have called for one. If the clock runs out first, the vote starts anyway. Anyone who has been away from the game for over 90 seconds, for example because they closed the tab, isn’t counted.',
  },
  {
    step: '6',
    title: 'Vote for the Spy',
    body: 'Everyone, the Spy included, votes for one other player. You can’t vote for yourself, and you can’t change your vote once it’s in. The vote closes when everyone has voted, after 5 minutes, or when the host chooses “Skip & reveal now”. Once it has been open for 30 seconds, it stops waiting for anyone who’s away.',
  },
];

const WIN_CONDITIONS = [
  {
    condition: 'The Spy gets the most votes, with no tie',
    points: 'Everyone who voted for the Spy scores 1 point',
    winner: 'Players win',
  },
  {
    condition: 'Someone else gets the most votes, the top spot is tied, or nobody votes',
    points: 'The Spy scores 1 point',
    winner: 'Spy wins',
  },
  {
    condition: 'The Spy guesses the location correctly',
    points: 'The Spy scores 1 point',
    winner: 'Spy wins',
  },
  {
    condition: 'The Spy guesses the location wrong',
    points: 'Nobody scores',
    winner: 'Players win',
  },
  {
    condition: 'The Spy leaves the game mid-round',
    points: 'Nobody scores',
    winner: 'Players win',
  },
];

export default function HowToPlay() {
  useDocumentTitle('How to Play · Placeless');

  return (
    <div className="min-h-screen bg-white dark:bg-[#0b0d22] overflow-x-hidden flex flex-col">
      <Navbar />

      <main className="flex-grow pt-[160px] pb-[100px] px-6 relative">
        <GradientMesh />

        <div className="max-w-[760px] mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className="text-center mb-16"
          >
            <h1 className="text-[48px] md:text-[56px] font-black tracking-[-2px] text-[#0d253d] dark:text-[#eef1fb] mb-4">
              How to Play
            </h1>
            <p className="text-[20px] text-[#64748d] dark:text-[#8b95b8] font-medium max-w-[560px] mx-auto">
              Placeless is a social bluffing game for 3–15 players. One spy, one
              location, and a lot of careful questions. You&apos;ll need a voice or video call
              going alongside the app.
            </p>
          </motion.div>

          <div className="space-y-5 mb-16">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ type: 'spring', stiffness: 260, damping: 20, delay: i * 0.05 }}
                className="flex gap-5 bg-[#f6f9fc] dark:bg-[#1c1e54] p-8 rounded-[32px] border-2 border-[#e3e8ee] dark:border-[#2a2d5c]"
              >
                <div className="w-12 h-12 shrink-0 rounded-full bg-[#533afd] text-white flex items-center justify-center text-lg font-black">
                  {s.step}
                </div>
                <div>
                  <h2 className="text-[22px] font-black tracking-[-0.5px] text-[#0d253d] dark:text-[#eef1fb] mb-2">{s.title}</h2>
                  <p className="text-[#64748d] dark:text-[#8b95b8] font-medium leading-relaxed">{s.body}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="bg-white dark:bg-[#14163a] p-8 rounded-[32px] border-2 border-[#e3e8ee] dark:border-[#2a2d5c] shadow-lg mb-16"
          >
            <h2 className="text-[28px] font-black tracking-[-1px] text-[#0d253d] dark:text-[#eef1fb] mb-6">Who wins a round?</h2>
            <ul className="space-y-3">
              {WIN_CONDITIONS.map(({ condition, points, winner }) => (
                <li
                  key={condition}
                  className="flex items-center justify-between gap-4 py-3 border-b border-[#e3e8ee] dark:border-[#2a2d5c] last:border-0"
                >
                  <span>
                    <span className="block text-[#273951] dark:text-[#c3cbe2] font-medium">{condition}</span>
                    <span className="block text-sm text-[#64748d] dark:text-[#8b95b8] font-medium mt-1">{points}</span>
                  </span>
                  <span
                    className={`shrink-0 text-xs font-bold uppercase tracking-[1px] px-3 py-1.5 rounded-full ${
                      winner === 'Spy wins' ? 'bg-[#1c1e54] text-white' : 'bg-[#b9b9f9] text-[#2e2b8c]'
                    }`}
                  >
                    {winner}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[#64748d] dark:text-[#8b95b8] font-medium leading-relaxed">
              Points carry over from round to round, and the Spy and the location are drawn again at random each round.
              After the last round, the player with the most points wins. Tied players share the win.
              The host can then start a new game, which puts everyone back to zero.
            </p>
          </motion.div>

          <div className="text-center">
            <Link to="/play">
              <Button variant="primary" className="px-10 py-5 text-xl">Start a Game</Button>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
