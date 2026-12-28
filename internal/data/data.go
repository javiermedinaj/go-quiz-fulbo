package data

import (
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"math/rand/v2"
	"path"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
)

//go:embed json
var embeddedFS embed.FS

var (
	validLeagueName = regexp.MustCompile(`^[a-zA-Z0-9_-]+$`)
	validTeamFile   = regexp.MustCompile(`^[a-zA-Z0-9._-]+\.json$`)
)

// LeagueNames lists the supported European leagues for squad quizzes.
var LeagueNames = map[string]string{
	"premier":    "Premier League (Inglaterra)",
	"laligaes":   "La Liga (España)",
	"bundesliga": "Bundesliga (Alemania)",
	"seriea":     "Serie A (Italia)",
	"ligue1":     "Ligue 1 (Francia)",
}

type TeamInfo struct {
	File string `json:"file"`
	Team string `json:"team"`
}

type RawPlayer struct {
	ID            string   `json:"id"`
	Name          string   `json:"name"`
	Number        string   `json:"number"`
	Age           string   `json:"age"`
	Nationalities []string `json:"nationalities"`
	Contract      string   `json:"contract"`
	MarketValue   string   `json:"market_value"`
	FlagURL       string   `json:"flag_url"`
	PhotoURL      string   `json:"photo_url"`
}

type TeamData struct {
	Team    string      `json:"team"`
	Players []RawPlayer `json:"players"`
}

type FlatPlayer struct {
	Name        string `json:"name"`
	Team        string `json:"team"`
	Position    string `json:"position"`
	Nationality string `json:"nationality"`
	Age         string `json:"age"`
	MarketValue string `json:"market_value"`
	PhotoURL    string `json:"photo_url,omitempty"`
	Number      string `json:"number,omitempty"`
	League      string `json:"league"`
}

type LeagueStats struct {
	League      string        `json:"league"`
	Teams       []TeamStats   `json:"teams"`
	AnnualTable []TeamStats   `json:"annual_table,omitempty"`
	TopScorers  []PlayerStats `json:"top_scorers"`
	TopAssists  []PlayerStats `json:"top_assists"`
	UpdatedAt   string        `json:"updated_at"`
}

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

type B2BGame struct {
	ID    int                        `json:"id"`
	Remit [][]map[string]interface{} `json:"remit"`
}

var (
	allPlayersOnce sync.Once
	allPlayersData []FlatPlayer

	questionsOnce sync.Once
	questionsData []json.RawMessage

	b2bIDsOnce sync.Once
	b2bIDsData []int

	statsMu    sync.RWMutex
	statsCache = make(map[string]*LeagueStats)
)

// ListTeams returns sorted teams for a given league.
func ListTeams(league string) ([]TeamInfo, error) {
	if _, ok := LeagueNames[league]; !ok {
		return nil, fmt.Errorf("league not found: %s", league)
	}
	dir := path.Join("json", "leagues", league)
	entries, err := fs.ReadDir(embeddedFS, dir)
	if err != nil {
		return nil, err
	}

	teams := make([]TeamInfo, 0, len(entries))
	for _, entry := range entries {
		if entry.IsDir() || !strings.HasSuffix(strings.ToLower(entry.Name()), ".json") {
			continue
		}
		display := strings.TrimSuffix(entry.Name(), ".json")
		if raw, err := fs.ReadFile(embeddedFS, path.Join(dir, entry.Name())); err == nil {
			var tmp struct {
				Team string `json:"team"`
			}
			if json.Unmarshal(raw, &tmp) == nil && strings.TrimSpace(tmp.Team) != "" {
				display = tmp.Team
			}
		}
		teams = append(teams, TeamInfo{File: entry.Name(), Team: display})
	}
	sort.Slice(teams, func(i, j int) bool {
		return strings.ToLower(teams[i].Team) < strings.ToLower(teams[j].Team)
	})
	return teams, nil
}

// GetTeamJSON returns raw JSON bytes for a team file.
func GetTeamJSON(league, team string) ([]byte, error) {
	if _, ok := LeagueNames[league]; !ok {
		return nil, fmt.Errorf("league not found: %s", league)
	}
	file := strings.TrimSpace(strings.ToLower(team))
	if file == "" {
		return nil, errors.New("team is required")
	}
	if !strings.HasSuffix(file, ".json") {
		file += ".json"
	}
	if !validTeamFile.MatchString(file) || strings.Contains(file, "..") {
		return nil, errors.New("invalid team name")
	}
	return fs.ReadFile(embeddedFS, path.Join("json", "leagues", league, file))
}

// AllPlayers loads and caches all players across the 5 leagues once.
func AllPlayers() []FlatPlayer {
	allPlayersOnce.Do(func() {
		leagues := []string{"premier", "laligaes", "bundesliga", "seriea", "ligue1"}
		var out []FlatPlayer
		for _, league := range leagues {
			dir := path.Join("json", "leagues", league)
			entries, err := fs.ReadDir(embeddedFS, dir)
			if err != nil {
				continue
			}
			for _, entry := range entries {
				if entry.IsDir() || !strings.HasSuffix(strings.ToLower(entry.Name()), ".json") {
					continue
				}
				raw, err := fs.ReadFile(embeddedFS, path.Join(dir, entry.Name()))
				if err != nil {
					continue
				}
				var td TeamData
				if err := json.Unmarshal(raw, &td); err != nil {
					continue
				}
				for _, p := range td.Players {
					nat := ""
					if len(p.Nationalities) > 0 {
						nat = p.Nationalities[0]
					}
					if strings.TrimSpace(p.Name) == "" {
						continue
					}
					out = append(out, FlatPlayer{
						Name:        p.Name,
						Team:        td.Team,
						Position:    "",
						Nationality: nat,
						Age:         p.Age,
						MarketValue: p.MarketValue,
						PhotoURL:    p.PhotoURL,
						Number:      p.Number,
						League:      league,
					})
				}
			}
		}
		allPlayersData = out
	})
	return allPlayersData
}

// RandomPlayers returns up to count randomly sampled valid players.
func RandomPlayers(count int, leagueFilter string) []FlatPlayer {
	all := AllPlayers()
	if count <= 0 {
		count = 20
	}
	if count > 200 {
		count = 200
	}
	pool := make([]FlatPlayer, 0, len(all))
	for _, p := range all {
		if leagueFilter != "" && leagueFilter != "all" && p.League != leagueFilter {
			continue
		}
		if p.Name != "" && p.Team != "" && p.Nationality != "" && p.Age != "" {
			pool = append(pool, p)
		}
	}
	rand.Shuffle(len(pool), func(i, j int) {
		pool[i], pool[j] = pool[j], pool[i]
	})
	if count < len(pool) {
		pool = pool[:count]
	}
	return pool
}

// ShuffledQuestions returns total count and a shuffled slice of questions.
func ShuffledQuestions(count int) ([]json.RawMessage, int, error) {
	questionsOnce.Do(func() {
		raw, err := fs.ReadFile(embeddedFS, "json/questions/all_questions.json")
		if err != nil {
			return
		}
		var payload struct {
			Questions []json.RawMessage `json:"questions"`
		}
		if err := json.Unmarshal(raw, &payload); err == nil {
			questionsData = payload.Questions
		}
	})
	if len(questionsData) == 0 {
		return nil, 0, errors.New("questions data unavailable")
	}
	out := make([]json.RawMessage, len(questionsData))
	copy(out, questionsData)
	rand.Shuffle(len(out), func(i, j int) {
		out[i], out[j] = out[j], out[i]
	})
	if count > 0 && count < len(out) {
		out = out[:count]
	}
	return out, len(questionsData), nil
}

// LoadLeagueStats returns cached stats for a league (with safe name validation).
func LoadLeagueStats(league string) (*LeagueStats, error) {
	if !validLeagueName.MatchString(league) {
		return nil, fmt.Errorf("invalid league: %q", league)
	}
	statsMu.RLock()
	if s, ok := statsCache[league]; ok {
		statsMu.RUnlock()
		return s, nil
	}
	statsMu.RUnlock()

	raw, err := fs.ReadFile(embeddedFS, path.Join("json", "stats", fmt.Sprintf("%s_stats.json", league)))
	if err != nil {
		return nil, fmt.Errorf("stats not found for league %s", league)
	}
	var s LeagueStats
	if err := json.Unmarshal(raw, &s); err != nil {
		return nil, err
	}
	statsMu.Lock()
	statsCache[league] = &s
	statsMu.Unlock()
	return &s, nil
}

// GetAnnualTable returns the annual or regular table sorted by position.
func GetAnnualTable(league string) ([]TeamStats, error) {
	s, err := LoadLeagueStats(league)
	if err != nil {
		return nil, err
	}
	src := s.AnnualTable
	if len(src) == 0 {
		src = s.Teams
	}
	if len(src) == 0 {
		return nil, fmt.Errorf("no team stats for league %s", league)
	}
	out := make([]TeamStats, len(src))
	copy(out, src)
	sort.Slice(out, func(i, j int) bool {
		return out[i].Position < out[j].Position
	})
	return out, nil
}

// GetTopScorers returns top scorers sorted by goals desc.
func GetTopScorers(league string, limit int) ([]PlayerStats, error) {
	s, err := LoadLeagueStats(league)
	if err != nil {
		return nil, err
	}
	out := make([]PlayerStats, len(s.TopScorers))
	copy(out, s.TopScorers)
	sort.Slice(out, func(i, j int) bool {
		if out[i].Goals == out[j].Goals {
			return out[i].Name < out[j].Name
		}
		return out[i].Goals > out[j].Goals
	})
	if limit > 0 && limit < len(out) {
		out = out[:limit]
	}
	return out, nil
}

// ListB2BGameIDs returns cached sorted game IDs.
func ListB2BGameIDs() []int {
	b2bIDsOnce.Do(func() {
		entries, err := fs.ReadDir(embeddedFS, "json/b2b/games")
		if err != nil {
			return
		}
		var ids []int
		for _, entry := range entries {
			if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".json") {
				continue
			}
			idStr := strings.TrimSuffix(entry.Name(), ".json")
			if id, err := strconv.Atoi(idStr); err == nil && id > 0 {
				ids = append(ids, id)
			}
		}
		sort.Slice(ids, func(i, j int) bool { return ids[i] > ids[j] })
		b2bIDsData = ids
	})
	return b2bIDsData
}

// GetB2BGame loads a single Box2Box game by ID.
func GetB2BGame(id int) (*B2BGame, error) {
	if id <= 0 {
		return nil, fmt.Errorf("invalid game ID: %d", id)
	}
	raw, err := fs.ReadFile(embeddedFS, path.Join("json", "b2b", "games", fmt.Sprintf("%d.json", id)))
	if err != nil {
		return nil, err
	}
	var payload struct {
		Remit [][]map[string]interface{} `json:"remit"`
	}
	if err := json.Unmarshal(raw, &payload); err != nil {
		return nil, err
	}
	return &B2BGame{ID: id, Remit: payload.Remit}, nil
}

// GetRandomB2BGame picks a random Box2Box game.
func GetRandomB2BGame() (*B2BGame, error) {
	ids := ListB2BGameIDs()
	if len(ids) == 0 {
		return nil, errors.New("no games available")
	}
	return GetB2BGame(ids[rand.IntN(len(ids))])
}

// GetB2BPlayersJSON returns raw players.json for Box2Box.
func GetB2BPlayersJSON() ([]byte, error) {
	return fs.ReadFile(embeddedFS, "json/b2b/players/players.json")
}

// GetB2BGameDataJSON returns raw gameData.json (91 category definitions) for Box2Box.
func GetB2BGameDataJSON() ([]byte, error) {
	return fs.ReadFile(embeddedFS, "json/b2b/gameData.json")
}
