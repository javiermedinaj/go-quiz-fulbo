package route

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"go-quiz-fulbo/internal/data"
)

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func GET(w http.ResponseWriter, r *http.Request) {
	p := strings.TrimPrefix(r.URL.Path, "/api/")
	p = strings.TrimSuffix(p, "/")
	parts := strings.Split(p, "/")

	switch {
	case p == "health":
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "runtime": "go"})

	case len(parts) == 2 && parts[0] == "list":
		league := parts[1]
		teams, err := data.ListTeams(league)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"league": league, "teams": teams})

	case len(parts) == 3 && parts[0] == "get":
		raw, err := data.GetTeamJSON(parts[1], parts[2])
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "public, max-age=3600, s-maxage=86400")
		_, _ = w.Write(raw)

	case p == "players/random":
		count := 30
		if c := r.URL.Query().Get("count"); c != "" {
			if n, err := strconv.Atoi(c); err == nil && n > 0 {
				count = n
			}
		}
		players := data.RandomPlayers(count, r.URL.Query().Get("league"))
		writeJSON(w, http.StatusOK, map[string]any{"players": players, "count": len(players)})

	case p == "players/photo":
		name := r.URL.Query().Get("name")
		if name == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "missing name parameter"})
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=86400, s-maxage=604800")
		writeJSON(w, http.StatusOK, data.ResolvePlayerPhoto(name))

	case p == "quiz/questions":
		count := 0
		if c := r.URL.Query().Get("count"); c != "" {
			if n, err := strconv.Atoi(c); err == nil && n > 0 {
				count = n
			}
		}
		questions, total, err := data.ShuffledQuestions(count)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"total": total, "returned": len(questions), "questions": questions})

	case len(parts) == 3 && parts[0] == "stats" && parts[2] == "anual":
		table, err := data.GetAnnualTable(parts[1])
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=1800, s-maxage=86400")
		writeJSON(w, http.StatusOK, map[string]any{"league": parts[1], "table": table, "count": len(table)})

	case len(parts) == 3 && parts[0] == "stats" && parts[2] == "goalscorer":
		limit := 50
		if l := r.URL.Query().Get("limit"); l != "" {
			if n, err := strconv.Atoi(l); err == nil && n > 0 {
				limit = n
			}
		}
		scorers, err := data.GetTopScorers(parts[1], limit)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=1800, s-maxage=86400")
		writeJSON(w, http.StatusOK, map[string]any{"league": parts[1], "scorers": scorers, "count": len(scorers)})

	case p == "b2b/game/random":
		game, err := data.GetRandomB2BGame()
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, game)

	case len(parts) == 3 && parts[0] == "b2b" && parts[1] == "game":
		id, err := strconv.Atoi(parts[2])
		if err != nil || id <= 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid game ID"})
			return
		}
		game, err := data.GetB2BGame(id)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "game not found"})
			return
		}
		writeJSON(w, http.StatusOK, game)

	case p == "b2b/players":
		raw, err := data.GetB2BPlayersJSON()
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "players file not found"})
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "public, max-age=3600, s-maxage=86400")
		_, _ = w.Write(raw)

	case p == "b2b/gamedata":
		raw, err := data.GetB2BGameDataJSON()
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "gameData file not found"})
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "public, max-age=3600, s-maxage=86400")
		_, _ = w.Write(raw)

	case p == "matches/today":
		res, err := data.FetchLiveMatches(r.URL.Query().Get("day"))
		if err != nil {
			writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=60, s-maxage=60, stale-while-revalidate=120")
		writeJSON(w, http.StatusOK, res)

	case p == "matches/highlight":
		slug := r.URL.Query().Get("slug")
		id := r.URL.Query().Get("id")
		if slug == "" || id == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "missing slug or id"})
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=3600, s-maxage=21600")
		writeJSON(w, http.StatusOK, data.FetchMatchHighlight(slug, id))

	case len(parts) == 3 && parts[0] == "matches" && parts[1] == "league":
		res, err := data.FetchLeagueFixture(parts[2], r.URL.Query().Get("round"))
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=120, s-maxage=120, stale-while-revalidate=300")
		writeJSON(w, http.StatusOK, res)

	case p == "missing-11/random":
		res, err := data.GetRandomMissing11()
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, res)

	case p == "transfers":
		res, err := data.FetchTopTransfers(r.URL.Query().Get("mode"), r.URL.Query().Get("league"))
		if err != nil {
			writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
			return
		}
		w.Header().Set("Cache-Control", "public, max-age=1800, s-maxage=1800, stale-while-revalidate=3600")
		writeJSON(w, http.StatusOK, res)

	default:
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "endpoint not found"})
	}
}
