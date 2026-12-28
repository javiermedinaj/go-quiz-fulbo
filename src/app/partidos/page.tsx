import LiveMatchdaySection from '@/components/home/LiveMatchdaySection';

export default function PartidosPage() {
  return (
    <div className="min-h-screen bg-[#0c0f0e]">
      <div className="border-b border-[rgba(244,242,236,0.14)] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9a9e99]">
            Agenda · Mercado · Resúmenes
          </div>
          <h1 className="mt-2 font-display text-5xl uppercase tracking-tight text-[#f4f2ec] sm:text-6xl">
            Jornada de hoy
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#b4b8b2]">
            Seguí los partidos en vivo directo en Promiedos, mirá los resúmenes de ESPN en YouTube y repasá los fichajes más importantes de la temporada 2026/27.
          </p>
        </div>
      </div>
      <LiveMatchdaySection />
    </div>
  );
}
