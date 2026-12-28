import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const HeroSection = () => {
  return (
    <section className="border-b border-[rgba(244,242,236,0.14)] bg-[#0c0f0e]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12">
        {/* Left editorial column */}
        <div className="flex flex-col justify-between px-4 py-12 sm:px-6 lg:col-span-7 lg:border-r lg:border-[rgba(244,242,236,0.14)] lg:px-8 lg:py-16">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#9a9e99]">
              <span className="live-dot h-2 w-2 rounded-full bg-[#e11d48]" />
              <span>Edición Matchday — Juegos, resultados y mercado</span>
            </div>

            <h1 className="mt-5 font-display text-6xl uppercase leading-[0.94] tracking-tight text-[#f4f2ec] sm:text-7xl lg:text-[5.5rem]">
              ¿Cuánto sabés de la pelota?
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#b4b8b2]">
              Seis juegos de fútbol con datos reales de las 5 grandes ligas, partidos de hoy vía Promiedos, resúmenes de ESPN y mercado de pases de Transfermarkt.
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              href="/bingo-game"
              className="inline-flex items-center gap-2.5 bg-[#f4f2ec] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-[#0c0f0e] transition-colors hover:bg-[#22c55e]"
            >
              <span>Jugar Bingo</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/partidos"
              className="inline-flex items-center gap-2.5 border border-[rgba(244,242,236,0.28)] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-[#f4f2ec] transition-colors hover:border-[#f4f2ec] hover:bg-white/5"
            >
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#e11d48]" />
              <span>Partidos de hoy</span>
            </Link>
          </div>
        </div>

        {/* Right framed photograph column */}
        <div className="relative min-h-[280px] border-t border-[rgba(244,242,236,0.14)] lg:col-span-5 lg:min-h-full lg:border-t-0">
          <img
            src="/pele.png"
            alt="Fútbol clásico"
            className="h-full w-full object-cover object-center grayscale-[20%] contrast-[1.08]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0f0e] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0c0f0e]/40 lg:via-transparent lg:to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between border border-[rgba(244,242,236,0.22)] bg-[#0c0f0e]/90 px-3.5 py-2 text-[11px] uppercase tracking-wider text-[#f4f2ec]">
            <span>6 modos activos</span>
            <span className="tabular-nums text-[#22c55e]">Go + Next.js</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
