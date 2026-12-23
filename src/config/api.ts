// Same-origin API endpoints served natively by Next.js 16.5 Go Route Handlers (route.go)
export const apiConfig = {
  baseUrl: '',
  endpoints: {
    health: '/api/health',
    questions: '/api/quiz/questions',
    teams: '/api/get',
    list: '/api/list',
    randomPlayers: '/api/players/random',
    b2bRandom: '/api/b2b/game/random',
    b2bGame: '/api/b2b/game',
    b2bPlayers: '/api/b2b/players',
  },
};

export const buildApiUrl = (endpoint: string, params?: Record<string, string | number>) => {
  let url = `${apiConfig.baseUrl}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      searchParams.append(key, value.toString());
    });
    url += `?${searchParams.toString()}`;
  }
  return url;
};
