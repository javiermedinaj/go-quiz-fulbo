import LiveMatchdaySection from '@/components/home/LiveMatchdaySection';

export default function PartidosPage() {
  return (
    <div className="min-h-screen bg-black">
      <div className="border-b border-[#1f1f1f] px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="font-mono text-[11px] text-[#888888]">
            Agenda · Mercado · Resúmenes
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#ededed] sm:text-4xl">
            Jornada de hoy
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#888888]">
            Resultados vía Promiedos, resúmenes de ESPN en YouTube y mercado de pases de Transfermarkt (Top 5 ligas + Argentina).
          </p>
        </div>
      </div>
      <LiveMatchdaySection />
    </div>
  );
}
