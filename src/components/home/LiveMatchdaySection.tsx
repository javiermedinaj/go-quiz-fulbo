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

const TRANSFER_LEAGUES = [
  { id: 'all', label: 'General' },
  { id: 'premier', label: 'Premier' },
  { id: 'laliga', label: 'LaLiga' },
  { id: 'seriea', label: 'Serie A' },
  { id: 'bundesliga', label: 'Bundesliga' },
  { id: 'ligue1', label: 'Ligue 1' },
  { id: 'argentina', label: 'Argentina' },
];

function PromiedosBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#222222] bg-[#0a0a0a] px-2 py-1 text-[11px] font-medium text-[#ededed]">
      <span className="flex h-4 w-4 items-center justify-center rounded-sm bg-[#22c55e] text-[9px] font-bold leading-none text-black">
        P
      </span>
      Promiedos
    </span>
  );
}

export default function LiveMatchdaySection({ compact = false }: { compact?: boolean }) {
  const [leagues, setLeagues] = useState<LiveLeague[]>([]);
  const [transfers, setTransfers] = useState<TransferItem[]>([]);
  const [rumors, setRumors] = useState<TransferItem[]>([]);
  const [transferLeague, setTransferLeague] = useState<string>('all');
  const [transferSourceUrl, setTransferSourceUrl] = useState<string>('https://www.transfermarkt.es/transfers/saisontransfers/statistik/top/plus/0/galerie/0?saison_id=2026');
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loadingTransfers, setLoadingTransfers] = useState(true);
  const [loadingRumors, setLoadingRumors] = useState(true);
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

    fetch('/api/transfers?mode=rumors&league=all')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.transfers) setRumors(d.transfers);
      })
      .finally(() => setLoadingRumors(false));

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingTransfers(true);
    fetch(`/api/transfers?mode=transfers&league=${transferLeague}`)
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
  }, [transferLeague]);

  const visibleLeagues = compact ? leagues.slice(0, 3) : leagues;
  const visibleTransfers = compact ? transfers.slice(0, 6) : transfers.slice(0, 12);
  const visibleRumors = compact ? rumors.slice(0, 5) : rumors.slice(0, 10);

  return (
    <section className="border-b border-[#1f1f1f] bg-black">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12">
        {/* Partidos de hoy */}
        <div className="lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#888888]">
                <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#e11d48]" />
                <span>En vivo {lastUpdate ? `· ${lastUpdate}` : ''}</span>
              </div>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ededed]">
                Partidos de hoy
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadMatches}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#222222] bg-[#0a0a0a] px-2.5 py-1.5 text-xs font-medium text-[#a1a1a1] transition-colors hover:border-[#444444] hover:text-white"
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
            <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-6 text-sm text-[#888888]">
              Cargando agenda desde Promiedos...
            </div>
          ) : visibleLeagues.length === 0 ? (
            <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-6 text-sm text-[#888888]">
              No hay partidos cargados ahora.{' '}
              <a
                href="https://www.promiedos.com.ar/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-[#ededed]"
              >
                Abrir Promiedos
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleLeagues.map((league) => (
                <div key={league.name} className="overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a]">
                  <div className="border-b border-[#1f1f1f] bg-[#0f0f0f] px-4 py-2 font-mono text-[11px] font-medium text-[#a1a1a1]">
                    {league.name}
                  </div>
                  <div className="divide-y divide-[#1a1a1a]">
                    {league.matches.map((m) => {
                      const isLive = m.statusEnum === 2;
                      const kickoff = m.startTime?.split(' ')[1] || m.statusText;

                      return (
                        <div key={m.id} className="p-4">
                          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                            <div className="flex items-center justify-end gap-2.5 text-right">
                              <span className="text-sm font-medium text-[#ededed]">
                                {m.homeShort || m.homeName}
                              </span>
                              <img
                                src={m.homeLogo}
                                alt={m.homeName}
                                className="h-5 w-5 shrink-0 object-contain"
                                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                              />
                            </div>

                            <div className="min-w-[68px] text-center">
                              {m.homeScore !== null && m.awayScore !== null ? (
                                <div className="font-mono tabular-nums text-base font-semibold text-white">
                                  {m.homeScore}–{m.awayScore}
                                </div>
                              ) : (
                                <div className="font-mono tabular-nums text-xs font-medium text-[#ededed]">
                                  {kickoff}
                                </div>
                              )}
                              <div
                                className={`mt-0.5 font-mono text-[10px] ${
                                  isLive ? 'text-[#e11d48]' : 'text-[#666666]'
                                }`}
                              >
                                {isLive ? `EN VIVO ${m.gameTime}` : m.statusText}
                              </div>
                            </div>

                            <div className="flex items-center justify-start gap-2.5 text-left">
                              <img
                                src={m.awayLogo}
                                alt={m.awayName}
                                className="h-5 w-5 shrink-0 object-contain"
                                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                              />
                              <span className="text-sm font-medium text-[#ededed]">
                                {m.awayShort || m.awayName}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#171717] pt-2.5 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1.5 text-[#666666]">
                              {m.round && <span>{m.round}</span>}
                              {m.tvNetworks.slice(0, 3).map((tv) => (
                                <span
                                  key={tv}
                                  className="rounded border border-[#222222] px-1.5 py-0.5 font-mono text-[10px] text-[#a1a1a1]"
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
                                className="inline-flex items-center gap-1 text-[#a1a1a1] transition-colors hover:text-white"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>Resumen ESPN</span>
                              </a>
                              <a
                                href={m.promiedosUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#22c55e] transition-colors hover:text-[#4ade80]"
                              >
                                <span>En vivo en Promiedos</span>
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
            <div className="mt-4">
              <Link
                href="/partidos"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a1a1] transition-colors hover:text-white"
              >
                <span>Ver toda la jornada y mercado</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Mercado de pases / Transfermarkt */}
        <div className="space-y-8 lg:col-span-5">
          {/* Bloque 1: Fichajes confirmados por liga */}
          <div>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] text-[#888888]">
                  Transfermarkt · 2026/27
                </div>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#ededed]">
                  Fichajes por liga
                </h2>
              </div>
              <a
                href={transferSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#888888] transition-colors hover:text-white"
              >
                Fuente ↗
              </a>
            </div>

            <div className="mb-4 flex flex-wrap gap-1.5">
              {TRANSFER_LEAGUES.map((lg) => (
                <button
                  key={lg.id}
                  type="button"
                  onClick={() => setTransferLeague(lg.id)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    transferLeague === lg.id
                      ? 'border-[#444444] bg-[#171717] text-white'
                      : 'border-[#1f1f1f] bg-transparent text-[#888888] hover:border-[#333333] hover:text-[#ededed]'
                  }`}
                >
                  {lg.label}
                </button>
              ))}
            </div>

            {loadingTransfers ? (
              <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-6 text-sm text-[#888888]">
                Cargando fichajes...
              </div>
            ) : visibleTransfers.length === 0 ? (
              <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-6 text-sm text-[#888888]">
                No se encontraron movimientos para esta liga.
              </div>
            ) : (
              <div className="divide-y divide-[#1a1a1a] overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a]">
                {visibleTransfers.map((t, i) => (
                  <a
                    key={`${t.player}-${i}`}
                    href={t.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 transition-colors hover:bg-[#111111]"
                  >
                    {t.photoUrl ? (
                      <img
                        src={t.photoUrl}
                        alt={t.player}
                        className="h-10 w-10 shrink-0 rounded-md border border-[#222222] bg-black object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#222222] bg-black font-mono text-[11px] text-[#888888]">
                        {t.player.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium text-[#ededed]">
                        {t.player}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#888888]">
                        {t.fromClub ? (
                          <>
                            {t.fromLogo && (
                              <img src={t.fromLogo} alt={t.fromClub} className="h-3.5 w-3.5 object-contain" />
                            )}
                            <span className="truncate max-w-[90px]">{t.fromClub}</span>
                            <span className="text-[#555555]">→</span>
                          </>
                        ) : t.position ? (
                          <>
                            <span className="truncate max-w-[90px]">{t.position}</span>
                            <span className="text-[#555555]">→</span>
                          </>
                        ) : null}
                        {t.toLogo && (
                          <img src={t.toLogo} alt={t.toClub} className="h-3.5 w-3.5 object-contain" />
                        )}
                        <span className="truncate max-w-[120px] text-[#a1a1a1]">{t.toClub || '—'}</span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-mono tabular-nums text-xs font-medium text-[#ededed]">{t.fee}</div>
                      {t.age && <div className="font-mono text-[10px] text-[#666666]">{t.age}a</div>}
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Bloque 2: Posibles fichajes (Rumores globales aparte, sin filtros de liga engañosos) */}
          <div>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] text-[#888888]">
                  Global · Sin filtro por liga
                </div>
                <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#ededed]">
                  Posibles fichajes
                </h2>
              </div>
              <a
                href="https://www.transfermarkt.es/geruechte/aktuellegeruechte/statistik"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#888888] transition-colors hover:text-white"
              >
                Rumores ↗
              </a>
            </div>

            {loadingRumors ? (
              <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-5 text-sm text-[#888888]">
                Cargando rumores...
              </div>
            ) : visibleRumors.length === 0 ? (
              <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-5 text-sm text-[#888888]">
                Sin rumores disponibles en este momento.
              </div>
            ) : (
              <div className="divide-y divide-[#1a1a1a] overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a]">
                {visibleRumors.map((t, i) => (
                  <a
                    key={`rumor-${t.player}-${i}`}
                    href={t.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 transition-colors hover:bg-[#111111]"
                  >
                    {t.photoUrl ? (
                      <img
                        src={t.photoUrl}
                        alt={t.player}
                        className="h-9 w-9 shrink-0 rounded-md border border-[#222222] bg-black object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#222222] bg-black font-mono text-[10px] text-[#888888]">
                        {t.player.slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium text-[#ededed]">
                        {t.player}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#888888]">
                        {t.fromLogo && (
                          <img src={t.fromLogo} alt={t.fromClub} className="h-3.5 w-3.5 object-contain" />
                        )}
                        <span className="truncate max-w-[85px]">{t.fromClub || '—'}</span>
                        <span className="text-[#555555]">→</span>
                        {t.toLogo && (
                          <img src={t.toLogo} alt={t.toClub} className="h-3.5 w-3.5 object-contain" />
                        )}
                        <span className="truncate max-w-[100px] text-[#a1a1a1]">{t.toClub || '—'}</span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-mono tabular-nums text-[11px] font-medium text-[#a1a1a1]">{t.fee}</div>
                      {t.age && <div className="font-mono text-[10px] text-[#666666]">{t.age}a</div>}
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
