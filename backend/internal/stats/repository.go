package stats

import (
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"sync"
	"time"
)

var validLeagueName = regexp.MustCompile(`^[a-zA-Z0-9_-]+$`)

type cachedLeagueStats struct {
	stats   *LeagueStats
	modTime time.Time
}

// LeagueStats representa los datos de estadísticas de una liga
type LeagueStats struct {
	League      string        `json:"league"`
	Teams       []TeamStats   `json:"teams"`
	AnnualTable []TeamStats   `json:"annual_table,omitempty"`
	TopScorers  []PlayerStats `json:"top_scorers"`
	TopAssists  []PlayerStats `json:"top_assists"`
	UpdatedAt   string        `json:"updated_at"`
}

// TeamStats representa las estadísticas de un equipo
type TeamStats struct {
	Name           string `json:"name"`
	League         string `json:"league"`
	Position       int    `json:"position"`
	Points         int    `json:"points"`
	MatchesPlayed  int    `json:"matches_played"`
	Wins           int    `json:"wins"`
	Draws          int    `json:"draws"`
	Losses         int    `json:"losses"`
	GoalsFor       int    `json:"goals_for"`
	GoalsAgainst   int    `json:"goals_against"`
	GoalDifference int    `json:"goal_difference"`
}

// PlayerStats representa las estadísticas de un jugador
type PlayerStats struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Team        string `json:"team"`
	Position    string `json:"position"`
	Goals       int    `json:"goals"`
	Assists     int    `json:"assists"`
	YellowCards int    `json:"yellow_cards"`
	RedCards    int    `json:"red_cards"`
	Minutes     int    `json:"minutes"`
	Matches     int    `json:"matches"`
	League      string `json:"league"`
}

// Repository maneja el acceso a los datos de estadísticas
type Repository struct {
	mu       sync.RWMutex
	statsDir string
	cache    map[string]cachedLeagueStats
}

// NewRepository crea un nuevo repositorio de estadísticas
func NewRepository(statsDir string) *Repository {
	return &Repository{
		statsDir: statsDir,
		cache:    make(map[string]cachedLeagueStats),
	}
}

// LoadLeagueStats carga las estadísticas de una liga (con validación de ruta y caché en memoria).
func (r *Repository) LoadLeagueStats(league string) (*LeagueStats, error) {
	if !validLeagueName.MatchString(league) {
		return nil, fmt.Errorf("liga inválida: %q", league)
	}

	filename := fmt.Sprintf("%s_stats.json", league)
	path := filepath.Join(r.statsDir, filename)

	info, err := os.Stat(path)
	if err != nil {
		return nil, fmt.Errorf("error leyendo archivo de estadísticas: %w", err)
	}

	r.mu.RLock()
	if cached, ok := r.cache[league]; ok && cached.modTime.Equal(info.ModTime()) {
		r.mu.RUnlock()
		return cached.stats, nil
	}
	r.mu.RUnlock()

	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("error leyendo archivo de estadísticas: %w", err)
	}

	var stats LeagueStats
	if err := json.Unmarshal(data, &stats); err != nil {
		return nil, fmt.Errorf("error parseando JSON: %w", err)
	}

	r.mu.Lock()
	r.cache[league] = cachedLeagueStats{stats: &stats, modTime: info.ModTime()}
	r.mu.Unlock()

	return &stats, nil
}

// GetAnnualTable devuelve la tabla anual ordenada por posición
// Si no hay tabla anual disponible, devuelve la tabla regular (Teams) como fallback
func (r *Repository) GetAnnualTable(league string) ([]TeamStats, error) {
	stats, err := r.LoadLeagueStats(league)
	if err != nil {
		return nil, err
	}

	// Si hay tabla anual, usarla (solo para liga argentina)
	if len(stats.AnnualTable) > 0 {
		sorted := make([]TeamStats, len(stats.AnnualTable))
		copy(sorted, stats.AnnualTable)
		sort.Slice(sorted, func(i, j int) bool {
			return sorted[i].Position < sorted[j].Position
		})
		return sorted, nil
	}

	// Si no hay tabla anual, usar la tabla regular (para otras ligas)
	if len(stats.Teams) == 0 {
		return nil, fmt.Errorf("no hay datos de equipos disponibles para la liga %s", league)
	}

	// Ordenar por posición
	sorted := make([]TeamStats, len(stats.Teams))
	copy(sorted, stats.Teams)
	sort.Slice(sorted, func(i, j int) bool {
		return sorted[i].Position < sorted[j].Position
	})

	return sorted, nil
}

// GetTopScorers devuelve los goleadores ordenados por goles
func (r *Repository) GetTopScorers(league string, limit int) ([]PlayerStats, error) {
	stats, err := r.LoadLeagueStats(league)
	if err != nil {
		return nil, err
	}

	scorers := make([]PlayerStats, len(stats.TopScorers))
	copy(scorers, stats.TopScorers)

	// Ordenar por goles (descendente)
	sort.Slice(scorers, func(i, j int) bool {
		if scorers[i].Goals == scorers[j].Goals {
			return scorers[i].Name < scorers[j].Name
		}
		return scorers[i].Goals > scorers[j].Goals
	})

	if limit > 0 && limit < len(scorers) {
		scorers = scorers[:limit]
	}

	return scorers, nil
}

// GetTopRedCards devuelve los jugadores con más tarjetas rojas
func (r *Repository) GetTopRedCards(league string, limit int) ([]PlayerStats, error) {
	log.Printf("[DEBUG] GetTopRedCards: league=%s, limit=%d", league, limit)
	
	stats, err := r.LoadLeagueStats(league)
	if err != nil {
		log.Printf("[DEBUG] GetTopRedCards: Error loading league stats: %v", err)
		return nil, err
	}

	log.Printf("[DEBUG] GetTopRedCards: Loaded stats - TopScorers: %d, TopAssists: %d", 
		len(stats.TopScorers), len(stats.TopAssists))

	// Filtrar jugadores con tarjetas rojas > 0
	// Inicializar como slice vacío (no nil) para que se serialice como [] en JSON
	redCardPlayers := make([]PlayerStats, 0)
	
	scorersWithRedCards := 0
	for i, player := range stats.TopScorers {
		if i < 5 {
			log.Printf("[DEBUG] GetTopRedCards: TopScorer[%d] - Name: %s, RedCards: %d", 
				i, player.Name, player.RedCards)
		}
		if player.RedCards > 0 {
			scorersWithRedCards++
			redCardPlayers = append(redCardPlayers, player)
		}
	}
	log.Printf("[DEBUG] GetTopRedCards: Found %d scorers with red cards > 0", scorersWithRedCards)

	// También buscar en top_assists si tienen red_cards
	assistsWithRedCards := 0
	for i, player := range stats.TopAssists {
		if i < 5 {
			log.Printf("[DEBUG] GetTopRedCards: TopAssist[%d] - Name: %s, RedCards: %d", 
				i, player.Name, player.RedCards)
		}
		if player.RedCards > 0 {
			// Evitar duplicados
			found := false
			for _, existing := range redCardPlayers {
				if existing.ID == player.ID {
					found = true
					break
				}
			}
			if !found {
				assistsWithRedCards++
				redCardPlayers = append(redCardPlayers, player)
			}
		}
	}
	log.Printf("[DEBUG] GetTopRedCards: Found %d assists with red cards > 0 (new, not duplicates)", assistsWithRedCards)

	// Si no hay jugadores con tarjetas rojas, devolver array vacío
	if len(redCardPlayers) == 0 {
		log.Printf("[DEBUG] GetTopRedCards: No players with red cards found, returning empty array")
		return redCardPlayers, nil
	}

	log.Printf("[DEBUG] GetTopRedCards: Total players with red cards: %d", len(redCardPlayers))

	// Ordenar por tarjetas rojas (descendente)
	sort.Slice(redCardPlayers, func(i, j int) bool {
		if redCardPlayers[i].RedCards == redCardPlayers[j].RedCards {
			return redCardPlayers[i].Name < redCardPlayers[j].Name
		}
		return redCardPlayers[i].RedCards > redCardPlayers[j].RedCards
	})

	if limit > 0 && limit < len(redCardPlayers) {
		redCardPlayers = redCardPlayers[:limit]
		log.Printf("[DEBUG] GetTopRedCards: Limited to %d players", limit)
	}

	log.Printf("[DEBUG] GetTopRedCards: Returning %d players", len(redCardPlayers))
	return redCardPlayers, nil
}
