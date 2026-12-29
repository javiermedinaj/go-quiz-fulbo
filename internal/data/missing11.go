package data

import (
	"encoding/json"
	"errors"
	"io/fs"
	"math/rand/v2"
	"path"
	"sort"
	"strconv"
	"strings"
	"sync"
)

type Missing11Response struct {
	ID       int             `json:"id"`
	GameData json.RawMessage `json:"gameData"`
}

var (
	missing11IDsOnce sync.Once
	missing11IDs     []int
)

// ListMissing11IDs returns sorted IDs of embedded Missing 11 matches.
func ListMissing11IDs() []int {
	missing11IDsOnce.Do(func() {
		entries, err := fs.ReadDir(embeddedFS, "json/missing11")
		if err != nil {
			return
		}
		ids := make([]int, 0, len(entries))
		for _, entry := range entries {
			if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".json") {
				continue
			}
			if id, err := strconv.Atoi(strings.TrimSuffix(entry.Name(), ".json")); err == nil && id > 0 {
				ids = append(ids, id)
			}
		}
		sort.Ints(ids)
		missing11IDs = ids
	})
	return missing11IDs
}

// GetRandomMissing11 returns a random embedded Missing 11 classic match.
func GetRandomMissing11() (*Missing11Response, error) {
	ids := ListMissing11IDs()
	if len(ids) == 0 {
		return nil, errors.New("no missing-11 games available")
	}
	id := ids[rand.IntN(len(ids))]
	raw, err := fs.ReadFile(embeddedFS, path.Join("json", "missing11", strconv.Itoa(id)+".json"))
	if err != nil {
		return nil, err
	}
	var payload struct {
		GameData json.RawMessage `json:"gameData"`
	}
	if err := json.Unmarshal(raw, &payload); err != nil {
		return nil, err
	}
	return &Missing11Response{ID: id, GameData: payload.GameData}, nil
}
