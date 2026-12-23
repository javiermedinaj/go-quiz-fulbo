package b2b

import (
	"testing"
)

func TestB2BRepositoryCRUDAndListIDs(t *testing.T) {
	dir := t.TempDir()
	repo := NewRepository(dir)

	g1 := &Game{ID: 10, Remit: [][]map[string]interface{}{}}
	g2 := &Game{ID: 25, Remit: [][]map[string]interface{}{}}
	if err := repo.SaveGame(g1); err != nil {
		t.Fatalf("SaveGame g1 failed: %v", err)
	}
	if err := repo.SaveGame(g2); err != nil {
		t.Fatalf("SaveGame g2 failed: %v", err)
	}

	ids, err := repo.ListGameIDs()
	if err != nil {
		t.Fatalf("ListGameIDs failed: %v", err)
	}
	if len(ids) != 2 || ids[0] != 25 || ids[1] != 10 {
		t.Fatalf("unexpected ids: %v", ids)
	}

	if !repo.GameExists(10) || repo.GameExists(999) || repo.GameExists(-1) {
		t.Fatalf("GameExists returned unexpected value")
	}

	if err := repo.DeleteGame(10); err != nil {
		t.Fatalf("DeleteGame failed: %v", err)
	}
	if repo.GameExists(10) {
		t.Fatalf("expected game 10 to be deleted")
	}
}
