package b2b

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"sync"
)

// Game representa un juego BOX2BOX
type Game struct {
	ID    int                        `json:"id"`
	Remit [][]map[string]interface{} `json:"remit"`
}

// Repository maneja el acceso a los datos de juegos BOX2BOX
type Repository struct {
	mu       sync.RWMutex
	gamesDir string
}

// NewRepository crea un nuevo repositorio de juegos BOX2BOX
func NewRepository(gamesDir string) *Repository {
	return &Repository{
		gamesDir: gamesDir,
	}
}

// ListGameIDs devuelve solo los IDs disponibles ordenados de forma descendente, sin leer cada JSON.
func (r *Repository) ListGameIDs() ([]int, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return r.listGameIDsLocked()
}

func (r *Repository) listGameIDsLocked() ([]int, error) {
	entries, err := os.ReadDir(r.gamesDir)
	if err != nil {
		if os.IsNotExist(err) {
			return []int{}, nil
		}
		return nil, err
	}

	var ids []int
	for _, entry := range entries {
		if entry.IsDir() || filepath.Ext(entry.Name()) != ".json" {
			continue
		}
		idStr := entry.Name()[:len(entry.Name())-5]
		id, err := strconv.Atoi(idStr)
		if err != nil || id <= 0 {
			continue
		}
		ids = append(ids, id)
	}

	sort.Slice(ids, func(i, j int) bool {
		return ids[i] > ids[j]
	})
	return ids, nil
}

// ListGames lista todos los juegos disponibles
func (r *Repository) ListGames() ([]Game, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	ids, err := r.listGameIDsLocked()
	if err != nil {
		return nil, err
	}

	games := make([]Game, 0, len(ids))
	for _, id := range ids {
		game, err := r.getGameLocked(id)
		if err != nil {
			continue
		}
		games = append(games, *game)
	}

	return games, nil
}

// GetGame obtiene un juego por su ID
func (r *Repository) GetGame(id int) (*Game, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	return r.getGameLocked(id)
}

func (r *Repository) getGameLocked(id int) (*Game, error) {
	if id <= 0 {
		return nil, fmt.Errorf("invalid game ID: %d", id)
	}
	gamePath := filepath.Join(r.gamesDir, fmt.Sprintf("%d.json", id))

	raw, err := os.ReadFile(gamePath)
	if err != nil {
		return nil, err
	}

	var gameData map[string]interface{}
	if err := json.Unmarshal(raw, &gameData); err != nil {
		return nil, err
	}

	game := &Game{
		ID:    id,
		Remit: [][]map[string]interface{}{},
	}

	// Extraer el campo "remit"
	if remitRaw, ok := gameData["remit"].([]interface{}); ok {
		for _, categoryRaw := range remitRaw {
			if categoryArray, ok := categoryRaw.([]interface{}); ok {
				category := []map[string]interface{}{}
				for _, itemRaw := range categoryArray {
					if item, ok := itemRaw.(map[string]interface{}); ok {
						category = append(category, item)
					}
				}
				game.Remit = append(game.Remit, category)
			}
		}
	}

	return game, nil
}

// SaveGame guarda un juego
func (r *Repository) SaveGame(game *Game) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if game.ID <= 0 {
		return fmt.Errorf("invalid game ID: %d", game.ID)
	}
	if err := os.MkdirAll(r.gamesDir, 0o755); err != nil {
		return err
	}

	gamePath := filepath.Join(r.gamesDir, fmt.Sprintf("%d.json", game.ID))

	// Convertir a formato JSON original
	gameData := map[string]interface{}{
		"remit": game.Remit,
	}

	raw, err := json.Marshal(gameData)
	if err != nil {
		return err
	}

	return os.WriteFile(gamePath, raw, 0o644)
}

// DeleteGame elimina un juego
func (r *Repository) DeleteGame(id int) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if id <= 0 {
		return fmt.Errorf("invalid game ID: %d", id)
	}
	gamePath := filepath.Join(r.gamesDir, fmt.Sprintf("%d.json", id))
	return os.Remove(gamePath)
}

// GameExists verifica si un juego existe
func (r *Repository) GameExists(id int) bool {
	r.mu.RLock()
	defer r.mu.RUnlock()

	if id <= 0 {
		return false
	}
	gamePath := filepath.Join(r.gamesDir, fmt.Sprintf("%d.json", id))
	_, err := os.Stat(gamePath)
	return err == nil
}

