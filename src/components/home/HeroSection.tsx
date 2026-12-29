import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const HeroSection = () => {
  return (
    <section className="border-b border-[#1f1f1f] bg-black">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-14 sm:px-6 md:grid-cols-12 md:items-center md:py-20">
        <div className="md:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#222222] bg-[#0a0a0a] px-3 py-1 font-mono text-[11px] text-[#888888]">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#e11d48]" />
            <span>Next.js 16.5 · Go Route Handlers</span>
          </div>

          <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-[#ededed] sm:text-5xl md:text-6xl leading-[1.06]">
            Trivias de fútbol, partidos de hoy y mercado.
          </h1>

          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#888888]">
            Siete juegos con datos de las 5 grandes ligas, resultados vía Promiedos, resúmenes de ESPN y fichajes de Transfermarkt en un solo lugar.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/bingo-game"
              className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-medium text-black transition-colors hover:bg-[#e5e5e5]"
            >
              <span>Jugar ahora</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/partidos"
              className="inline-flex items-center gap-2 rounded-md border border-[#2a2a2a] bg-[#0a0a0a] px-4 py-2.5 text-sm font-medium text-[#ededed] transition-colors hover:border-[#444444] hover:bg-[#111111]"
            >
              Ver partidos de hoy
            </Link>
          </div>
        </div>

        <div className="md:col-span-5">
          <div className="overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a]">
            <img
              src="/pele.png"
              alt="Fútbol clásico"
              className="h-64 w-full object-cover object-center sm:h-72"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
