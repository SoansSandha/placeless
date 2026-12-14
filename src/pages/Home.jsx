import { SiteHeader } from '../components/SiteHeader';
import { Footer } from '../components/Footer';
import { ButtonLink } from '../components/Button';
import { FeatureCard } from '../components/FeatureCard';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { LOCATIONS } from '../data/locations';

const STATS = [
  { value: '3–15', label: 'Players' },
  { value: '3–15', label: 'Minute rounds' },
  { value: String(LOCATIONS.length), label: 'Locations' },
];

export default function Home() {
  useDocumentTitle('Placeless — Social Deduction Game');

  return (
    <div className="min-h-screen bg-white dark:bg-[#0b0d22] selection:bg-[#b9b9f9] selection:text-[#533afd] overflow-x-hidden">
      <SiteHeader />

      <main>
        {/* Hero Section: rendered on first paint, so the main actions are never held back */}
        <section className="pt-[144px] pb-[180px] px-6 flex flex-col items-center text-center">
          <div className="max-w-[1000px]">
            <h1 className="text-[56px] md:text-[92px] font-black tracking-[-4px] text-[#0d253d] dark:text-[#eef1fb] leading-[0.95] mb-10">
              Play Placeless, <br />
              <span className="text-[#533afd]">anywhere.</span>
            </h1>

            <p className="text-[22px] md:text-[32px] font-medium tracking-[-0.5px] text-[#273951] dark:text-[#c3cbe2] mb-16 max-w-[750px] mx-auto leading-tight">
              A free browser-based social deduction game. No accounts, no installs, just pure deception.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <ButtonLink to="/play" variant="primary" className="w-full sm:w-auto px-12 py-5 text-xl shadow-2xl shadow-[#533afd]/30">
                Create Room
              </ButtonLink>
              <ButtonLink to="/play/join" variant="secondary" className="w-full sm:w-auto px-12 py-5 text-xl shadow-xl">
                Join Room
              </ButtonLink>
            </div>
          </div>

          {/* Features Strip */}
          <div className="mt-[120px] flex flex-wrap justify-center gap-x-12 gap-y-8">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="bg-[#f6f9fc] dark:bg-[#1c1e54] px-8 py-4 rounded-2xl border border-[#e3e8ee] dark:border-[#2a2d5c] flex flex-col items-center gap-1 shadow-sm"
              >
                <span className="text-[24px] font-bold text-[#533afd]">{stat.value}</span>
                <span className="text-[12px] uppercase tracking-widest font-bold text-[#64748d] dark:text-[#8b95b8]">{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* How to Play Section */}
        <section className="bg-[#f6f9fc] dark:bg-[#1c1e54] py-40 px-6 relative border-y border-[#e3e8ee] dark:border-[#2a2d5c]">
          <div className="max-w-[1300px] mx-auto">
            <div className="text-center mb-20">
              <h2 className="text-[48px] md:text-[64px] font-black tracking-[-2px] text-[#0d253d] dark:text-[#eef1fb] mb-6">How to Play</h2>
              <p className="text-[20px] text-[#64748d] dark:text-[#8b95b8] max-w-[600px] mx-auto font-medium">Master the art of deception and deduction in four simple steps.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <FeatureCard
                step="1"
                title="Start"
                description="Create or enter a room code to get everyone into the lobby instantly."
              />
              <FeatureCard
                step="2"
                title="Identify"
                description="Everyone is shown the same secret location, except one player: the Spy, who only learns they're the Spy."
              />
              <FeatureCard
                step="3"
                title="Deceive"
                description="Ask pointed questions to expose the Spy or hide the secret location."
              />
              <FeatureCard
                step="4"
                title="Win"
                description="Vote correctly to catch the Spy, or guess the location if you are the Spy!"
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
