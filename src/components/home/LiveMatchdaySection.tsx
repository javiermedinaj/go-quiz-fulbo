'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Play, RefreshCw, ArrowRight } from 'lucide-react';

interface LiveMatch {
  id: string;
  urlName: string;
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

interface GoalEvent {
  player: string;
  minute: string;
}

interface MatchStat {
  name: string;
  homeValue: string;
  awayValue: string;
  homePercent: number;
  awayPercent: number;
}

interface LineupPlayer {
  number: number;
  name: string;
  shortName: string;
  position: string;
  isCaptain: boolean;
}

interface HighlightInfo {
  loading: boolean;
  embedUrl?: string;
  found?: boolean;
  homeGoals?: GoalEvent[];
  awayGoals?: GoalEvent[];
  stats?: MatchStat[];
  homeLineup?: LineupPlayer[];
  awayLineup?: LineupPlayer[];
}

const BIG_LEAGUE_LINKS = [
  { key: 'premier', label: 'Premier League', href: 'https://www.promiedos.com.ar/league/premier-league/h' },
  { key: 'laliga', label: 'LaLiga', href: 'https://www.promiedos.com.ar/league/laliga/bb' },
  { key: 'seriea', label: 'Serie A', href: 'https://www.promiedos.com.ar/league/serie-a/bh' },
  { key: 'bundesliga', label: 'Bundesliga', href: 'https://www.promiedos.com.ar/league/bundesliga/cf' },
  { key: 'ligue1', label: 'Ligue 1', href: 'https://www.promiedos.com.ar/league/ligue-1/df' },
  { key: 'argentina', label: 'Liga Argentina', href: 'https://www.promiedos.com.ar/league/liga-profesional/hc' },
];

interface StandingRow {
  name: string;
  position: number;
  points: number;
  matches_played: number;
  wins: number;
  draws: number;
  losses: number;
  goal_difference: number;
}

interface ScorerRow {
  name: string;
  team: string;
  goals: number;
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
  const [matchDay, setMatchDay] = useState<'ayer' | 'hoy' | 'manana'>('hoy');
  const [didFallbackCheck, setDidFallbackCheck] = useState(false);
  const [openStatsId, setOpenStatsId] = useState<string | null>(null);
  const [statsTab, setStatsTab] = useState<'stats' | 'lineup'>('stats');
  const [highlightMap, setHighlightMap] = useState<Record<string, HighlightInfo>>({});
  const [lastUpdate, setLastUpdate] = useState<string>('');
  const [selectedLeague, setSelectedLeague] = useState<string | null>(null);
  const [leagueView, setLeagueView] = useState<'fixture' | 'table' | 'scorers'>('fixture');
  const [leagueFixture, setLeagueFixture] = useState<{
    round: string;
    roundKey: string;
    rounds: { key: string; name: string; selected: boolean }[];
    matches: LiveMatch[];
  } | null>(null);
  const [loadingRound, setLoadingRound] = useState(false);

  const changeLeagueRound = async (roundKey: string) => {
    if (!selectedLeague || !roundKey) return;
    setLoadingRound(true);
    try {
      const fRes = await fetch(`/api/matches/league/${selectedLeague}?round=${encodeURIComponent(roundKey)}`);
      const fData = fRes.ok ? await fRes.json() : null;
      if (fData) {
        setLeagueFixture((prev) => ({
          round: fData.round || '',
          roundKey: fData.roundKey || roundKey,
          rounds: prev?.rounds || fData.rounds || [],
          matches: fData.matches || [],
        }));
        (fData.matches || [])
          .filter((m: LiveMatch) => m.statusEnum === 3)
          .slice(0, 8)
          .forEach((m: LiveMatch) => fetchMatchDetails(m));
      }
    } finally {
      setLoadingRound(false);
    }
  };
  const [standings, setStandings] = useState<StandingRow[]>([]);
  const [scorers, setScorers] = useState<ScorerRow[]>([]);
  const [loadingLeague, setLoadingLeague] = useState(false);

  const openLeagueInApp = async (key: string) => {
    if (selectedLeague === key) {
      setSelectedLeague(null);
      return;
    }
    setSelectedLeague(key);
    setLeagueView('fixture');
    setLoadingLeague(true);
    try {
      const [fRes, tRes, sRes] = await Promise.all([
        fetch(`/api/matches/league/${key}`),
        fetch(`/api/stats/${key}/anual`),
        fetch(`/api/stats/${key}/goalscorer?limit=12`),
      ]);
      const fData = fRes.ok ? await fRes.json() : null;
      const tData = tRes.ok ? await tRes.json() : null;
      const sData = sRes.ok ? await sRes.json() : null;
      setLeagueFixture(
        fData
          ? {
              round: fData.round || '',
              roundKey: fData.roundKey || '',
              rounds: fData.rounds || [],
              matches: fData.matches || [],
            }
          : null
      );
      setStandings(tData?.table || []);
      setScorers(sData?.scorers || []);
      // Preload goals & video for any finished match in the league round
      (fData?.matches || [])
        .filter((m: LiveMatch) => m.statusEnum === 3)
        .slice(0, 6)
        .forEach((m: LiveMatch) => fetchMatchDetails(m));
    } finally {
      setLoadingLeague(false);
    }
  };

  const fetchMatchDetails = (m: LiveMatch) => {
    setHighlightMap((prev) => {
      if (prev[m.id]) return prev;
      return { ...prev, [m.id]: { loading: true } };
    });
    fetch(`/api/matches/highlight?slug=${encodeURIComponent(m.urlName)}&id=${encodeURIComponent(m.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setHighlightMap((prev) => ({
          ...prev,
          [m.id]: {
            loading: false,
            found: Boolean(d?.found),
            embedUrl: d?.embedUrl,
            homeGoals: d?.homeGoals || [],
            awayGoals: d?.awayGoals || [],
            stats: d?.stats || [],
            homeLineup: d?.homeLineup || [],
            awayLineup: d?.awayLineup || [],
          },
        }));
      })
      .catch(() => {
        setHighlightMap((prev) => ({
          ...prev,
          [m.id]: { loading: false, found: false, homeGoals: [], awayGoals: [], stats: [], homeLineup: [], awayLineup: [] },
        }));
      });
  };

  const loadMatches = async (day = matchDay, allowFallback = false) => {
    setLoadingMatches(true);
    try {
      const r = await fetch(`/api/matches/today?day=${day}`);
      if (r.ok) {
        const d = await r.json();
        const loadedLeagues: LiveLeague[] = d.leagues || [];

        // Only auto-fallback ONCE on initial mount if Hoy is genuinely empty (never hijack user clicks).
        if (allowFallback && !didFallbackCheck && loadedLeagues.length === 0) {
          setDidFallbackCheck(true);
          for (const fallbackDay of ['ayer', 'manana'] as const) {
            if (fallbackDay === day) continue;
            const fr = await fetch(`/api/matches/today?day=${fallbackDay}`);
            if (!fr.ok) continue;
            const fd = await fr.json();
            if ((fd.leagues || []).length > 0) {
              setMatchDay(fallbackDay);
              setLeagues(fd.leagues);
              setLastUpdate(new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }));
              return;
            }
          }
        }
        if (allowFallback && !didFallbackCheck) setDidFallbackCheck(true);

        setLeagues(loadedLeagues);
        setLastUpdate(new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }));
        // Auto-fetch goals, stats, lineups & video embed for finished/live matches
        const interesting = loadedLeagues
          .flatMap((lg) => lg.matches)
          .filter((m) => m.statusEnum === 3 || m.statusEnum === 2)
          .slice(0, compact ? 3 : 8);
        interesting.forEach((m) => fetchMatchDetails(m));
      }
    } finally {
      setLoadingMatches(false);
    }
  };

  useEffect(() => {
    loadMatches(matchDay, !didFallbackCheck && matchDay === 'hoy');
    if (matchDay === 'hoy') {
      const interval = setInterval(() => loadMatches('hoy', false), 60_000);
      return () => clearInterval(interval);
    }
  }, [matchDay]);

  useEffect(() => {
    fetch('/api/transfers?mode=rumors&league=all')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.transfers) setRumors(d.transfers);
      })
      .finally(() => setLoadingRumors(false));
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
              <div className="inline-flex rounded-md border border-[#1f1f1f] bg-[#0a0a0a] p-0.5">
                <button
                  type="button"
                  onClick={() => setMatchDay('ayer')}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    matchDay === 'ayer' ? 'bg-[#1f1f1f] text-white' : 'text-[#888888] hover:text-[#ededed]'
                  }`}
                >
                  Ayer
                </button>
                <button
                  type="button"
                  onClick={() => setMatchDay('hoy')}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    matchDay === 'hoy' ? 'bg-[#1f1f1f] text-white' : 'text-[#888888] hover:text-[#ededed]'
                  }`}
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => setMatchDay('manana')}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    matchDay === 'manana' ? 'bg-[#1f1f1f] text-white' : 'text-[#888888] hover:text-[#ededed]'
                  }`}
                >
                  Mañana
                </button>
              </div>
              <button
                type="button"
                onClick={() => loadMatches(matchDay)}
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

          {/* Acceso in-app a tablas y goleadores de las 5 grandes ligas + Argentina */}
          <div className="mb-4 flex flex-wrap gap-1.5">
            {BIG_LEAGUE_LINKS.map((lg) => {
              const active = selectedLeague === lg.key;
              return (
                <button
                  key={lg.key}
                  type="button"
                  onClick={() => openLeagueInApp(lg.key)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#444444] bg-[#171717] text-white'
                      : 'border-[#1f1f1f] bg-[#0a0a0a] text-[#888888] hover:border-[#3a3a3a] hover:text-white'
                  }`}
                >
                  {lg.label}
                </button>
              );
            })}
          </div>

          {selectedLeague && (
            <div className="mb-5 overflow-hidden rounded-lg border border-[#1f1f1f] bg-[#0a0a0a]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f1f1f] bg-[#0f0f0f] px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#ededed]">
                    {BIG_LEAGUE_LINKS.find((l) => l.key === selectedLeague)?.label}
                    {leagueFixture?.round && leagueView === 'fixture' ? ` · ${leagueFixture.round}` : ''}
                  </span>
                  <div className="inline-flex rounded border border-[#222222] bg-black p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setLeagueView('fixture')}
                      className={`rounded px-2 py-0.5 ${leagueView === 'fixture' ? 'bg-[#1f1f1f] text-white' : 'text-[#888888]'}`}
                    >
                      Partidos
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeagueView('table')}
                      className={`rounded px-2 py-0.5 ${leagueView === 'table' ? 'bg-[#1f1f1f] text-white' : 'text-[#888888]'}`}
                    >
                      Tabla
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeagueView('scorers')}
                      className={`rounded px-2 py-0.5 ${leagueView === 'scorers' ? 'bg-[#1f1f1f] text-white' : 'text-[#888888]'}`}
                    >
                      Goleadores
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLeague(null)}
                  className="text-[11px] text-[#888888] hover:text-white"
                >
                  Cerrar ✕
                </button>
              </div>

              {loadingLeague ? (
                <div className="p-5 text-xs text-[#888888]">Cargando partidos, tabla y goleadores...</div>
              ) : leagueView === 'fixture' ? (
                <>
                  {leagueFixture && leagueFixture.rounds.length > 0 && (
                    <div className="flex items-center justify-between gap-2 border-b border-[#1a1a1a] bg-[#080808] px-4 py-2">
                      {(() => {
                        const idx = leagueFixture.rounds.findIndex((r) => r.key === leagueFixture.roundKey);
                        const prev = idx > 0 ? leagueFixture.rounds[idx - 1] : null;
                        const next = idx >= 0 && idx < leagueFixture.rounds.length - 1 ? leagueFixture.rounds[idx + 1] : null;
                        return (
                          <>
                            <button
                              type="button"
                              disabled={!prev || loadingRound}
                              onClick={() => prev && changeLeagueRound(prev.key)}
                              className="rounded border border-[#222222] px-2.5 py-1 text-[11px] font-medium text-[#a1a1a1] hover:border-[#444444] hover:text-white disabled:opacity-30"
                            >
                              ← Anterior
                            </button>
                            <select
                              value={leagueFixture.roundKey}
                              onChange={(e) => changeLeagueRound(e.target.value)}
                              disabled={loadingRound}
                              className="rounded border border-[#222222] bg-[#111111] px-2.5 py-1 text-xs font-medium text-[#ededed] focus:border-[#444444] focus:outline-none"
                            >
                              {leagueFixture.rounds.map((r) => (
                                <option key={r.key} value={r.key}>
                                  {r.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!next || loadingRound}
                              onClick={() => next && changeLeagueRound(next.key)}
                              className="rounded border border-[#222222] px-2.5 py-1 text-[11px] font-medium text-[#a1a1a1] hover:border-[#444444] hover:text-white disabled:opacity-30"
                            >
                              Siguiente →
                            </button>
                          </>
                        );
                      })()}
                    </div>
                  )}
                  {loadingRound ? (
                    <div className="p-5 text-xs text-[#888888]">Cargando fecha...</div>
                  ) : !leagueFixture || leagueFixture.matches.length === 0 ? (
                    <div className="p-5 text-xs text-[#888888]">
                      No hay partidos publicados para esta fecha.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#1a1a1a]">
                      {leagueFixture.matches.map((m) => (
                        <div key={m.id} className="p-4">
                          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                            <div className="flex items-center justify-end gap-2.5 text-right">
                              <span className="text-sm font-medium text-[#ededed]">{m.homeShort || m.homeName}</span>
                              <img
                                src={m.homeLogo}
                                alt={m.homeName}
                                className="h-5 w-5 shrink-0 object-contain"
                                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                              />
                            </div>
                            <div className="min-w-[82px] text-center">
                              {m.homeScore !== null && m.awayScore !== null ? (
                                <div className="font-mono tabular-nums text-base font-semibold text-white">
                                  {m.homeScore}–{m.awayScore}
                                </div>
                              ) : (
                                <div className="font-mono tabular-nums text-[11px] font-medium text-[#ededed]">
                                  {m.startTime || m.statusText}
                                </div>
                              )}
                              <div className={`mt-0.5 font-mono text-[10px] ${m.statusEnum === 2 ? 'text-[#e11d48]' : 'text-[#666666]'}`}>
                                {m.statusEnum === 2 ? `EN VIVO ${m.gameTime}` : m.statusText}
                              </div>
                            </div>
                            <div className="flex items-center justify-start gap-2.5 text-left">
                              <img
                                src={m.awayLogo}
                                alt={m.awayName}
                                className="h-5 w-5 shrink-0 object-contain"
                                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                              />
                              <span className="text-sm font-medium text-[#ededed]">{m.awayShort || m.awayName}</span>
                            </div>
                          </div>

                          {m.statusEnum === 3 && highlightMap[m.id] && !highlightMap[m.id].loading && (
                            ((highlightMap[m.id].homeGoals?.length ?? 0) > 0 || (highlightMap[m.id].awayGoals?.length ?? 0) > 0) && (
                              <div className="mt-2.5 grid grid-cols-2 gap-3 rounded-md border border-[#1a1a1a] bg-[#070707] px-3 py-2 text-[11px]">
                                <div className="space-y-0.5 text-right text-[#a1a1a1]">
                                  {highlightMap[m.id].homeGoals?.map((g, gi) => (
                                    <div key={`lhg-${gi}`}>
                                      <span className="text-[#ededed]">{g.player}</span>{' '}
                                      <span className="font-mono text-[#666666]">{g.minute}</span>
                                    </div>
                                  ))}
                                </div>
                                <div className="space-y-0.5 border-l border-[#1f1f1f] pl-3 text-left text-[#a1a1a1]">
                                  {highlightMap[m.id].awayGoals?.map((g, gi) => (
                                    <div key={`lag-${gi}`}>
                                      <span className="text-[#ededed]">{g.player}</span>{' '}
                                      <span className="font-mono text-[#666666]">{g.minute}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )
                          )}

                          {m.statusEnum === 3 && highlightMap[m.id]?.found && highlightMap[m.id]?.embedUrl ? (
                            <div className="mt-3 overflow-hidden rounded-md border border-[#222222] bg-black">
                              <iframe
                                src={highlightMap[m.id].embedUrl}
                                title={`Resumen ${m.homeName} vs ${m.awayName}`}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="h-[220px] w-full sm:h-[300px]"
                              />
                            </div>
                          ) : m.statusEnum === 3 && highlightMap[m.id] && !highlightMap[m.id].loading ? (
                            <div className="mt-2.5 flex flex-wrap items-center justify-end gap-3 text-[11px]">
                              <a
                                href={m.highlightsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#a1a1a1] transition-colors hover:text-white"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>Buscar resumen en YouTube ↗</span>
                              </a>
                              <a
                                href={m.promiedosUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#22c55e] transition-colors hover:text-[#4ade80]"
                              >
                                <span>Ficha en Promiedos</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : leagueView === 'table' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#1a1a1a] font-mono text-[10px] uppercase text-[#666666]">
                      <tr>
                        <th className="py-2 pl-4 pr-2">#</th>
                        <th className="py-2 pr-3">Equipo</th>
                        <th className="py-2 px-2 text-center">PJ</th>
                        <th className="py-2 px-2 text-center">G</th>
                        <th className="py-2 px-2 text-center">E</th>
                        <th className="py-2 px-2 text-center">P</th>
                        <th className="py-2 px-2 text-center">DG</th>
                        <th className="py-2 pl-2 pr-4 text-right text-[#ededed]">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#151515]">
                      {standings.map((t) => (
                        <tr key={t.name} className="hover:bg-[#111111]">
                          <td className="py-2 pl-4 pr-2 font-mono tabular-nums text-[#666666]">{t.position}</td>
                          <td className="py-2 pr-3 font-medium text-[#ededed]">{t.name}</td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-[#888888]">{t.matches_played}</td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-[#888888]">{t.wins}</td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-[#888888]">{t.draws}</td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-[#888888]">{t.losses}</td>
                          <td className="py-2 px-2 text-center font-mono tabular-nums text-[#888888]">
                            {t.goal_difference > 0 ? `+${t.goal_difference}` : t.goal_difference}
                          </td>
                          <td className="py-2 pl-2 pr-4 text-right font-mono tabular-nums font-semibold text-white">
                            {t.points}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="divide-y divide-[#151515]">
                  {scorers.map((s, idx) => (
                    <div key={`${s.name}-${idx}`} className="flex items-center justify-between px-4 py-2.5 text-xs hover:bg-[#111111]">
                      <div className="flex items-center gap-3">
                        <span className="w-4 font-mono tabular-nums text-[#666666]">{idx + 1}</span>
                        <div>
                          <div className="font-medium text-[#ededed]">{s.name}</div>
                          <div className="text-[11px] text-[#666666]">{s.team}</div>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-white">{s.goals} goles</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!selectedLeague && (loadingMatches && leagues.length === 0 ? (
            <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-6 text-sm text-[#888888]">
              Cargando agenda desde Promiedos...
            </div>
          ) : visibleLeagues.length === 0 ? (
            <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-6 text-sm text-[#888888]">
              <p>No hay partidos cargados para {matchDay === 'ayer' ? 'ayer' : matchDay === 'manana' ? 'mañana' : 'hoy'}.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(['ayer', 'hoy', 'manana'] as const)
                  .filter((d) => d !== matchDay)
                  .map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setMatchDay(d)}
                      className="rounded-md border border-[#2a2a2a] bg-[#111111] px-3 py-1.5 text-xs font-medium text-[#ededed] hover:border-[#444444]"
                    >
                      Ver partidos de {d === 'manana' ? 'mañana' : d}
                    </button>
                  ))}
              </div>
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
                              {(m.statusEnum === 3 || m.statusEnum === 2) &&
                                ((highlightMap[m.id]?.stats?.length ?? 0) > 0 || (highlightMap[m.id]?.homeLineup?.length ?? 0) > 0) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (openStatsId === m.id) {
                                        setOpenStatsId(null);
                                      } else {
                                        setOpenStatsId(m.id);
                                        setStatsTab((highlightMap[m.id]?.stats?.length ?? 0) > 0 ? 'stats' : 'lineup');
                                      }
                                    }}
                                    className="font-medium text-[#a1a1a1] transition-colors hover:text-white"
                                  >
                                    {openStatsId === m.id ? 'Ocultar stats' : 'Stats y formación'}
                                  </button>
                                )}
                              {m.statusEnum === 3 && !highlightMap[m.id] && (
                                <button
                                  type="button"
                                  onClick={() => fetchMatchDetails(m)}
                                  className="inline-flex items-center gap-1 font-medium text-[#ededed] transition-colors hover:text-[#e11d48]"
                                >
                                  <Play className="h-3 w-3 fill-current" />
                                  <span>Cargar resumen y goles</span>
                                </button>
                              )}
                              <a
                                href={m.promiedosUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#22c55e] transition-colors hover:text-[#4ade80]"
                              >
                                <span>{m.statusEnum === 3 ? 'Ficha en Promiedos' : 'En vivo en Promiedos'}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>

                          {/* Panel inline de Estadísticas y Formación */}
                          {openStatsId === m.id && highlightMap[m.id] && (
                            <div className="mt-2.5 overflow-hidden rounded-md border border-[#222222] bg-[#070707]">
                              <div className="flex items-center gap-1 border-b border-[#1a1a1a] bg-[#0d0d0d] px-3 py-1.5 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => setStatsTab('stats')}
                                  className={`rounded px-2 py-0.5 font-medium ${statsTab === 'stats' ? 'bg-[#1f1f1f] text-white' : 'text-[#888888]'}`}
                                >
                                  Estadísticas
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setStatsTab('lineup')}
                                  className={`rounded px-2 py-0.5 font-medium ${statsTab === 'lineup' ? 'bg-[#1f1f1f] text-white' : 'text-[#888888]'}`}
                                >
                                  Alineaciones
                                </button>
                              </div>

                              {statsTab === 'stats' ? (
                                <div className="space-y-2.5 p-3 text-[11px]">
                                  {(highlightMap[m.id].stats || []).length === 0 ? (
                                    <div className="text-center text-[#666666]">Sin estadísticas disponibles.</div>
                                  ) : (
                                    highlightMap[m.id].stats!.slice(0, 8).map((st) => (
                                      <div key={st.name}>
                                        <div className="mb-1 flex items-center justify-between font-mono tabular-nums">
                                          <span className="text-[#ededed]">{st.homeValue}</span>
                                          <span className="font-sans text-[#888888]">{st.name}</span>
                                          <span className="text-[#ededed]">{st.awayValue}</span>
                                        </div>
                                        <div className="flex h-1 overflow-hidden rounded-full bg-[#1a1a1a]">
                                          <div
                                            className="h-full bg-[#ededed]"
                                            style={{ width: `${Math.round(st.homePercent * 100)}%` }}
                                          />
                                          <div
                                            className="h-full bg-[#22c55e]"
                                            style={{ width: `${Math.round(st.awayPercent * 100)}%` }}
                                          />
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              ) : (
                                <div className="grid grid-cols-2 gap-3 p-3 text-[11px]">
                                  <div className="space-y-1">
                                    <div className="mb-1.5 font-mono text-[10px] uppercase text-[#666666]">{m.homeShort || m.homeName}</div>
                                    {(highlightMap[m.id].homeLineup || []).map((p) => (
                                      <div key={`hl-${p.number}-${p.name}`} className="flex items-center gap-1.5 text-[#d4d4d4]">
                                        <span className="w-5 font-mono tabular-nums text-[#666666]">{p.number}</span>
                                        <span className="truncate">{p.shortName || p.name}</span>
                                        {p.isCaptain && <span className="font-mono text-[9px] text-[#f59e0b]">C</span>}
                                      </div>
                                    ))}
                                  </div>
                                  <div className="space-y-1 border-l border-[#1a1a1a] pl-3">
                                    <div className="mb-1.5 font-mono text-[10px] uppercase text-[#666666]">{m.awayShort || m.awayName}</div>
                                    {(highlightMap[m.id].awayLineup || []).map((p) => (
                                      <div key={`al-${p.number}-${p.name}`} className="flex items-center gap-1.5 text-[#d4d4d4]">
                                        <span className="w-5 font-mono tabular-nums text-[#666666]">{p.number}</span>
                                        <span className="truncate">{p.shortName || p.name}</span>
                                        {p.isCaptain && <span className="font-mono text-[9px] text-[#f59e0b]">C</span>}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Goles siempre visibles para partidos finalizados */}
                          {m.statusEnum === 3 && highlightMap[m.id] && !highlightMap[m.id].loading && (
                            ((highlightMap[m.id].homeGoals?.length ?? 0) > 0 || (highlightMap[m.id].awayGoals?.length ?? 0) > 0) && (
                              <div className="mt-2.5 grid grid-cols-2 gap-3 rounded-md border border-[#1a1a1a] bg-[#070707] px-3 py-2 text-[11px]">
                                <div className="space-y-0.5 text-right text-[#a1a1a1]">
                                  {highlightMap[m.id].homeGoals?.map((g, gi) => (
                                    <div key={`hg-${gi}`}>
                                      <span className="text-[#ededed]">{g.player}</span>{' '}
                                      <span className="font-mono text-[#666666]">{g.minute}</span>
                                    </div>
                                  ))}
                                </div>
                                <div className="space-y-0.5 border-l border-[#1f1f1f] pl-3 text-left text-[#a1a1a1]">
                                  {highlightMap[m.id].awayGoals?.map((g, gi) => (
                                    <div key={`ag-${gi}`}>
                                      <span className="text-[#ededed]">{g.player}</span>{' '}
                                      <span className="font-mono text-[#666666]">{g.minute}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )
                          )}

                          {/* Resumen YouTube embebido siempre visible (16:9 real, sin recorte) */}
                          {m.statusEnum === 3 && highlightMap[m.id]?.found && highlightMap[m.id]?.embedUrl ? (
                            <div className="mt-3 overflow-hidden rounded-md border border-[#222222] bg-black">
                              <iframe
                                src={highlightMap[m.id].embedUrl}
                                title={`Resumen ${m.homeName} vs ${m.awayName}`}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="h-[220px] w-full sm:h-[300px]"
                              />
                            </div>
                          ) : m.statusEnum === 3 && highlightMap[m.id] && !highlightMap[m.id].loading ? (
                            <div className="mt-2.5 flex flex-wrap items-center justify-end gap-3 text-[11px]">
                              <a
                                href={m.highlightsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#a1a1a1] transition-colors hover:text-white"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>Buscar resumen en YouTube ↗</span>
                              </a>
                              <a
                                href={m.promiedosUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#22c55e] transition-colors hover:text-[#4ade80]"
                              >
                                <span>Ficha en Promiedos</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ))}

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
