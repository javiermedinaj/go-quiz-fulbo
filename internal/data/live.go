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

var nextDataRe = regexp.MustCompile(`(?s)<script id="__NEXT_DATA__" type="application/json">(.*?)</script>`)

type LiveMatch struct {
	ID            string   `json:"id"`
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

type LiveLeague struct {
	Name    string      `json:"name"`
	Matches []LiveMatch `json:"matches"`
}

type LiveMatchesResponse struct {
	UpdatedAt string       `json:"updatedAt"`
	SourceURL string       `json:"sourceUrl"`
	Leagues   []LiveLeague `json:"leagues"`
}

var (
	liveMu      sync.RWMutex
	liveCached  *LiveMatchesResponse
	liveExpires time.Time
)

// FetchLiveMatches scrapes today's matches from Promiedos __NEXT_DATA__ (60s in-memory cache).
func FetchLiveMatches() (*LiveMatchesResponse, error) {
	liveMu.RLock()
	if liveCached != nil && time.Now().Before(liveExpires) {
		out := liveCached
		liveMu.RUnlock()
		return out, nil
	}
	liveMu.RUnlock()

	req, err := http.NewRequest(http.MethodGet, "https://www.promiedos.com.ar/", nil)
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
							Scores         []int  `json:"scores"`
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
				h, a := g.Scores[0], g.Scores[1]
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
		SourceURL: "https://www.promiedos.com.ar/",
		Leagues:   leagues,
	}

	liveMu.Lock()
	liveCached = result
	liveExpires = time.Now().Add(60 * time.Second)
	liveMu.Unlock()

	return result, nil
}
