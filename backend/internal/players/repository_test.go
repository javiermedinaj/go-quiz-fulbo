package players

import (
	"testing"
)

func TestEnsureTeamFilename(t *testing.T) {
	repo := NewRepository(map[string]string{})

	tests := []struct {
		input   string
		want    string
		wantErr bool
	}{
		{"real-madrid", "real-madrid.json", false},
		{"  FC-Barcelona.JSON ", "fc-barcelona.json", false},
		{"", "", true},
		{"../secret", "", true},
		{"dir/team.json", "", true},
		{"team..json", "", true},
	}

	for _, tc := range tests {
		got, err := repo.EnsureTeamFilename(tc.input)
		if (err != nil) != tc.wantErr {
			t.Errorf("EnsureTeamFilename(%q) err=%v, wantErr=%v", tc.input, err, tc.wantErr)
			continue
		}
		if got != tc.want {
			t.Errorf("EnsureTeamFilename(%q) = %q, want %q", tc.input, got, tc.want)
		}
	}
}

func TestNormalizeKeyAndFilter(t *testing.T) {
	if got := NormalizeKey("  Ángel Di María "); got != "angel di maria" {
		t.Fatalf("NormalizeKey unexpected result: %q", got)
	}

	players := []Player{
		{ID: "1", Name: "Ángel Di María"},
		{ID: "2", Name: "Lionel Messi"},
	}
	filtered := FilterPlayersByName(players, "di maria")
	if len(filtered) != 1 || filtered[0].ID != "1" {
		t.Fatalf("FilterPlayersByName returned %+v", filtered)
	}
}

func TestPlayerCRUDAndTransfer(t *testing.T) {
	dirA := t.TempDir()
	dirB := t.TempDir()
	repo := NewRepository(map[string]string{"liga_a": dirA, "liga_b": dirB})

	err := repo.AppendPlayer("liga_a", "team-a.json", Player{ID: "p1", Name: "Julián Álvarez"})
	if err != nil {
		t.Fatalf("AppendPlayer failed: %v", err)
	}

	err = repo.UpdatePlayer("liga_a", "team-a.json", "p1", Player{Name: "Julian Alvarez Updated"})
	if err != nil {
		t.Fatalf("UpdatePlayer failed: %v", err)
	}

	dataA, _, err := repo.LoadTeam("liga_a", "team-a.json")
	if err != nil || len(dataA.Players) != 1 || dataA.Players[0].Name != "Julian Alvarez Updated" {
		t.Fatalf("unexpected data after update: %+v, err=%v", dataA, err)
	}

	rec, err := repo.TransferPlayer("liga_a", "team-a.json", "liga_b", "team-b.json", "p1")
	if err != nil {
		t.Fatalf("TransferPlayer failed: %v", err)
	}
	if rec.League != "liga_b" || rec.TeamFile != "team-b.json" {
		t.Fatalf("unexpected transfer record: %+v", rec)
	}

	if _, err := repo.DeletePlayer("liga_b", "team-b.json", "p1"); err != nil {
		t.Fatalf("DeletePlayer failed: %v", err)
	}
	dataB, _, _ := repo.LoadTeam("liga_b", "team-b.json")
	if len(dataB.Players) != 0 {
		t.Fatalf("expected 0 players after delete, got %d", len(dataB.Players))
	}
}
