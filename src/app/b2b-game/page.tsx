'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Trophy,
  Globe,
  Shield,
  UserCheck,
  Sparkles,
  Eye,
  Flag,
} from 'lucide-react';
import { apiConfig } from '@/config/api';

const photoClientCache = new Map<string, string | null>();

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

function PlayerAvatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const [src, setSrc] = useState<string | null>(() => photoClientCache.get(name) ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (photoClientCache.has(name)) {
      setSrc(photoClientCache.get(name) ?? null);
      return;
    }
    let active = true;
    fetch(`${apiConfig.baseUrl}/api/players/photo?name=${encodeURIComponent(name)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const url = data?.url || null;
        photoClientCache.set(name, url);
        if (active) setSrc(url);
      })
      .catch(() => {
        photoClientCache.set(name, null);
      });
    return () => {
      active = false;
    };
  }, [name]);

  const dims = size === 'sm' ? 'h-8 w-8 text-[10px]' : 'h-12 w-12 text-xs sm:h-14 sm:w-14';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={`${dims} shrink-0 rounded-full border border-emerald-400/50 bg-[#0d1612] object-cover object-top shadow-md`}
      />
    );
  }
  return (
    <div
      className={`${dims} shrink-0 flex items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 font-display font-bold text-emerald-200`}
    >
      {getInitials(name)}
    </div>
  );
}

interface B2BCategory {
  id: number;
  displayName: string;
}

interface B2BGameData {
  id: number;
  remit: B2BCategory[][];
}

interface B2BPlayer {
  n: string;
  v: number[];
}

interface CellState {
  player: B2BPlayer | null;
  status: 'empty' | 'correct' | 'wrong';
}

interface CategoryVisual {
  label: string;
  sublabel: string;
  short?: string;
  bg: string;
  border: string;
  text: string;
  kind: 'club' | 'country' | 'trophy' | 'league' | 'person' | 'trait';
  flag?: string;
  iso2?: string;
}

const CLUB_META: Record<string, { name: string; bg: string; border: string; text: string }> = {
  BAR: { name: 'Barcelona', bg: 'from-[#a50044]/40 to-[#004d98]/40', border: 'border-[#a50044]/60', text: 'text-[#ffd166]' },
  RMA: { name: 'Real Madrid', bg: 'from-white/15 to-[#febe10]/20', border: 'border-[#febe10]/50', text: 'text-[#fff7d6]' },
  ATM: { name: 'Atlético', bg: 'from-[#cb3524]/35 to-[#272e61]/40', border: 'border-[#cb3524]/55', text: 'text-white' },
  ARS: { name: 'Arsenal', bg: 'from-[#ef0107]/35 to-[#9c824a]/20', border: 'border-[#ef0107]/55', text: 'text-white' },
  CHE: { name: 'Chelsea', bg: 'from-[#034694]/50 to-[#034694]/25', border: 'border-[#3b82f6]/55', text: 'text-[#dbeafe]' },
  LIV: { name: 'Liverpool', bg: 'from-[#c8102e]/40 to-[#00b2a9]/20', border: 'border-[#c8102e]/60', text: 'text-white' },
  MCI: { name: 'Man City', bg: 'from-[#6cabdd]/35 to-[#1c2c5b]/40', border: 'border-[#6cabdd]/60', text: 'text-[#e0f2fe]' },
  MUN: { name: 'Man United', bg: 'from-[#da291c]/40 to-[#fbe122]/15', border: 'border-[#da291c]/60', text: 'text-[#fef08a]' },
  TOT: { name: 'Tottenham', bg: 'from-white/15 to-[#132257]/40', border: 'border-white/30', text: 'text-white' },
  PSG: { name: 'PSG', bg: 'from-[#004170]/50 to-[#da291c]/25', border: 'border-[#3b82f6]/50', text: 'text-white' },
  BAY: { name: 'Bayern', bg: 'from-[#dc052d]/40 to-[#0066b2]/25', border: 'border-[#dc052d]/60', text: 'text-white' },
  BVB: { name: 'Dortmund', bg: 'from-[#fde100]/30 to-black/40', border: 'border-[#fde100]/55', text: 'text-[#fef08a]' },
  JUV: { name: 'Juventus', bg: 'from-white/15 to-zinc-800/60', border: 'border-white/35', text: 'text-white' },
  INT: { name: 'Inter', bg: 'from-[#010e80]/50 to-zinc-900/60', border: 'border-[#3b82f6]/55', text: 'text-[#dbeafe]' },
  MIL: { name: 'AC Milan', bg: 'from-[#fb090b]/35 to-zinc-900/60', border: 'border-[#fb090b]/55', text: 'text-white' },
  NAP: { name: 'Napoli', bg: 'from-[#12a0d7]/35 to-[#003c82]/40', border: 'border-[#12a0d7]/55', text: 'text-white' },
  ROM: { name: 'Roma', bg: 'from-[#8e1f2f]/45 to-[#f0bc42]/25', border: 'border-[#f0bc42]/50', text: 'text-[#fef3c7]' },
  AJA: { name: 'Ajax', bg: 'from-[#d2122e]/35 to-white/15', border: 'border-[#d2122e]/55', text: 'text-white' },
  BEN: { name: 'Benfica', bg: 'from-[#ff0000]/35 to-zinc-900/40', border: 'border-[#ff0000]/50', text: 'text-white' },
  POR_CLUB: { name: 'Porto', bg: 'from-[#003893]/45 to-white/15', border: 'border-[#3b82f6]/50', text: 'text-white' },
};

const COUNTRY_META: Record<string, { name: string; iso2?: string; flag?: string }> = {
  ARG: { name: 'Argentina', iso2: 'ar' },
  BRA: { name: 'Brasil', iso2: 'br' },
  ESP: { name: 'España', iso2: 'es' },
  FRA: { name: 'Francia', iso2: 'fr' },
  GER: { name: 'Alemania', iso2: 'de' },
  ENG: { name: 'Inglaterra', iso2: 'gb-eng' },
  ITA: { name: 'Italia', iso2: 'it' },
  POR: { name: 'Portugal', iso2: 'pt' },
  NLD: { name: 'Países Bajos', iso2: 'nl' },
  NED: { name: 'Países Bajos', iso2: 'nl' },
  BEL: { name: 'Bélgica', iso2: 'be' },
  URU: { name: 'Uruguay', iso2: 'uy' },
  COL: { name: 'Colombia', iso2: 'co' },
  CRO: { name: 'Croacia', iso2: 'hr' },
  CHI: { name: 'Chile', iso2: 'cl' },
  MEX: { name: 'México', iso2: 'mx' },
  USA: { name: 'EE. UU.', iso2: 'us' },
  SUI: { name: 'Suiza', iso2: 'ch' },
  POL: { name: 'Polonia', iso2: 'pl' },
  DEN: { name: 'Dinamarca', iso2: 'dk' },
  SWE: { name: 'Suecia', iso2: 'se' },
  NOR: { name: 'Noruega', iso2: 'no' },
  SCO: { name: 'Escocia', iso2: 'gb-sct' },
  WAL: { name: 'Gales', iso2: 'gb-wls' },
  Africa: { name: 'África', flag: '🌍' },
  'South America': { name: 'Sudamérica', flag: '🌎' },
  'N/C America or Carribean': { name: 'CONCACAF', flag: '🌎' },
};

const MANAGERS = new Set([
  'van Gaal', 'Mourinho', 'Ancelotti', 'Benítez', 'Guardiola', 'Klopp', 'Wenger',
  'Ferguson', 'Simeone', 'Zidane', 'Conte', 'Tuchel', 'Pochettino', 'Capello',
  'Lippi', 'Enrique', 'Luis Enrique', 'Emery', 'Allegri', 'Bielsa', 'Spalletti',
  'Ranieri', 'Pellegrini', 'Valverde', 'Nagelsmann', 'Heynckes', 'Hitzfeld',
]);

const TRANSLATIONS: Record<string, { label: string; sub: string; kind: CategoryVisual['kind'] }> = {
  'Brazilian league': { label: 'Brasileirão', sub: 'Jugó en liga', kind: 'league' },
  'Dutch league': { label: 'Eredivisie', sub: 'Jugó en liga', kind: 'league' },
  'French league': { label: 'Ligue 1', sub: 'Jugó en liga', kind: 'league' },
  'German league': { label: 'Bundesliga', sub: 'Jugó en liga', kind: 'league' },
  'Portuguese league': { label: 'Liga Portugal', sub: 'Jugó en liga', kind: 'league' },
  'Premier League': { label: 'Premier League', sub: 'Jugó en liga', kind: 'league' },
  LaLiga: { label: 'LaLiga', sub: 'Jugó en liga', kind: 'league' },
  'Serie A': { label: 'Serie A', sub: 'Jugó en liga', kind: 'league' },
  'World Cup': { label: 'Mundial', sub: 'Jugó / ganó', kind: 'trophy' },
  'World Cup Final': { label: 'Final Mundial', sub: 'La disputó', kind: 'trophy' },
  'UCL Final': { label: 'Final Champions', sub: 'La disputó', kind: 'trophy' },
  '2+ UCL Titles': { label: '2+ Champions', sub: 'Títulos', kind: 'trophy' },
  '3+ Premier League Titles': { label: '3+ Premier', sub: 'Títulos', kind: 'trophy' },
  'Serie A Golden Boot': { label: 'Capocannoniere', sub: 'Goleador Serie A', kind: 'trophy' },
  'Copa América': { label: 'Copa América', sub: 'Jugó / ganó', kind: 'trophy' },
  Euros: { label: 'Eurocopa', sub: 'Jugó / ganó', kind: 'trophy' },
  '2+ of Big 5 Leagues': { label: '2+ Grandes Ligas', sub: 'Trayectoria', kind: 'trait' },
  '3+ Big 5 Leagues': { label: '3+ Grandes Ligas', sub: 'Trayectoria', kind: 'trait' },
  '4+ Big 5 Leagues': { label: '4+ Grandes Ligas', sub: 'Trayectoria', kind: 'trait' },
  Goalkeeper: { label: 'Arquero', sub: 'Posición', kind: 'trait' },
  'Left Footed': { label: 'Zurdo', sub: 'Perfil', kind: 'trait' },
  'Born in the 70s': { label: 'Nacido en los 70', sub: 'Generación', kind: 'trait' },
  'Born in the 80s': { label: 'Nacido en los 80', sub: 'Generación', kind: 'trait' },
  'Born in the 90s': { label: 'Nacido en los 90', sub: 'Generación', kind: 'trait' },
  'Born in the 2000s': { label: 'Nacido en los 2000', sub: 'Generación', kind: 'trait' },
};

function getCategoryVisual(raw: string): CategoryVisual {
  const name = raw.trim();
  if (CLUB_META[name]) {
    const c = CLUB_META[name];
    return { label: c.name, sublabel: 'Club', short: name, bg: `bg-gradient-to-br ${c.bg}`, border: c.border, text: c.text, kind: 'club' };
  }
  if (COUNTRY_META[name]) {
    const co = COUNTRY_META[name];
    return {
      label: co.name,
      sublabel: 'Selección',
      bg: 'bg-[#101c17]',
      border: 'border-emerald-500/35',
      text: 'text-[#eef5f0]',
      kind: 'country',
      flag: co.flag,
      iso2: co.iso2,
    };
  }
  if (TRANSLATIONS[name]) {
    const t = TRANSLATIONS[name];
    const palette =
      t.kind === 'trophy'
        ? { bg: 'bg-gradient-to-br from-amber-500/20 to-[#14190d]', border: 'border-amber-400/45', text: 'text-amber-200' }
        : t.kind === 'league'
          ? { bg: 'bg-gradient-to-br from-emerald-500/20 to-[#0d1914]', border: 'border-emerald-400/45', text: 'text-emerald-200' }
          : { bg: 'bg-[#121e19]', border: 'border-white/20', text: 'text-[#dbeee4]' };
    return { label: t.label, sublabel: t.sub, ...palette, kind: t.kind };
  }
  if (MANAGERS.has(name)) {
    return {
      label: name,
      sublabel: 'DT',
      bg: 'bg-gradient-to-br from-sky-500/20 to-[#0e1713]',
      border: 'border-sky-400/40',
      text: 'text-sky-100',
      kind: 'person',
    };
  }
  // Default: probably teammate or other club/person
  return {
    label: name,
    sublabel: name.length <= 4 ? 'Club / Cat.' : 'Compañero / DT',
    bg: 'bg-[#121e19]',
    border: 'border-emerald-500/30',
    text: 'text-[#eef5f0]',
    kind: name.length <= 4 ? 'club' : 'person',
  };
}

function CategoryBadge({ category, highlighted }: { category: B2BCategory; highlighted: boolean }) {
  const v = getCategoryVisual(category.displayName);

  return (
    <div
      className={`flex h-full min-h-[108px] flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition-all duration-200 sm:min-h-[124px] sm:p-3 ${v.bg} ${
        highlighted
          ? 'border-emerald-400 ring-2 ring-emerald-400/40 shadow-lg shadow-emerald-950/60 scale-[1.02]'
          : v.border
      }`}
    >
      {v.kind === 'country' && v.iso2 ? (
        <img
          src={`https://flagcdn.com/w80/${v.iso2}.png`}
          alt={v.label}
          className="mb-2 h-8 w-12 rounded-md border border-white/15 object-cover shadow-md sm:h-9 sm:w-14"
        />
      ) : v.kind === 'country' && v.flag ? (
        <span className="mb-1.5 text-3xl leading-none sm:text-4xl" role="img" aria-label={v.label}>
          {v.flag}
        </span>
      ) : v.kind === 'club' && v.short ? (
        <div className="mb-1.5 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/30 font-display text-xs font-bold tracking-wide text-white shadow-inner sm:h-11 sm:w-11">
          {v.short}
        </div>
      ) : v.kind === 'trophy' ? (
        <Trophy className="mb-1.5 h-7 w-7 text-amber-300" />
      ) : v.kind === 'league' ? (
        <Globe className="mb-1.5 h-7 w-7 text-emerald-300" />
      ) : v.kind === 'person' ? (
        <UserCheck className="mb-1.5 h-7 w-7 text-sky-300" />
      ) : v.kind === 'club' ? (
        <Shield className="mb-1.5 h-7 w-7 text-emerald-300" />
      ) : (
        <Sparkles className="mb-1.5 h-6 w-6 text-emerald-300" />
      )}

      <span className={`font-display text-xs font-bold leading-tight sm:text-sm ${v.text}`}>
        {v.label}
      </span>
      <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-white/55">
        {v.sublabel}
      </span>
    </div>
  );
}

export default function B2BGame() {
  const router = useRouter();
  const [game, setGame] = useState<B2BGameData | null>(null);
  const [players, setPlayers] = useState<B2BPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 9 playable cells indexed row*3 + col (rows 0..2, cols 0..2)
  const [cells, setCells] = useState<CellState[]>(() =>
    Array.from({ length: 9 }, () => ({ player: null, status: 'empty' }))
  );
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>({ row: 0, col: 0 });
  const [searchTerm, setSearchTerm] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showSolutions, setShowSolutions] = useState(false);

  const loadGame = async () => {
    setLoading(true);
    setError(null);
    setFeedback(null);
    setShowSolutions(false);
    setSearchTerm('');
    setCells(Array.from({ length: 9 }, () => ({ player: null, status: 'empty' })));
    try {
      const res = await fetch(`${apiConfig.baseUrl}/api/b2b/game/random`);
      if (!res.ok) throw new Error('No se pudo cargar el tablero Box2Box');
      const data: B2BGameData = await res.json();
      setGame(data);
      setSelectedCell({ row: 0, col: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGame();
    fetch(`${apiConfig.baseUrl}/api/b2b/players`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.players)) setPlayers(d.players);
      })
      .catch(() => {});
  }, []);

  const categories = useMemo(() => {
    if (!game) return [] as B2BCategory[];
    return game.remit.flat().filter((item) => item && item.id && item.displayName);
  }, [game]);

  const colCategories = categories.slice(0, 3);
  const rowCategories = categories.slice(3, 6);

  const usedNames = useMemo(
    () => new Set(cells.filter((c) => c.status === 'correct' && c.player).map((c) => c.player!.n)),
    [cells]
  );

  const correctCount = cells.filter((c) => c.status === 'correct').length;

  const activeRowCat = selectedCell ? rowCategories[selectedCell.row] : undefined;
  const activeColCat = selectedCell ? colCategories[selectedCell.col] : undefined;

  const filteredPlayers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    return players
      .filter((p) => p.n.toLowerCase().includes(q) && !usedNames.has(p.n))
      .slice(0, 24);
  }, [searchTerm, players, usedNames]);

  const possibleSolutions = useMemo(() => {
    if (!showSolutions || !activeRowCat || !activeColCat) return [];
    return players
      .filter((p) => p.v.includes(activeRowCat.id) && p.v.includes(activeColCat.id))
      .slice(0, 12);
  }, [showSolutions, activeRowCat, activeColCat, players]);

  const handleSelectPlayer = (player: B2BPlayer) => {
    if (!selectedCell || !activeRowCat || !activeColCat) return;
    const idx = selectedCell.row * 3 + selectedCell.col;
    const matchesRow = player.v.includes(activeRowCat.id);
    const matchesCol = player.v.includes(activeColCat.id);
    const isValid = matchesRow && matchesCol;

    setCells((prev) => {
      const next = [...prev];
      next[idx] = { player, status: isValid ? 'correct' : 'wrong' };
      return next;
    });

    if (isValid) {
      setFeedback({
        type: 'ok',
        text: `¡Correcto! ${player.n} cumple ${getCategoryVisual(activeRowCat.displayName).label} y ${getCategoryVisual(activeColCat.displayName).label}.`,
      });
      setSearchTerm('');
      setShowSolutions(false);
      // Auto-advance to the next empty cell
      const nextEmpty = cells.findIndex((c, i) => i !== idx && c.status !== 'correct');
      if (nextEmpty !== -1) {
        setSelectedCell({ row: Math.floor(nextEmpty / 3), col: nextEmpty % 3 });
      }
    } else {
      const missing: string[] = [];
      if (!matchesRow) missing.push(getCategoryVisual(activeRowCat.displayName).label);
      if (!matchesCol) missing.push(getCategoryVisual(activeColCat.displayName).label);
      setFeedback({
        type: 'err',
        text: `${player.n} no cumple: ${missing.join(' y ')}. Probá con otro jugador.`,
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c0f0e] flex items-center justify-center text-[#eef5f0]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <p className="mt-4 text-sm text-[#93a89d]">Cargando tablero Box2Box...</p>
        </div>
      </div>
    );
  }

  if (error || !game || colCategories.length < 3 || rowCategories.length < 3) {
    return (
      <div className="min-h-screen bg-[#0c0f0e] px-4 py-16 text-[#eef5f0]">
        <div className="surface-card mx-auto max-w-lg rounded-3xl p-8 text-center">
          <p className="text-red-300">{error || 'No se pudo armar el tablero.'}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={loadGame}
              className="rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#04110b] hover:bg-emerald-400"
            >
              Probar otro tablero
            </button>
            <button
              onClick={() => router.push('/')}
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-[#eef5f0] hover:bg-white/5"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0f0e] px-4 py-8 text-[#eef5f0] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Top bar */}
        <div className="surface-card mb-6 flex flex-col gap-4 rounded-3xl p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <button
              onClick={() => router.push('/')}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#93a89d] transition-colors hover:text-[#eef5f0]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al inicio
            </button>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#eef5f0]">
              Box<span className="text-emerald-400">2</span>Box
            </h1>
            <p className="mt-1 text-sm text-[#93a89d]">
              Tablero #{game.id} — Elegí una casilla y encontrá un jugador que cumpla la <strong className="text-[#eef5f0]">fila</strong> y la <strong className="text-[#eef5f0]">columna</strong>.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-center">
              <div className="font-display text-2xl font-bold text-emerald-300">
                {correctCount}<span className="text-base text-white/50">/9</span>
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/70">
                Aciertos
              </div>
            </div>
            <button
              onClick={loadGame}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#eef5f0] transition-colors hover:border-emerald-400/50 hover:bg-emerald-500/10"
            >
              <RefreshCw className="h-4 w-4" />
              Nuevo tablero
            </button>
          </div>
        </div>

        {/* 4x4 Grid (corner + 3 cols + 3 rows + 9 playable cells) */}
        <div className="surface-card rounded-3xl p-4 sm:p-6">
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
            {/* Top-left corner */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#080f0c] p-2 text-center">
              <img src="/pelota.png" alt="Fulbo Quiz" className="h-9 w-9 rounded-full bg-[#eef5f0] p-0.5 sm:h-11 sm:w-11" />
              <span className="mt-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-emerald-400 sm:text-xs">
                3×3
              </span>
            </div>

            {/* 3 Column Headers */}
            {colCategories.map((cat, colIdx) => (
              <CategoryBadge
                key={`col-${cat.id}`}
                category={cat}
                highlighted={selectedCell?.col === colIdx}
              />
            ))}

            {/* 3 Rows: Row Header + 3 Playable Intersection Cells */}
            {rowCategories.map((rowCat, rowIdx) => (
              <div key={`row-wrap-${rowCat.id}`} className="contents">
                <CategoryBadge
                  category={rowCat}
                  highlighted={selectedCell?.row === rowIdx}
                />

                {colCategories.map((colCat, colIdx) => {
                  const idx = rowIdx * 3 + colIdx;
                  const cell = cells[idx];
                  const isSelected = selectedCell?.row === rowIdx && selectedCell?.col === colIdx;

                  return (
                    <button
                      key={`cell-${rowCat.id}-${colCat.id}`}
                      type="button"
                      onClick={() => {
                        setSelectedCell({ row: rowIdx, col: colIdx });
                        setShowSolutions(false);
                      }}
                      className={`group flex min-h-[108px] flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition-all duration-200 sm:min-h-[124px] ${
                        cell.status === 'correct'
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                          : cell.status === 'wrong'
                            ? 'border-red-400/60 bg-red-500/15 text-red-100'
                            : isSelected
                              ? 'border-emerald-400 bg-emerald-500/10 ring-2 ring-emerald-400/35'
                              : 'border-white/10 bg-[#0b1310] hover:border-white/25 hover:bg-[#111d18]'
                      }`}
                    >
                      {cell.status === 'correct' && cell.player ? (
                        <>
                          <div className="relative mb-1.5">
                            <PlayerAvatar name={cell.player.n} size="md" />
                            <CheckCircle2 className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#0c0f0e] text-emerald-400" />
                          </div>
                          <span className="font-display text-xs font-bold leading-tight sm:text-sm">
                            {cell.player.n}
                          </span>
                        </>
                      ) : cell.status === 'wrong' && cell.player ? (
                        <>
                          <XCircle className="mb-1 h-5 w-5 text-red-300" />
                          <span className="text-[11px] font-semibold leading-tight text-red-200 line-through">
                            {cell.player.n}
                          </span>
                          <span className="mt-1 text-[10px] text-white/50">Reintentar</span>
                        </>
                      ) : (
                        <>
                          <Search
                            className={`mb-1.5 h-5 w-5 transition-colors ${
                              isSelected ? 'text-emerald-300' : 'text-white/30 group-hover:text-white/60'
                            }`}
                          />
                          <span
                            className={`text-[11px] font-medium ${
                              isSelected ? 'text-emerald-200' : 'text-white/45'
                            }`}
                          >
                            {isSelected ? 'Elegir jugador' : 'Vacía'}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Active cell search panel */}
        <div className="surface-card mt-6 rounded-3xl p-5 sm:p-6">
          {activeRowCat && activeColCat && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-[#93a89d]">Casilla seleccionada:</span>
                <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-200">
                  {getCategoryVisual(activeRowCat.displayName).label}
                </span>
                <span className="text-white/40">+</span>
                <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-200">
                  {getCategoryVisual(activeColCat.displayName).label}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowSolutions((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#b2c6bb] transition-colors hover:border-amber-400/50 hover:text-amber-200"
              >
                <Eye className="h-3.5 w-3.5" />
                {showSolutions ? 'Ocultar pistas' : 'Ver respuestas posibles'}
              </button>
            </div>
          )}

          {feedback && (
            <div
              className={`mb-4 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
                feedback.type === 'ok'
                  ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-400/40 bg-red-500/10 text-red-200'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7f978b]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Escribí al menos 2 letras de un jugador (ej: Messi, Henry, Kaká)..."
              className="w-full rounded-2xl border border-white/15 bg-[#080f0c] py-3.5 pl-11 pr-4 text-sm text-[#eef5f0] placeholder-[#6c8377] focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
            />
          </div>

          {filteredPlayers.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {filteredPlayers.map((p, idx) => (
                <button
                  key={`${p.n}-${idx}`}
                  type="button"
                  onClick={() => handleSelectPlayer(p)}
                  className="rounded-xl border border-white/10 bg-[#0d1612] px-3.5 py-2.5 text-left text-sm font-medium text-[#eef5f0] transition-all hover:border-emerald-400/60 hover:bg-emerald-500/10"
                >
                  {p.n}
                </button>
              ))}
            </div>
          )}

          {searchTerm.trim().length >= 2 && filteredPlayers.length === 0 && (
            <p className="mt-4 text-center text-sm text-[#8ba195]">
              No encontramos jugadores disponibles con “{searchTerm}”.
            </p>
          )}

          {showSolutions && (
            <div className="mt-5 rounded-2xl border border-amber-400/30 bg-amber-500/5 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <Flag className="h-3.5 w-3.5" />
                Respuestas válidas para esta casilla
              </div>
              {possibleSolutions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {possibleSolutions.map((p, idx) => (
                    <button
                      key={`${p.n}-sol-${idx}`}
                      type="button"
                      onClick={() => handleSelectPlayer(p)}
                      className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/10 py-1 pl-1 pr-3 text-xs font-medium text-amber-100 hover:bg-amber-500/20"
                    >
                      <PlayerAvatar name={p.n} size="sm" />
                      <span>{p.n}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-amber-100/70">
                  No se encontraron coincidencias en `players.json` para esta intersección.
                </p>
              )}
            </div>
          )}

          {correctCount === 9 && (
            <div className="mt-6 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-5 text-center">
              <h2 className="font-display text-2xl font-bold text-emerald-300">
                ¡Completaste el tablero 9/9!
              </h2>
              <button
                onClick={loadGame}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-[#04110b] hover:bg-emerald-400"
              >
                <RefreshCw className="h-4 w-4" />
                Jugar otro tablero
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
