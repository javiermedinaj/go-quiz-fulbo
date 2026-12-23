import { apiConfig } from '@/config/api';

export interface Player {
  name: string;
  team: string;
  position: string;
  nationality: string;
  age: string;
  market_value: string;
  photo_url?: string;
  number?: string;
  league?: string;
}

class ApiService {
  private static readonly CACHE_DURATION = 5 * 60 * 1000;
  private cache = new Map<string, { data: any; timestamp: number }>();

  private async fetchWithCache<T>(url: string): Promise<T> {
    const cached = this.cache.get(url);
    if (cached && Date.now() - cached.timestamp < ApiService.CACHE_DURATION) {
      return cached.data as T;
    }
    const response = await fetch(`${apiConfig.baseUrl}${url}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    this.cache.set(url, { data, timestamp: Date.now() });
    return data as T;
  }

  async getRandomPlayers(count: number = 10, league?: string): Promise<Player[]> {
    const params = new URLSearchParams({ count: String(Math.min(count, 200)) });
    if (league) params.set('league', league);
    const response = await fetch(`/api/players/random?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return (data.players || []) as Player[];
  }

  async getAllPlayers(): Promise<Player[]> {
    // Fast server-side sampling via Go embedded data
    return this.getRandomPlayers(150);
  }

  async getTeamDataLegacy(league: string): Promise<Player[]> {
    const leagueKey = league === 'laliga' ? 'laligaes' : league;
    return this.getRandomPlayers(60, leagueKey);
  }

  async getAnnualTable(league: string): Promise<any> {
    return this.fetchWithCache(`/api/stats/${encodeURIComponent(league)}/anual`);
  }

  async getTopScorers(league: string, limit: number = 50): Promise<any> {
    return this.fetchWithCache(`/api/stats/${encodeURIComponent(league)}/goalscorer?limit=${limit}`);
  }

  async getQuizQuestions(count?: number): Promise<any> {
    const url = count ? `/api/quiz/questions?count=${count}` : '/api/quiz/questions';
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  async getRandomB2BGame(): Promise<any> {
    const response = await fetch('/api/b2b/game/random');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  async getB2BPlayers(): Promise<any> {
    return this.fetchWithCache('/api/b2b/players');
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export const apiService = new ApiService();
