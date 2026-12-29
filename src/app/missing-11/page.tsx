'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, Lightbulb, Eye, Share2, CheckCircle2 } from 'lucide-react';

interface PitchPlayer {
  id: number;
  number: number;
  name: string;
  captain?: boolean;
  goals?: number;
}

type PitchSlot = PitchPlayer | '';

interface Missing11Data {
  id: number;
  gameData: {
    score: string;
    team: string;
    primaryColour: string;
    secondaryColour: string;
    homeOrAway: string;
    opponent: string;
    date: string;
    competition: string;
    players: PitchSlot[][];
  };
}

function normalize(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '');
}

export default function Missing11Page() {
  const [game, setGame] = useState<Missing11Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guessedIds, setGuessedIds] = useState<Set<number>>(new Set());
  const [revealedIds, setRevealedIds] = useState<Set<number>>(new Set());
  const [hintIds, setHintIds] = useState<Set<number>>(new Set());
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [guess, setGuess] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const loadRandom = async () => {
    setLoading(true);
    setError(null);
    setGuessedIds(new Set());
    setRevealedIds(new Set());
    setHintIds(new Set());
    setSelectedId(null);
    setGuess('');
    setFeedback(null);
    setCopied(false);

    try {
      const r = await fetch('/api/missing-11/random');
      if (!r.ok) throw new Error('No se pudo cargar el partido');
      const d: Missing11Data = await r.json();
      setGame(d);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRandom();
  }, []);

  const allPlayers = useMemo(() => {
    if (!game) return [] as PitchPlayer[];
    const list: PitchPlayer[] = [];
    for (const row of game.gameData.players) {
      for (const slot of row) {
        if (slot && typeof slot === 'object') {
          list.push(slot);
        }
      }
    }
    return list;
  }, [game]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalize(guess);
    if (!clean || !game) return;

    // Match selected player first, or any unguessed player matching the surname
    const candidates = selectedId
      ? allPlayers.filter((p) => p.id === selectedId)
      : allPlayers.filter((p) => !guessedIds.has(p.id) && !revealedIds.has(p.id));

    const match = candidates.find((p) => {
      const target = normalize(p.name);
      return target === clean || target.split(' ').some((part) => part.length >= 3 && part === clean);
    });

    if (match) {
      const next = new Set(guessedIds);
      next.add(match.id);
      setGuessedIds(next);
      setFeedback({ ok: true, text: `¡Correcto! #${match.number} ${match.name}` });
      setGuess('');
      setSelectedId(null);
      return;
    }

    // If user didn't match the selected slot, check if it matches another unguessed player
    if (selectedId) {
      const other = allPlayers.find((p) => {
        if (guessedIds.has(p.id) || revealedIds.has(p.id)) return false;
        const target = normalize(p.name);
        return target === clean;
      });
      if (other) {
        const next = new Set(guessedIds);
        next.add(other.id);
        setGuessedIds(next);
        setFeedback({ ok: true, text: `¡Acertaste otro! #${other.number} ${other.name}` });
        setGuess('');
        setSelectedId(null);
        return;
      }
    }

    setFeedback({ ok: false, text: `“${guess}” no coincide. Probá con otro apellido o pedí una pista.` });
  };

  const revealAll = () => {
    setRevealedIds(new Set(allPlayers.filter((p) => !guessedIds.has(p.id)).map((p) => p.id)));
    setSelectedId(null);
  };

  const showHint = () => {
    const target = selectedId
      ? allPlayers.find((p) => p.id === selectedId)
      : allPlayers.find((p) => !guessedIds.has(p.id) && !revealedIds.has(p.id));
    if (!target) return;
    setSelectedId(target.id);
    setHintIds((prev) => new Set(prev).add(target.id));
  };

  const copyResult = async () => {
    if (!game) return;
    const text = `Fulbo Quiz · Missing 11 #${game.id} (${game.gameData.team} ${game.gameData.score} ${game.gameData.opponent}) — ${guessedIds.size}/${allPlayers.length}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const finished = allPlayers.length > 0 && guessedIds.size + revealedIds.size >= allPlayers.length;

  return (
    <div className="min-h-screen bg-black px-4 py-10 text-[#ededed] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex items-center gap-1.5 text-xs text-[#888888] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Missing 11
            </h1>
            <p className="mt-1 text-sm text-[#888888]">
              Completá los 11 titulares de este partido clásico.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-md border border-[#222222] bg-[#0a0a0a] px-3 py-1.5 font-mono text-xs">
              <span className="text-white">{guessedIds.size}</span>
              <span className="text-[#666666]"> / {allPlayers.length || 11}</span>
            </div>
            <button
              type="button"
              onClick={loadRandom}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#222222] bg-[#0a0a0a] px-3 py-1.5 text-xs font-medium text-[#ededed] hover:border-[#444444]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Otro partido
            </button>
          </div>
        </div>

        {loading ? (
          <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-10 text-center text-sm text-[#888888]">
            Cargando once titular...
          </div>
        ) : error || !game ? (
          <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-8 text-center text-sm text-red-400">
            {error || 'No se pudo cargar el partido.'}
          </div>
        ) : (
          <>
            {/* Match header card */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] px-5 py-4">
              <div>
                <div className="font-mono text-[11px] text-[#888888]">
                  {game.gameData.competition} · {game.gameData.date}
                </div>
                <div className="mt-1 flex items-center gap-3 text-lg font-semibold">
                  <span>{game.gameData.team}</span>
                  <span className="rounded border border-[#2a2a2a] bg-black px-2 py-0.5 font-mono text-sm">
                    {game.gameData.score}
                  </span>
                  <span className="text-[#a1a1a1]">{game.gameData.opponent}</span>
                </div>
              </div>
              <span className="rounded border border-[#222222] px-2 py-0.5 font-mono text-[11px] text-[#888888]">
                #{game.id}
              </span>
            </div>

            {/* Pitch */}
            <div className="mb-4 overflow-hidden rounded-lg border border-[#1f1f1f] bg-gradient-to-b from-[#0b1710] via-[#0d1c13] to-[#0a140e] p-4 sm:p-6">
              <div className="space-y-5">
                {game.gameData.players.map((row, rIdx) => {
                  const rowPlayers = row.filter((s): s is PitchPlayer => Boolean(s && typeof s === 'object'));
                  if (rowPlayers.length === 0) return null;

                  return (
                    <div key={`row-${rIdx}`} className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
                      {rowPlayers.map((p) => {
                        const isGuessed = guessedIds.has(p.id);
                        const isRevealed = revealedIds.has(p.id);
                        const isSelected = selectedId === p.id;
                        const hasHint = hintIds.has(p.id);

                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => !isGuessed && !isRevealed && setSelectedId(isSelected ? null : p.id)}
                            className={`group flex w-[84px] flex-col items-center rounded-md border p-2 text-center transition-all sm:w-[98px] ${
                              isGuessed
                                ? 'border-[#22c55e]/50 bg-[#0d1f15]'
                                : isRevealed
                                  ? 'border-[#333333] bg-black/70'
                                  : isSelected
                                    ? 'border-white bg-white/10 ring-1 ring-white/40'
                                    : 'border-white/10 bg-black/40 hover:border-white/30'
                            }`}
                          >
                            <div
                              className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 font-mono text-xs font-bold shadow"
                              style={{
                                backgroundColor: game.gameData.primaryColour || '#111111',
                                borderColor: game.gameData.secondaryColour || '#ededed',
                                color: '#ffffff',
                              }}
                            >
                              {p.number}
                              {p.captain && (
                                <span className="absolute -right-1 -top-1 rounded-full bg-[#f59e0b] px-1 text-[8px] font-black text-black">
                                  C
                                </span>
                              )}
                            </div>

                            <div className="mt-1.5 w-full truncate font-mono text-[10px] font-medium text-[#ededed]">
                              {isGuessed || isRevealed
                                ? p.name
                                : hasHint
                                  ? `${p.name[0]}${'·'.repeat(Math.min(p.name.length - 1, 6))}`
                                  : '??????'}
                            </div>

                            {(p.goals ?? 0) > 0 && (
                              <span className="mt-0.5 font-mono text-[9px] text-[#22c55e]">
                                {p.goals} {p.goals === 1 ? 'gol' : 'goles'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Controls */}
            <div className="rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-4">
              {feedback && (
                <div
                  className={`mb-3 rounded-md border px-3 py-2 text-xs ${
                    feedback.ok
                      ? 'border-[#22c55e]/30 bg-[#0d1f15] text-[#86efac]'
                      : 'border-red-500/30 bg-red-500/10 text-red-300'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  disabled={finished}
                  placeholder={
                    selectedId
                      ? `Apellido del #${allPlayers.find((p) => p.id === selectedId)?.number ?? ''}...`
                      : 'Escribí cualquier apellido del 11 titular...'
                  }
                  className="flex-1 rounded-md border border-[#222222] bg-black px-3.5 py-2.5 text-sm text-[#ededed] placeholder-[#666666] focus:border-[#555555] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={finished || !guess.trim()}
                  className="rounded-md bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-[#e5e5e5] disabled:opacity-40"
                >
                  Enviar
                </button>
              </form>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={showHint}
                    disabled={finished}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#222222] px-3 py-1.5 text-[#a1a1a1] hover:border-[#444444] hover:text-white disabled:opacity-40"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Pista
                  </button>
                  <button
                    type="button"
                    onClick={revealAll}
                    disabled={finished}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#222222] px-3 py-1.5 text-[#a1a1a1] hover:border-[#444444] hover:text-white disabled:opacity-40"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Revelar 11
                  </button>
                </div>

                {finished && (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[#22c55e]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {guessedIds.size}/{allPlayers.length}
                    </span>
                    <button
                      type="button"
                      onClick={copyResult}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2a2a2a] bg-[#111111] px-3 py-1.5 text-white hover:border-[#555555]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      {copied ? 'Copiado' : 'Compartir'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
