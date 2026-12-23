package stats

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLoadLeagueStatsRejectsPathTraversal(t *testing.T) {
	repo := NewRepository(t.TempDir())
	for _, bad := range []string{"../secret", "a/b", "premier;rm", ""} {
		if _, err := repo.LoadLeagueStats(bad); err == nil {
			t.Errorf("expected error for invalid league %q, got nil", bad)
		}
	}
}

func TestGetAnnualTableAndTopScorers(t *testing.T) {
	dir := t.TempDir()
	sample := `{
		"league": "premier",
		"teams": [
			{"name": "Team B", "position": 2, "points": 70},
			{"name": "Team A", "position": 1, "points": 80}
		],
		"top_scorers": [
			{"id": "1", "name": "Player B", "goals": 15},
			{"id": "2", "name": "Player A", "goals": 22},
			{"id": "3", "name": "Player C", "goals": 15}
		]
	}`
	if err := os.WriteFile(filepath.Join(dir, "premier_stats.json"), []byte(sample), 0o644); err != nil {
		t.Fatal(err)
	}

	repo := NewRepository(dir)
	table, err := repo.GetAnnualTable("premier")
	if err != nil {
		t.Fatalf("GetAnnualTable failed: %v", err)
	}
	if len(table) != 2 || table[0].Name != "Team A" {
		t.Fatalf("unexpected table order: %+v", table)
	}

	scorers, err := repo.GetTopScorers("premier", 2)
	if err != nil {
		t.Fatalf("GetTopScorers failed: %v", err)
	}
	if len(scorers) != 2 || scorers[0].Name != "Player A" || scorers[1].Name != "Player B" {
		t.Fatalf("unexpected scorers: %+v", scorers)
	}
}
