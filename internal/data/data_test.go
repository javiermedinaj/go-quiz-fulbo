package data

import "testing"

func TestEmbeddedDatasetsLoad(t *testing.T) {
	teams, err := ListTeams("premier")
	if err != nil || len(teams) == 0 {
		t.Fatalf("expected premier teams, got len=%d err=%v", len(teams), err)
	}

	players := RandomPlayers(15, "")
	if len(players) != 15 {
		t.Fatalf("expected 15 random players, got %d", len(players))
	}

	questions, total, err := ShuffledQuestions(5)
	if err != nil || total == 0 || len(questions) != 5 {
		t.Fatalf("expected 5 shuffled questions (total>0), got len=%d total=%d err=%v", len(questions), total, err)
	}

	table, err := GetAnnualTable("argentina")
	if err != nil || len(table) == 0 {
		t.Fatalf("expected argentina table, got len=%d err=%v", len(table), err)
	}

	game, err := GetRandomB2BGame()
	if err != nil || game.ID <= 0 {
		t.Fatalf("expected random b2b game, got %+v err=%v", game, err)
	}

	raw, err := GetB2BPlayersJSON()
	if err != nil || len(raw) == 0 {
		t.Fatalf("expected b2b players json, got len=%d err=%v", len(raw), err)
	}

	m11, err := GetRandomMissing11()
	if err != nil || m11.ID <= 0 || len(m11.GameData) == 0 {
		t.Fatalf("expected random missing-11 match, got %+v err=%v", m11, err)
	}
}
