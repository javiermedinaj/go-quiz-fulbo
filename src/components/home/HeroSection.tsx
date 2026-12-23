import Link from 'next/link';
import { ArrowRight, Trophy } from 'lucide-react';

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden border-b border-white/10">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/pele.png)' }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#060c09]/95 via-[#07120d]/82 to-[#060a08]/92"
        aria-hidden="true"
      />
      <div className="absolute inset-0 pitch-lines opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="max-w-3xl">
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <Trophy className="h-3.5 w-3.5" />
            <span>Trivias y minijuegos de fútbol</span>
          </div>

          <h1 className="animate-fade-up delay-100 mt-6 font-display text-5xl font-bold leading-[1.03] tracking-tight text-[#eef5f0] sm:text-6xl lg:text-7xl">
            ¿Cuánto sabés de{' '}
            <span className="text-emerald-400">la pelota</span>?
          </h1>

          <p className="animate-fade-up delay-200 mt-6 max-w-xl text-base leading-relaxed text-[#b2c6bb] sm:text-lg">
            Poné a prueba tu memoria futbolera con jugadores, tablas, goleadores y desafíos diarios de las 5 grandes ligas europeas y el fútbol sudamericano.
          </p>

          <div className="animate-fade-up delay-300 mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/bingo-game"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-[#04110b] transition-all duration-200 hover:bg-emerald-400 hover:-translate-y-0.5 shadow-lg shadow-emerald-950/60"
            >
              <span>Jugar Futbol Bingo</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#modos"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-[#eef5f0] backdrop-blur-sm transition-all duration-200 hover:border-white/30 hover:bg-white/10"
            >
              Ver todos los modos
            </a>
          </div>

          <div className="animate-fade-up delay-300 mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-8 text-sm">
            <div>
              <div className="font-display text-2xl font-bold text-[#eef5f0]">6</div>
              <div className="text-[#8ba195]">Modos de juego</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-[#eef5f0]">5 + 3</div>
              <div className="text-[#8ba195]">Ligas europeas y stats</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-emerald-400">Go</div>
              <div className="text-[#8ba195]">API nativa instantánea</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
