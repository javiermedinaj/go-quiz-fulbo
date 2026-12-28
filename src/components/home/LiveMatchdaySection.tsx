'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Play, RefreshCw, ArrowRight } from 'lucide-react';

interface LiveMatch {
  id: string;
  round: string;
  homeName: string;
  homeShort: string;
  homeLogo: string;
  awayName: string;
  awayShort: string;
  awayLogo: string;
  homeScore: number | null;
  awayScore: number | null;
  statusEnum: number;
  statusText: string;
  startTime: string;
  gameTime: string;
  tvNetworks: string[];
  promiedosUrl: string;
  highlightsUrl: string;
}

interface LiveLeague {
  name: string;
  matches: LiveMatch[];
}

interface TransferItem {
  player: string;
  photoUrl: string;
  profileUrl: string;
  position: string;
  age: string;
  fromClub: string;
  fromLogo: string;
  toClub: string;
  toLogo: string;
  fee: string;
}

function PromiedosBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 border border-[#22c55e]/50 bg-[#112418] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#86efac]">
      <span className="flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-[#22c55e] text-[9px] font-black leading-none text-[#07130b]">
        P
      </span>
      Promiedos
    </span>
  );
}

const TRANSFER_LEAGUES = [
  { id: 'all', label: 'General' },
  { id: 'premier', label: 'Premier' },
  { id: 'laliga', label: 'LaLiga' },
  { id: 'seriea', label: 'Serie A' },
  { id: 'bundesliga', label: 'Bundesliga' },
  { id: 'ligue1', label: 'Ligue 1' },
  { id: 'argentina', label: 'Argentina' },
];

export default function LiveMatchdaySection({ compact = false }: { compact?: boolean }) {
  const [leagues, setLeagues] = useState<LiveLeague[]>([]);
  const [transfers, setTransfers] = useState<TransferItem[]>([]);
  const [transferMode, setTransferMode] = useState<'transfers' | 'rumors'>('transfers');
  const [transferLeague, setTransferLeague] = useState<string>('all');
  const [transferSourceUrl, setTransferSourceUrl] = useState<string>('https://www.transfermarkt.es/transfers/saisontransfers/statistik/top/plus/0/galerie/0?saison_id=2026');
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loadingTransfers, setLoadingTransfers] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<string>('');

  const loadMatches = async () => {
    setLoadingMatches(true);
    try {
      const r = await fetch('/api/matches/today');
      if (r.ok) {
        const d = await r.json();
        setLeagues(d.leagues || []);
        setLastUpdate(new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }));
      }
    } finally {
      setLoadingMatches(false);
    }
  };

  useEffect(() => {
    loadMatches();
    const interval = setInterval(loadMatches, 60_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingTransfers(true);
    fetch(`/api/transfers?mode=${transferMode}&league=${transferLeague}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        setTransfers(d?.transfers || []);
        if (d?.sourceUrl) setTransferSourceUrl(d.sourceUrl);
      })
      .finally(() => {
        if (active) setLoadingTransfers(false);
      });
    return () => {
      active = false;
    };
  }, [transferMode, transferLeague]);

  const visibleLeagues = compact ? leagues.slice(0, 3) : leagues;
  const visibleTransfers = compact ? transfers.slice(0, 6) : transfers.slice(0, 15);

  return (
    <section className="border-b border-[rgba(244,242,236,0.14)] bg-[#0c0f0e]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12">
        {/* Partidos de hoy */}
        <div className="px-4 py-12 sm:px-6 lg:col-span-7 lg:border-r lg:border-[rgba(244,242,236,0.14)] lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[rgba(244,242,236,0.18)] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="live-dot h-2 w-2 rounded-full bg-[#e11d48]" />
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a9e99]">
                  En tiempo real {lastUpdate ? `· Act. ${lastUpdate}` : ''}
                </span>
              </div>
              <h2 className="mt-1 font-display text-3xl uppercase text-[#f4f2ec] sm:text-4xl">
                Partidos de hoy
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={loadMatches}
                className="inline-flex items-center gap-1.5 border border-[rgba(244,242,236,0.18)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#f4f2ec] transition-colors hover:bg-white/5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingMatches ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
              <a
                href="https://www.promiedos.com.ar/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex"
              >
                <PromiedosBadge />
              </a>
            </div>
          </div>

          {loadingMatches && leagues.length === 0 ? (
            <div className="py-10 text-sm text-[#9a9e99]">Cargando agenda de hoy desde Promiedos...</div>
          ) : visibleLeagues.length === 0 ? (
            <div className="border border-[rgba(244,242,236,0.12)] bg-[#131816] p-6 text-sm text-[#9a9e99]">
              No hay partidos cargados en la portada de Promiedos en este momento.{' '}
              <a
                href="https://www.promiedos.com.ar/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-[#f4f2ec]"
              >
                Abrir Promiedos
              </a>
            </div>
          ) : (
            <div className="space-y-6">
              {visibleLeagues.map((league) => (
                <div key={league.name}>
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#22c55e]">
                    {league.name}
                  </div>
                  <div className="divide-y divide-[rgba(244,242,236,0.1)] border border-[rgba(244,242,236,0.12)] bg-[#131816]">
                    {league.matches.map((m) => {
                      const isLive = m.statusEnum === 2;
                      const kickoff = m.startTime?.split(' ')[1] || m.statusText;

                      return (
                        <div key={m.id} className="p-3.5 sm:p-4">
                          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                            {/* Home */}
                            <div className="flex items-center justify-end gap-2.5 text-right">
                              <span className="text-sm font-semibold text-[#f4f2ec] leading-tight">
                                {m.homeShort || m.homeName}
                              </span>
                              <img
                                src={m.homeLogo}
                                alt={m.homeName}
                                className="h-6 w-6 shrink-0 object-contain"
                                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                              />
                            </div>

                            {/* Score / Time */}
                            <div className="min-w-[74px] text-center">
                              {m.homeScore !== null && m.awayScore !== null ? (
                                <div className="tabular-nums font-display text-xl tracking-wide text-[#f4f2ec]">
                                  {m.homeScore} – {m.awayScore}
                                </div>
                              ) : (
                                <div className="tabular-nums text-xs font-bold uppercase text-[#f4f2ec]">
                                  {kickoff}
                                </div>
                              )}
                              <div
                                className={`mt-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  isLive ? 'text-[#e11d48]' : 'text-[#9a9e99]'
                                }`}
                              >
                                {isLive ? `EN VIVO ${m.gameTime}` : m.statusText}
                              </div>
                            </div>

                            {/* Away */}
                            <div className="flex items-center justify-start gap-2.5 text-left">
                              <img
                                src={m.awayLogo}
                                alt={m.awayName}
                                className="h-6 w-6 shrink-0 object-contain"
                                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                              />
                              <span className="text-sm font-semibold text-[#f4f2ec] leading-tight">
                                {m.awayShort || m.awayName}
                              </span>
                            </div>
                          </div>

                          {/* Meta row: TV + Promiedos link + YouTube ESPN highlights */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(244,242,236,0.07)] pt-2.5 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1.5 text-[#9a9e99]">
                              {m.round && <span>{m.round}</span>}
                              {m.tvNetworks.slice(0, 3).map((tv) => (
                                <span
                                  key={tv}
                                  className="border border-[rgba(244,242,236,0.14)] px-1.5 py-0.5 text-[10px] font-semibold text-[#d1d5cf]"
                                >
                                  {tv}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center gap-3">
                              <a
                                href={m.highlightsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[#f4f2ec] transition-colors hover:text-[#e11d48]"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>Resumen ESPN</span>
                              </a>
                              <a
                                href={m.promiedosUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[#22c55e] transition-colors hover:text-[#86efac]"
                              >
                                <span>Seguir en vivo vía Promiedos</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {compact && (
            <div className="mt-5">
              <Link
                href="/partidos"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f4f2ec] hover:text-[#22c55e]"
              >
                <span>Ver toda la jornada y el mercado</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Mercado de pases / Transfermarkt */}
        <div className="px-4 py-12 sm:px-6 lg:col-span-5 lg:px-8">
          <div className="mb-4 flex items-end justify-between gap-3 border-b border-[rgba(244,242,236,0.18)] pb-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a9e99]">
                Transfermarkt · 2026/27
              </div>
              <h2 className="mt-1 font-display text-3xl uppercase text-[#f4f2ec] sm:text-4xl">
                {transferMode === 'rumors' ? 'Posibles fichajes' : 'Mercado & Fichajes'}
              </h2>
            </div>
            <a
              href={transferSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold uppercase tracking-wider text-[#22c55e] hover:underline"
            >
              Ver más
            </a>
          </div>

          {/* Mode tabs: Fichajes vs Posibles fichajes */}
          <div className="mb-3 grid grid-cols-2 border border-[rgba(244,242,236,0.16)] bg-[#0f1312]">
            <button
              type="button"
              onClick={() => setTransferMode('transfers')}
              className={`py-2 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                transferMode === 'transfers'
                  ? 'bg-[#f4f2ec] text-[#0c0f0e]'
                  : 'text-[#9a9e99] hover:text-[#f4f2ec]'
              }`}
            >
              Fichajes top
            </button>
            <button
              type="button"
              onClick={() => setTransferMode('rumors')}
              className={`py-2 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                transferMode === 'rumors'
                  ? 'bg-[#f4f2ec] text-[#0c0f0e]'
                  : 'text-[#9a9e99] hover:text-[#f4f2ec]'
              }`}
            >
              Posibles fichajes
            </button>
          </div>

          {/* League filters: General, Top 5 + Liga Argentina */}
          <div className="mb-4 flex flex-wrap gap-1.5">
            {TRANSFER_LEAGUES.map((lg) => (
              <button
                key={lg.id}
                type="button"
                onClick={() => setTransferLeague(lg.id)}
                className={`border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  transferLeague === lg.id
                    ? 'border-[#22c55e] bg-[#22c55e]/15 text-[#86efac]'
                    : 'border-[rgba(244,242,236,0.14)] text-[#9a9e99] hover:border-[rgba(244,242,236,0.3)] hover:text-[#f4f2ec]'
                }`}
              >
                {lg.label}
              </button>
            ))}
          </div>

          {loadingTransfers ? (
            <div className="py-10 text-sm text-[#9a9e99]">Cargando {transferMode === 'rumors' ? 'rumores' : 'fichajes'}...</div>
          ) : visibleTransfers.length === 0 ? (
            <div className="border border-[rgba(244,242,236,0.12)] bg-[#131816] p-6 text-sm text-[#9a9e99]">
              No se pudieron cargar los fichajes ahora.
            </div>
          ) : (
            <div className="divide-y divide-[rgba(244,242,236,0.1)] border border-[rgba(244,242,236,0.12)] bg-[#131816]">
              {visibleTransfers.map((t, i) => (
                <a
                  key={`${t.player}-${i}`}
                  href={t.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3.5 p-3 transition-colors hover:bg-[#1a201e]"
                >
                  {t.photoUrl ? (
                    <img
                      src={t.photoUrl}
                      alt={t.player}
                      className="h-11 w-11 shrink-0 border border-[rgba(244,242,236,0.16)] bg-[#0c0f0e] object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[rgba(244,242,236,0.16)] bg-[#0c0f0e] text-xs font-bold text-[#9a9e99]">
                      {t.player.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[#f4f2ec]">
                      {t.player}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#9a9e99]">
                      {t.fromClub ? (
                        <>
                          {t.fromLogo && (
                            <img src={t.fromLogo} alt={t.fromClub} className="h-3.5 w-3.5 object-contain" />
                          )}
                          <span className="truncate max-w-[90px]">{t.fromClub}</span>
                          <span className="text-[#f4f2ec]">→</span>
                        </>
                      ) : t.position ? (
                        <>
                          <span className="truncate max-w-[90px]">{t.position}</span>
                          <span className="text-[#f4f2ec]">→</span>
                        </>
                      ) : null}
                      {t.toLogo && (
                        <img src={t.toLogo} alt={t.toClub} className="h-3.5 w-3.5 object-contain" />
                      )}
                      <span className="truncate max-w-[120px] text-[#d1d5cf]">{t.toClub || '—'}</span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="tabular-nums text-xs font-bold text-[#22c55e]">{t.fee}</div>
                    {t.age && <div className="text-[10px] text-[#9a9e99]">{t.age} años</div>}
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
