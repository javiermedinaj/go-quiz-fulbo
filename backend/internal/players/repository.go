package players

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
	"unicode"

	"golang.org/x/text/transform"
	"golang.org/x/text/unicode/norm"
)

var validTeamFile = regexp.MustCompile(`^[A-Za-z0-9._\-]+\.json$`)

type Player struct {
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
	Team    string   `json:"team"`
	Players []Player `json:"players"`
}

type TeamInfo struct {
	File string `json:"file"`
	Team string `json:"team"`
}

type PlayerRecord struct {
	League   string `json:"league"`
	Team     string `json:"team"`
	TeamFile string `json:"teamFile"`
	Player   Player `json:"player"`
}

type Repository struct {
	mu      sync.RWMutex
	leagues map[string]string
}

func NewRepository(leagues map[string]string) *Repository {
	return &Repository{leagues: leagues}
}

func (r *Repository) LeagueDir(key string) (string, error) {
	dir, ok := r.leagues[key]
	if !ok {
		return "", fmt.Errorf("league not found")
	}
	return dir, nil
}

func (r *Repository) EnsureTeamFilename(input string) (string, error) {
	name := strings.TrimSpace(strings.ToLower(input))
	if name == "" {
		return "", errors.New("team is required")
	}
	if !strings.HasSuffix(name, ".json") {
		name += ".json"
	}
	if !validTeamFile.MatchString(name) || strings.Contains(name, "..") {
		return "", errors.New("invalid team name")
	}
	return name, nil
}

func (r *Repository) ListTeams(league string) ([]TeamInfo, error) {
	dir, err := r.LeagueDir(league)
	if err != nil {
		return nil, err
	}

	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}

	var teams []TeamInfo
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		name := entry.Name()
		if !strings.HasSuffix(strings.ToLower(name), ".json") {
			continue
		}

		display := strings.TrimSuffix(name, ".json")
		path := filepath.Join(dir, name)
		if raw, err := os.ReadFile(path); err == nil {
			var tmp map[string]any
			if json.Unmarshal(raw, &tmp) == nil {
				if t, ok := tmp["team"].(string); ok && strings.TrimSpace(t) != "" {
					display = t
				}
			}
		}

		teams = append(teams, TeamInfo{File: name, Team: display})
	}

	sort.Slice(teams, func(i, j int) bool {
		return strings.ToLower(teams[i].Team) < strings.ToLower(teams[j].Team)
	})
	return teams, nil
}

func (r *Repository) LoadTeam(league, teamParam string) (*TeamData, string, error) {
	dir, err := r.LeagueDir(league)
	if err != nil {
		return nil, "", err
	}

	teamFile, err := r.EnsureTeamFilename(teamParam)
	if err != nil {
		return nil, "", err
	}

	path := filepath.Join(dir, teamFile)
	payload := &TeamData{
		Team:    strings.TrimSuffix(teamFile, ".json"),
		Players: []Player{},
	}

	raw, err := os.ReadFile(path)
	if err != nil {
		if os.IsNotExist(err) {
			return payload, teamFile, nil
		}
		return nil, "", err
	}

	if err := json.Unmarshal(raw, payload); err != nil {
		return nil, "", err
	}

	if strings.TrimSpace(payload.Team) == "" {
		payload.Team = strings.TrimSuffix(teamFile, ".json")
	}

	return payload, teamFile, nil
}

func (r *Repository) SaveTeam(league, teamFile string, data *TeamData) error {
	dir, err := r.LeagueDir(league)
	if err != nil {
		return err
	}

	if data.Team == "" {
		data.Team = strings.TrimSuffix(teamFile, ".json")
	}

	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}

	path := filepath.Join(dir, teamFile)
	raw, err := json.MarshalIndent(data, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(path, raw, 0o644)
}

func (r *Repository) AppendPlayer(league, teamFile string, player Player) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	data, _, err := r.LoadTeam(league, teamFile)
	if err != nil {
		return err
	}

	if strings.TrimSpace(player.Name) == "" {
		return errors.New("player name required")
	}

	if player.ID == "" {
		player.ID = fmt.Sprintf("%d", time.Now().UnixNano())
	}

	data.Players = append(data.Players, player)
	return r.SaveTeam(league, teamFile, data)
}

func (r *Repository) UpdatePlayer(league, teamFile, playerID string, payload Player) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	data, _, err := r.LoadTeam(league, teamFile)
	if err != nil {
		return err
	}

	idx := findPlayerIndex(data.Players, playerID)
	if idx == -1 {
		return fmt.Errorf("player not found")
	}

	if payload.ID == "" {
		payload.ID = playerID
	}
	if payload.ID != playerID {
		return fmt.Errorf("payload id mismatch")
	}

	data.Players[idx] = payload
	return r.SaveTeam(league, teamFile, data)
}

func (r *Repository) DeletePlayer(league, teamFile, playerID string) (Player, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	data, _, err := r.LoadTeam(league, teamFile)
	if err != nil {
		return Player{}, err
	}

	idx := findPlayerIndex(data.Players, playerID)
	if idx == -1 {
		return Player{}, fmt.Errorf("player not found")
	}

	removed := data.Players[idx]
	data.Players = append(data.Players[:idx], data.Players[idx+1:]...)
	return removed, r.SaveTeam(league, teamFile, data)
}

func (r *Repository) TransferPlayer(sourceLeague, sourceTeamFile, targetLeague, targetTeamFile, playerID string) (PlayerRecord, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	sourceData, _, err := r.LoadTeam(sourceLeague, sourceTeamFile)
	if err != nil {
		return PlayerRecord{}, err
	}

	idx := findPlayerIndex(sourceData.Players, playerID)
	if idx == -1 {
		return PlayerRecord{}, fmt.Errorf("player not found in source team")
	}

	player := sourceData.Players[idx]
	sourceData.Players = append(sourceData.Players[:idx], sourceData.Players[idx+1:]...)

	targetData, _, err := r.LoadTeam(targetLeague, targetTeamFile)
	if err != nil {
		return PlayerRecord{}, err
	}
	targetData.Players = append(targetData.Players, player)

	if err := r.SaveTeam(sourceLeague, sourceTeamFile, sourceData); err != nil {
		return PlayerRecord{}, err
	}
	if err := r.SaveTeam(targetLeague, targetTeamFile, targetData); err != nil {
		return PlayerRecord{}, err
	}

	return PlayerRecord{
		League:   targetLeague,
		Team:     targetData.Team,
		TeamFile: targetTeamFile,
		Player:   player,
	}, nil
}

func (r *Repository) ListAllPlayers(search string, limit, offset int) ([]PlayerRecord, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	needle := NormalizeKey(search)
	if limit <= 0 {
		limit = 200
	}
	if offset < 0 {
		offset = 0
	}

	// Sort league keys for deterministic pagination order.
	leagueKeys := make([]string, 0, len(r.leagues))
	for k := range r.leagues {
		leagueKeys = append(leagueKeys, k)
	}
	sort.Strings(leagueKeys)

	var records []PlayerRecord
	for _, league := range leagueKeys {
		dir := r.leagues[league]
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			if entry.IsDir() || !strings.HasSuffix(strings.ToLower(entry.Name()), ".json") {
				continue
			}
			teamData, _, err := r.LoadTeam(league, entry.Name())
			if err != nil {
				continue
			}
			for _, player := range teamData.Players {
				if needle != "" && !strings.Contains(NormalizeKey(player.Name), needle) {
					continue
				}
				records = append(records, PlayerRecord{
					League:   league,
					Team:     teamData.Team,
					TeamFile: entry.Name(),
					Player:   player,
				})
				if len(records) >= offset+limit {
					return records[offset:], nil
				}
			}
		}
	}

	if offset >= len(records) {
		return []PlayerRecord{}, nil
	}
	return records[offset:], nil
}

func findPlayerIndex(players []Player, id string) int {
	for i, p := range players {
		if p.ID == id {
			return i
		}
	}
	return -1
}

func NormalizeKey(s string) string {
	s = strings.TrimSpace(strings.ToLower(s))
	if s == "" {
		return ""
	}

	transformer := transform.Chain(norm.NFD, transform.RemoveFunc(func(r rune) bool {
		return unicode.Is(unicode.Mn, r)
	}), norm.NFC)

	normalized, _, err := transform.String(transformer, s)
	if err != nil {
		return s
	}

	return normalized
}

func FilterPlayersByName(players []Player, search string) []Player {
	needle := NormalizeKey(search)
	if needle == "" {
		return players
	}

	filtered := make([]Player, 0, len(players))
	for _, player := range players {
		if strings.Contains(NormalizeKey(player.Name), needle) {
			filtered = append(filtered, player)
		}
	}
	return filtered
}
