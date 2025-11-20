package b2b

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strconv"
)

// Game representa un juego BOX2BOX
type Game struct {
	ID    int                    `json:"id"`
	Remit [][]map[string]interface{} `json:"remit"`
}

// Repository maneja el acceso a los datos de juegos BOX2BOX
type Repository struct {
	gamesDir string
}

// NewRepository crea un nuevo repositorio de juegos BOX2BOX
func NewRepository(gamesDir string) *Repository {
	return &Repository{
		gamesDir: gamesDir,
	}
}

// ListGames lista todos los juegos disponibles
func (r *Repository) ListGames() ([]Game, error) {
	entries, err := os.ReadDir(r.gamesDir)
	if err != nil {
		if os.IsNotExist(err) {
			return []Game{}, nil
		}
		return nil, err
	}

	var games []Game
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		if filepath.Ext(entry.Name()) != ".json" {
			continue
		}

		// Extraer ID del nombre del archivo (ej: "757.json" -> 757)
		idStr := entry.Name()[:len(entry.Name())-5]
		id, err := strconv.Atoi(idStr)
		if err != nil {
			continue
		}

		game, err := r.GetGame(id)
		if err != nil {
			continue
		}

		games = append(games, *game)
	}

	// Ordenar por ID descendente (más recientes primero)
	sort.Slice(games, func(i, j int) bool {
		return games[i].ID > games[j].ID
	})

	return games, nil
}

// GetGame obtiene un juego por su ID
func (r *Repository) GetGame(id int) (*Game, error) {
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
	gamePath := filepath.Join(r.gamesDir, fmt.Sprintf("%d.json", id))
	return os.Remove(gamePath)
}

// GameExists verifica si un juego existe
func (r *Repository) GameExists(id int) bool {
	gamePath := filepath.Join(r.gamesDir, fmt.Sprintf("%d.json", id))
	_, err := os.Stat(gamePath)
	return err == nil
}

