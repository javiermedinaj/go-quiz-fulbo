package data

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"sync"
	"time"
)

var (
	nextDataRe = regexp.MustCompile(`(?s)<script id="__NEXT_DATA__" type="application/json">(.*?)</script>`)
	videoIDRe  = regexp.MustCompile(`"video_id":"([A-Za-z0-9_-]{11})"`)
	safeSlugRe = regexp.MustCompile(`^[a-zA-Z0-9_-]+$`)
)

type LiveMatch struct {
	ID            string   `json:"id"`
	URLName       string   `json:"urlName"`
	Round         string   `json:"round"`
	HomeName      string   `json:"homeName"`
	HomeShort     string   `json:"homeShort"`
	HomeLogo      string   `json:"homeLogo"`
	AwayName      string   `json:"awayName"`
	AwayShort     string   `json:"awayShort"`
	AwayLogo      string   `json:"awayLogo"`
	HomeScore     *int     `json:"homeScore"`
	AwayScore     *int     `json:"awayScore"`
	StatusEnum    int      `json:"statusEnum"` // 1=Prog, 2=En vivo, 3=Finalizado
	StatusText    string   `json:"statusText"`
	StartTime     string   `json:"startTime"`
	GameTime      string   `json:"gameTime"`
	TVNetworks    []string `json:"tvNetworks"`
	PromiedosURL  string   `json:"promiedosUrl"`
	HighlightsURL string   `json:"highlightsUrl"`
}

type GoalEvent struct {
	Player string `json:"player"`
	Minute string `json:"minute"`
}

type MatchStat struct {
	Name        string    `json:"name"`
	HomeValue   string    `json:"homeValue"`
	AwayValue   string    `json:"awayValue"`
	HomePercent float64   `json:"homePercent"`
	AwayPercent float64   `json:"awayPercent"`
}

type LineupPlayer struct {
	Number    int    `json:"number"`
	Name      string `json:"name"`
	ShortName string `json:"shortName"`
	Position  string `json:"position"`
	IsCaptain bool   `json:"isCaptain"`
}

type HighlightResult struct {
	VideoID    string         `json:"videoId"`
	EmbedURL   string         `json:"embedUrl"`
	WatchURL   string         `json:"watchUrl"`
	HomeGoals  []GoalEvent    `json:"homeGoals"`
	AwayGoals  []GoalEvent    `json:"awayGoals"`
	Stats      []MatchStat    `json:"stats"`
	HomeLineup []LineupPlayer `json:"homeLineup"`
	AwayLineup []LineupPlayer `json:"awayLineup"`
	Found      bool           `json:"found"`
}

type LiveLeague struct {
	Name    string      `json:"name"`
	Matches []LiveMatch `json:"matches"`
}

type LiveMatchesResponse struct {
	UpdatedAt string       `json:"updatedAt"`
	SourceURL string       `json:"sourceUrl"`
	Leagues   []LiveLeague `json:"leagues"`
}

type liveCacheEntry struct {
	res     *LiveMatchesResponse
	expires time.Time
}

var (
	liveMu    sync.RWMutex
	liveCache = make(map[string]liveCacheEntry)

	highlightMu    sync.RWMutex
	highlightCache = make(map[string]HighlightResult)
)

// FetchMatchHighlight extracts the embedded YouTube video_id from a Promiedos game page.
func FetchMatchHighlight(slug, id string) HighlightResult {
	if !safeSlugRe.MatchString(slug) || !safeSlugRe.MatchString(id) {
		return HighlightResult{Found: false}
	}
	cacheKey := slug + "/" + id
	highlightMu.RLock()
	if cached, ok := highlightCache[cacheKey]; ok {
		highlightMu.RUnlock()
		return cached
	}
	highlightMu.RUnlock()

	pageURL := fmt.Sprintf("https://www.promiedos.com.ar/game/%s/%s", slug, id)
	req, err := http.NewRequest(http.MethodGet, pageURL, nil)
	if err != nil {
		return HighlightResult{Found: false}
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36")
	req.Header.Set("Accept-Language", "es-ES,es;q=0.9")

	client := &http.Client{Timeout: 8 * time.Second}
	resp, err := client.Do(req)
	if err != nil || resp.StatusCode != http.StatusOK {
		if resp != nil {
			_ = resp.Body.Close()
		}
		return HighlightResult{Found: false}
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return HighlightResult{Found: false}
	}

	res := HighlightResult{
		Found:      false,
		HomeGoals:  []GoalEvent{},
		AwayGoals:  []GoalEvent{},
		Stats:      []MatchStat{},
		HomeLineup: []LineupPlayer{},
		AwayLineup: []LineupPlayer{},
	}

	if m := videoIDRe.FindSubmatch(body); len(m) >= 2 {
		vid := string(m[1])
		res.VideoID = vid
		res.EmbedURL = "https://www.youtube.com/embed/" + vid
		res.WatchURL = "https://www.youtube.com/watch?v=" + vid
		res.Found = true
	}

	if ndm := nextDataRe.FindSubmatch(body); len(ndm) >= 2 {
		var gnd struct {
			Props struct {
				PageProps struct {
					InitialData struct {
						Game struct {
							Teams []struct {
								Goals []struct {
									PlayerName    string `json:"player_name"`
									PlayerSname   string `json:"player_sname"`
									TimeToDisplay string `json:"time_to_display"`
								} `json:"goals"`
							} `json:"teams"`
							Statistics []struct {
								Name        string    `json:"name"`
								Values      []string  `json:"values"`
								Percentages []float64 `json:"percentages"`
							} `json:"statistics"`
							Players struct {
								Lineups struct {
									Teams []struct {
										Starting []struct {
											JerseyNum       int    `json:"jersey_num"`
											Name            string `json:"name"`
											PlayerShortName string `json:"player_short_name"`
											Position        string `json:"position"`
											IsCaptain       bool   `json:"is_captain"`
										} `json:"starting"`
									} `json:"teams"`
								} `json:"lineups"`
							} `json:"players"`
						} `json:"game"`
					} `json:"initialData"`
				} `json:"pageProps"`
			} `json:"props"`
		}
		if json.Unmarshal(ndm[1], &gnd) == nil {
			game := gnd.Props.PageProps.InitialData.Game
			if len(game.Teams) >= 2 {
				for _, g := range game.Teams[0].Goals {
					name := g.PlayerSname
					if name == "" {
						name = g.PlayerName
					}
					if name != "" {
						res.HomeGoals = append(res.HomeGoals, GoalEvent{Player: name, Minute: g.TimeToDisplay})
					}
				}
				for _, g := range game.Teams[1].Goals {
					name := g.PlayerSname
					if name == "" {
						name = g.PlayerName
					}
					if name != "" {
						res.AwayGoals = append(res.AwayGoals, GoalEvent{Player: name, Minute: g.TimeToDisplay})
					}
				}
			}
			for _, st := range game.Statistics {
				if len(st.Values) < 2 {
					continue
				}
				hp, ap := 0.5, 0.5
				if len(st.Percentages) >= 2 {
					hp, ap = st.Percentages[0], st.Percentages[1]
				}
				res.Stats = append(res.Stats, MatchStat{
					Name:        st.Name,
					HomeValue:   st.Values[0],
					AwayValue:   st.Values[1],
					HomePercent: hp,
					AwayPercent: ap,
				})
			}
			if len(game.Players.Lineups.Teams) >= 2 {
				for _, p := range game.Players.Lineups.Teams[0].Starting {
					res.HomeLineup = append(res.HomeLineup, LineupPlayer{
						Number:    p.JerseyNum,
						Name:      p.Name,
						ShortName: p.PlayerShortName,
						Position:  p.Position,
						IsCaptain: p.IsCaptain,
					})
				}
				for _, p := range game.Players.Lineups.Teams[1].Starting {
					res.AwayLineup = append(res.AwayLineup, LineupPlayer{
						Number:    p.JerseyNum,
						Name:      p.Name,
						ShortName: p.PlayerShortName,
						Position:  p.Position,
						IsCaptain: p.IsCaptain,
					})
				}
			}
		}
	}

	highlightMu.Lock()
	highlightCache[cacheKey] = res
	highlightMu.Unlock()
	return res
}

var leaguePromiedosURLs = map[string]struct {
	Name string
	Code string
	URL  string
}{
	"premier":    {Name: "Premier League", Code: "h", URL: "https://www.promiedos.com.ar/league/premier-league/h"},
	"laliga":     {Name: "LaLiga", Code: "bb", URL: "https://www.promiedos.com.ar/league/laliga/bb"},
	"seriea":     {Name: "Serie A", Code: "bh", URL: "https://www.promiedos.com.ar/league/serie-a/bh"},
	"bundesliga": {Name: "Bundesliga", Code: "cf", URL: "https://www.promiedos.com.ar/league/bundesliga/cf"},
	"ligue1":     {Name: "Ligue 1", Code: "df", URL: "https://www.promiedos.com.ar/league/ligue-1/df"},
	"argentina":  {Name: "Liga Argentina", Code: "hc", URL: "https://www.promiedos.com.ar/league/liga-profesional/hc"},
}

type RoundOption struct {
	Key      string `json:"key"`
	Name     string `json:"name"`
	Selected bool   `json:"selected"`
}

type LeagueFixtureResponse struct {
	League    string        `json:"league"`
	Name      string        `json:"name"`
	Round     string        `json:"round"`
	RoundKey  string        `json:"roundKey"`
	Rounds    []RoundOption `json:"rounds"`
	Matches   []LiveMatch   `json:"matches"`
	UpdatedAt string        `json:"updatedAt"`
}

type leagueFixtureCacheEntry struct {
	res     *LeagueFixtureResponse
	expires time.Time
}

var (
	fixtureMu    sync.RWMutex
	fixtureCache = make(map[string]leagueFixtureCacheEntry)
)

type promiedosRawGame struct {
	ID             string `json:"id"`
	StageRoundName string `json:"stage_round_name"`
	URLName        string `json:"url_name"`
	StartTime      string `json:"start_time"`
	GameTimeDisp   string `json:"game_time_to_display"`
	Scores         []float64 `json:"scores"`
	Status         struct {
		Enum      int    `json:"enum"`
		Name      string `json:"name"`
		ShortName string `json:"short_name"`
	} `json:"status"`
	Teams []struct {
		ID        string `json:"id"`
		Name      string `json:"name"`
		ShortName string `json:"short_name"`
	} `json:"teams"`
	TVNetworks []struct {
		Name string `json:"name"`
	} `json:"tv_networks"`
}

func mapPromiedosGames(rawGames []promiedosRawGame, fallbackURL string) []LiveMatch {
	matches := make([]LiveMatch, 0, len(rawGames))
	for _, g := range rawGames {
		if len(g.Teams) < 2 {
			continue
		}
		home, away := g.Teams[0], g.Teams[1]
		var hs, as *int
		if len(g.Scores) >= 2 {
			h, a := int(g.Scores[0]), int(g.Scores[1])
			hs, as = &h, &a
		}
		tvs := make([]string, 0, len(g.TVNetworks))
		seen := map[string]bool{}
		for _, tv := range g.TVNetworks {
			n := strings.TrimSpace(tv.Name)
			if n != "" && !seen[n] {
				seen[n] = true
				tvs = append(tvs, n)
			}
		}
		statusText := g.Status.ShortName
		if statusText == "" {
			statusText = g.Status.Name
		}
		promURL := fallbackURL
		if g.URLName != "" && g.ID != "" {
			promURL = fmt.Sprintf("https://www.promiedos.com.ar/game/%s/%s", g.URLName, g.ID)
		}
		ytQuery := fmt.Sprintf("ESPN %s vs %s resumen", home.Name, away.Name)
		matches = append(matches, LiveMatch{
			ID:            g.ID,
			URLName:       g.URLName,
			Round:         g.StageRoundName,
			HomeName:      home.Name,
			HomeShort:     home.ShortName,
			HomeLogo:      fmt.Sprintf("https://api.promiedos.com.ar/images/team/%s/1", home.ID),
			AwayName:      away.Name,
			AwayShort:     away.ShortName,
			AwayLogo:      fmt.Sprintf("https://api.promiedos.com.ar/images/team/%s/1", away.ID),
			HomeScore:     hs,
			AwayScore:     as,
			StatusEnum:    g.Status.Enum,
			StatusText:    statusText,
			StartTime:     g.StartTime,
			GameTime:      g.GameTimeDisp,
			TVNetworks:    tvs,
			PromiedosURL:  promURL,
			HighlightsURL: "https://www.youtube.com/results?search_query=" + url.QueryEscape(ytQuery),
		})
	}
	return matches
}

// FetchLeagueFixture scrapes a league's rounds and either the current round or a requested roundKey.
func FetchLeagueFixture(league, roundKey string) (*LeagueFixtureResponse, error) {
	key := strings.ToLower(strings.TrimSpace(league))
	meta, ok := leaguePromiedosURLs[key]
	if !ok {
		return nil, fmt.Errorf("unsupported league: %s", league)
	}
	cleanRound := strings.TrimSpace(roundKey)
	if cleanRound != "" && !safeSlugRe.MatchString(cleanRound) {
		return nil, fmt.Errorf("invalid round key")
	}

	cacheKey := key + ":" + cleanRound
	fixtureMu.RLock()
	if entry, found := fixtureCache[cacheKey]; found && time.Now().Before(entry.expires) {
		fixtureMu.RUnlock()
		return entry.res, nil
	}
	fixtureMu.RUnlock()

	client := &http.Client{Timeout: 10 * time.Second}

	// If a specific round is requested, fetch the lightweight JSON endpoint directly.
	if cleanRound != "" {
		apiURL := fmt.Sprintf("https://api.promiedos.com.ar/league/games/%s/%s", meta.Code, cleanRound)
		req, err := http.NewRequest(http.MethodGet, apiURL, nil)
		if err != nil {
			return nil, err
		}
		req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36")
		req.Header.Set("Referer", "https://www.promiedos.com.ar/")
		req.Header.Set("Origin", "https://www.promiedos.com.ar")

		resp, err := client.Do(req)
		if err != nil {
			return nil, err
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			return nil, fmt.Errorf("promiedos round API returned status %d", resp.StatusCode)
		}
		var payload struct {
			Games []promiedosRawGame `json:"games"`
		}
		if err := json.NewDecoder(resp.Body).Decode(&payload); err != nil {
			return nil, err
		}
		roundName := ""
		if len(payload.Games) > 0 {
			roundName = payload.Games[0].StageRoundName
		}
		res := &LeagueFixtureResponse{
			League:    key,
			Name:      meta.Name,
			Round:     roundName,
			RoundKey:  cleanRound,
			Matches:   mapPromiedosGames(payload.Games, meta.URL),
			UpdatedAt: time.Now().Format(time.RFC3339),
		}
		fixtureMu.Lock()
		fixtureCache[cacheKey] = leagueFixtureCacheEntry{res: res, expires: time.Now().Add(2 * time.Minute)}
		fixtureMu.Unlock()
		return res, nil
	}

	req, err := http.NewRequest(http.MethodGet, meta.URL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36")
	req.Header.Set("Accept-Language", "es-ES,es;q=0.9")

	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("promiedos returned status %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	m := nextDataRe.FindSubmatch(body)
	if len(m) < 2 {
		return nil, fmt.Errorf("__NEXT_DATA__ not found")
	}

	var nd struct {
		Props struct {
			PageProps struct {
				Data struct {
					Games struct {
						Filters []struct {
							Key      string             `json:"key"`
							Name     string             `json:"name"`
							Selected bool               `json:"selected"`
							Games    []promiedosRawGame `json:"games"`
						} `json:"filters"`
					} `json:"games"`
				} `json:"data"`
			} `json:"pageProps"`
		} `json:"props"`
	}
	if err := json.Unmarshal(m[1], &nd); err != nil {
		return nil, err
	}

	rounds := make([]RoundOption, 0, len(nd.Props.PageProps.Data.Games.Filters))
	roundName := ""
	selectedKey := ""
	var rawGames []promiedosRawGame

	for _, f := range nd.Props.PageProps.Data.Games.Filters {
		if f.Key == "" || f.Key == "latest" {
			continue
		}
		rounds = append(rounds, RoundOption{Key: f.Key, Name: f.Name, Selected: f.Selected})
		if f.Selected && len(f.Games) > 0 {
			roundName = f.Name
			selectedKey = f.Key
			rawGames = f.Games
		}
	}
	if len(rawGames) == 0 {
		for _, f := range nd.Props.PageProps.Data.Games.Filters {
			if len(f.Games) > 0 {
				roundName = f.Name
				selectedKey = f.Key
				rawGames = f.Games
				break
			}
		}
	}

	res := &LeagueFixtureResponse{
		League:    key,
		Name:      meta.Name,
		Round:     roundName,
		RoundKey:  selectedKey,
		Rounds:    rounds,
		Matches:   mapPromiedosGames(rawGames, meta.URL),
		UpdatedAt: time.Now().Format(time.RFC3339),
	}

	fixtureMu.Lock()
	fixtureCache[cacheKey] = leagueFixtureCacheEntry{res: res, expires: time.Now().Add(2 * time.Minute)}
	fixtureMu.Unlock()
	return res, nil
}

// FetchLiveMatches scrapes today's, yesterday's, or tomorrow's matches from Promiedos __NEXT_DATA__ (60s cache).
func FetchLiveMatches(day string) (*LiveMatchesResponse, error) {
	normDay := "hoy"
	targetURL := "https://www.promiedos.com.ar/"
	switch strings.ToLower(day) {
	case "ayer":
		normDay = "ayer"
		targetURL = "https://www.promiedos.com.ar/ayer"
	case "manana", "mañana":
		normDay = "manana"
		art := time.FixedZone("ART", -3*3600)
		tomorrow := time.Now().In(art).AddDate(0, 0, 1).Format("02-01-2006")
		targetURL = fmt.Sprintf("https://www.promiedos.com.ar/games/%s", tomorrow)
	}

	liveMu.RLock()
	if entry, ok := liveCache[normDay]; ok && time.Now().Before(entry.expires) {
		liveMu.RUnlock()
		return entry.res, nil
	}
	liveMu.RUnlock()

	req, err := http.NewRequest(http.MethodGet, targetURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36")
	req.Header.Set("Accept-Language", "es-ES,es;q=0.9")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("promiedos returned status %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	m := nextDataRe.FindSubmatch(body)
	if len(m) < 2 {
		return nil, fmt.Errorf("__NEXT_DATA__ not found in Promiedos HTML")
	}

	var nd struct {
		Props struct {
			PageProps struct {
				Data struct {
					Leagues []struct {
						Name  string `json:"name"`
						Games []struct {
							ID             string `json:"id"`
							StageRoundName string `json:"stage_round_name"`
							URLName        string `json:"url_name"`
							StartTime      string `json:"start_time"`
							GameTimeDisp   string `json:"game_time_to_display"`
							Scores         []float64 `json:"scores"`
							Status         struct {
								Enum      int    `json:"enum"`
								Name      string `json:"name"`
								ShortName string `json:"short_name"`
							} `json:"status"`
							Teams []struct {
								ID        string `json:"id"`
								Name      string `json:"name"`
								ShortName string `json:"short_name"`
							} `json:"teams"`
							TVNetworks []struct {
								Name string `json:"name"`
							} `json:"tv_networks"`
						} `json:"games"`
					} `json:"leagues"`
				} `json:"data"`
			} `json:"pageProps"`
		} `json:"props"`
	}
	if err := json.Unmarshal(m[1], &nd); err != nil {
		return nil, err
	}

	leagues := make([]LiveLeague, 0, len(nd.Props.PageProps.Data.Leagues))
	for _, lg := range nd.Props.PageProps.Data.Leagues {
		matches := make([]LiveMatch, 0, len(lg.Games))
		for _, g := range lg.Games {
			if len(g.Teams) < 2 {
				continue
			}
			home := g.Teams[0]
			away := g.Teams[1]

			var hs, as *int
			if len(g.Scores) >= 2 {
				h, a := int(g.Scores[0]), int(g.Scores[1])
				hs, as = &h, &a
			}

			tvs := make([]string, 0, len(g.TVNetworks))
			seen := map[string]bool{}
			for _, tv := range g.TVNetworks {
				n := strings.TrimSpace(tv.Name)
				if n != "" && !seen[n] {
					seen[n] = true
					tvs = append(tvs, n)
				}
			}

			statusText := g.Status.ShortName
			if statusText == "" {
				statusText = g.Status.Name
			}

			promURL := "https://www.promiedos.com.ar/"
			if g.URLName != "" && g.ID != "" {
				promURL = fmt.Sprintf("https://www.promiedos.com.ar/game/%s/%s", g.URLName, g.ID)
			}

			ytQuery := fmt.Sprintf("ESPN %s vs %s resumen", home.Name, away.Name)
			highlightsURL := "https://www.youtube.com/results?search_query=" + url.QueryEscape(ytQuery)

			matches = append(matches, LiveMatch{
				ID:            g.ID,
				URLName:       g.URLName,
				Round:         g.StageRoundName,
				HomeName:      home.Name,
				HomeShort:     home.ShortName,
				HomeLogo:      fmt.Sprintf("https://api.promiedos.com.ar/images/team/%s/1", home.ID),
				AwayName:      away.Name,
				AwayShort:     away.ShortName,
				AwayLogo:      fmt.Sprintf("https://api.promiedos.com.ar/images/team/%s/1", away.ID),
				HomeScore:     hs,
				AwayScore:     as,
				StatusEnum:    g.Status.Enum,
				StatusText:    statusText,
				StartTime:     g.StartTime,
				GameTime:      g.GameTimeDisp,
				TVNetworks:    tvs,
				PromiedosURL:  promURL,
				HighlightsURL: highlightsURL,
			})
		}
		if len(matches) > 0 {
			leagues = append(leagues, LiveLeague{Name: lg.Name, Matches: matches})
		}
	}

	result := &LiveMatchesResponse{
		UpdatedAt: time.Now().Format(time.RFC3339),
		SourceURL: targetURL,
		Leagues:   leagues,
	}

	liveMu.Lock()
	liveCache[normDay] = liveCacheEntry{res: result, expires: time.Now().Add(60 * time.Second)}
	liveMu.Unlock()

	return result, nil
}
