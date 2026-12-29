import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const UA = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'es-ES,es;q=0.9',
  Referer: 'https://playfootball.games/',
};

function daysSince(isoDate) {
  const start = new Date(isoDate).getTime();
  return Math.floor((Date.now() - start) / 86_400_000);
}

async function fetchJSON(url) {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) return null;
  return res.json();
}

async function updateB2B() {
  const dataDir = path.join(ROOT, 'internal/data/json/b2b');
  const gamesDir = path.join(dataDir, 'games');
  fs.mkdirSync(path.join(dataDir, 'players'), { recursive: true });
  fs.mkdirSync(gamesDir, { recursive: true });

  const players = await fetchJSON('https://cdn.playfootball.games/api/box2box/eu1/players.json?v=1');
  if (players?.players?.length) {
    fs.writeFileSync(path.join(dataDir, 'players/players.json'), JSON.stringify(players));
    console.log(`B2B players updated: ${players.players.length}`);
  }

  const gameData = await fetchJSON('https://cdn.playfootball.games/api/box2box/eu1/gameData.json');
  if (gameData?.gameData?.categories?.length) {
    fs.writeFileSync(path.join(dataDir, 'gameData.json'), JSON.stringify(gameData));
    console.log(`B2B gameData updated: ${gameData.gameData.categories.length} categories`);
  }

  const todayIdx = daysSince('2023-05-16T00:00:00.000Z');
  let added = 0;
  for (let id = todayIdx - 14; id <= todayIdx + 1; id++) {
    const outPath = path.join(gamesDir, `${id}.json`);
    if (fs.existsSync(outPath)) continue;
    const game = await fetchJSON(`https://cdn.playfootball.games/api/box2box/eu1/daily/${id}.json`);
    if (game?.remit) {
      fs.writeFileSync(outPath, JSON.stringify(game));
      added++;
    }
  }
  console.log(`B2B new daily games added: ${added} (around day ${todayIdx})`);
}

async function updateQuestions() {
  const qPath = path.join(ROOT, 'internal/data/json/questions/all_questions.json');
  const existing = JSON.parse(fs.readFileSync(qPath, 'utf8'));
  const seen = new Set(existing.questions.map((q) => q?.gameData?.question).filter(Boolean));
  const todayIdx = daysSince('2025-04-11T00:00:00.000Z');
  let added = 0;

  for (let id = todayIdx - 20; id <= todayIdx + 1; id++) {
    const item = await fetchJSON(`https://playfootball.games/api/futbol-list-a/${id}.json?v=17102026`);
    const qText = item?.gameData?.question;
    if (qText && !seen.has(qText)) {
      existing.questions.push(item);
      seen.add(qText);
      added++;
    }
  }
  if (added > 0) {
    fs.writeFileSync(qPath, JSON.stringify(existing, null, 2));
  }
  console.log(`Questions added: ${added} (total: ${existing.questions.length})`);
}

function parseRows(rows, leagueKey) {
  return rows.map((row) => {
    const vals = {};
    for (const v of row.values || []) vals[v.key] = v.value;
    let gf = 0;
    let ga = 0;
    const m = /^(\d+):(\d+)$/.exec(vals.Goals || '');
    if (m) {
      gf = Number(m[1]);
      ga = Number(m[2]);
    }
    return {
      name: row.entity?.object?.name || '',
      league: leagueKey,
      position: Number(row.num) || 0,
      points: Number(vals.Points) || 0,
      matches_played: Number(vals.GamePlayed) || 0,
      wins: Number(vals.GamesWon) || 0,
      draws: Number(vals.GamesEven) || 0,
      losses: Number(vals.GamesLost) || 0,
      goals_for: gf,
      goals_against: ga,
      goal_difference: gf - ga,
    };
  });
}

async function updatePromiedosStats() {
  const leagues = [
    { key: 'argentina', url: 'https://www.promiedos.com.ar/league/liga-profesional/hc' },
    { key: 'premier', url: 'https://www.promiedos.com.ar/league/premier-league/h' },
    { key: 'laliga', url: 'https://www.promiedos.com.ar/league/laliga/bb' },
    { key: 'seriea', url: 'https://www.promiedos.com.ar/league/serie-a/bh' },
    { key: 'bundesliga', url: 'https://www.promiedos.com.ar/league/bundesliga/cf' },
    { key: 'ligue1', url: 'https://www.promiedos.com.ar/league/ligue-1/df' },
    { key: 'brasileirao', url: 'https://www.promiedos.com.ar/league/brasileirao/bbd' },
  ];

  const now = new Date().toISOString();
  for (const lg of leagues) {
    const filePath = path.join(ROOT, `internal/data/json/stats/${lg.key}_stats.json`);
    const existing = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const res = await fetch(lg.url, { headers: UA });
    if (!res.ok) {
      console.warn(`Promiedos ${lg.key} failed: HTTP ${res.status}`);
      continue;
    }
    const html = await res.text();
    const match = /<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s.exec(html);
    if (!match) continue;
    const nd = JSON.parse(match[1]);
    const groups = nd?.props?.pageProps?.data?.tables_groups || [];
    const rows = groups?.[0]?.tables?.[0]?.table?.rows || [];
    if (!rows.length) continue;

    const updated = {
      league: lg.key,
      teams: parseRows(rows, lg.key),
      ...(existing.annual_table ? { annual_table: existing.annual_table } : {}),
      top_scorers: existing.top_scorers || [],
      top_assists: existing.top_assists || [],
      updated_at: now,
    };
    fs.writeFileSync(filePath, JSON.stringify(updated, null, 2));
    console.log(`Stats updated: ${lg.key} (${rows.length} teams)`);
  }
}

async function updateMissing11() {
  const dir = path.join(ROOT, 'internal/data/json/missing11');
  fs.mkdirSync(dir, { recursive: true });
  const existing = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => Number(f.replace('.json', ''))).filter(Boolean);
  const maxId = existing.length ? Math.max(...existing) : 520;
  let added = 0;
  for (let id = maxId + 1; id <= maxId + 14; id++) {
    const item = await fetchJSON(`https://playfootball.games/api/missing-11/${id}.json?v=020826`);
    if (item?.gameData?.team && item?.gameData?.players) {
      fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(item));
      added++;
    }
  }
  console.log(`Missing 11 new matches added: ${added}`);
}

await updateB2B();
await updateQuestions();
await updateMissing11();
await updatePromiedosStats();
