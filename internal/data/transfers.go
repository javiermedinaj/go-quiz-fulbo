package data

import (
	"fmt"
	"html"
	"io"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"
)

type TransferItem struct {
	Player     string `json:"player"`
	PhotoURL   string `json:"photoUrl"`
	ProfileURL string `json:"profileUrl"`
	Position   string `json:"position"`
	Age        string `json:"age"`
	FromClub   string `json:"fromClub"`
	FromLogo   string `json:"fromLogo"`
	ToClub     string `json:"toClub"`
	ToLogo     string `json:"toLogo"`
	Fee        string `json:"fee"`
}

type TransfersResponse struct {
	Mode      string         `json:"mode"`
	League    string         `json:"league"`
	UpdatedAt string         `json:"updatedAt"`
	SourceURL string         `json:"sourceUrl"`
	Transfers []TransferItem `json:"transfers"`
}

type transferCacheEntry struct {
	res     *TransfersResponse
	expires time.Time
}

var (
	transferMu    sync.RWMutex
	transferCache = make(map[string]transferCacheEntry)

	tmRowSplitRe = regexp.MustCompile(`<tr class="(?:odd|even)">`)
	tmPlayerRe   = regexp.MustCompile(`<a title="([^"]+)" href="(/[^"]+/profil/spieler/\d+)">([^<]+)</a>`)
	tmPortraitRe = regexp.MustCompile(`data-src="(https://img\.a\.transfermarkt\.technology/portrait/[^"]+)"`)
	tmClubRe     = regexp.MustCompile(`<img src="(https://[^"]+/wappen/[^"]+)"[^>]*title="([^"]+)"`)
	tmFeeRe      = regexp.MustCompile(`<td class="rechts hauptlink[^"]*">\s*(?:<a[^>]*>)?([^<]+)(?:</a>)?\s*</td>`)
	tmAgeRe      = regexp.MustCompile(`<td class="zentriert">(\d{2})</td>`)
	tmPosRe      = regexp.MustCompile(`</tr>\s*<tr>\s*<td>([^<]+)</td>`)
	tmPctRe      = regexp.MustCompile(`(\d{1,3})\s*%`)
)

var leagueCompetitionCodes = map[string]string{
	"all":        "",
	"general":    "",
	"premier":    "GB1",
	"laliga":     "ES1",
	"seriea":     "IT1",
	"bundesliga": "L1",
	"ligue1":     "FR1",
	"argentina":  "ARG1",
}

func buildTransferURL(mode, league string) (string, string, string) {
	normMode := "transfers"
	if strings.EqualFold(mode, "rumors") || strings.EqualFold(mode, "rumores") {
		normMode = "rumors"
	}
	normLeague := strings.ToLower(strings.TrimSpace(league))
	if normLeague == "" {
		normLeague = "all"
	}
	code, ok := leagueCompetitionCodes[normLeague]
	if !ok {
		normLeague = "all"
		code = ""
	}

	if normMode == "rumors" {
		if code != "" {
			return normMode, normLeague, fmt.Sprintf("https://www.transfermarkt.es/geruechte/aktuellegeruechte/statistik?wettbewerb_id=%s", code)
		}
		return normMode, normLeague, "https://www.transfermarkt.es/geruechte/aktuellegeruechte/statistik"
	}

	if code != "" {
		return normMode, normLeague, fmt.Sprintf("https://www.transfermarkt.es/transfers/neuestetransfers/statistik/plus/0?wettbewerb_id=%s", code)
	}
	return normMode, normLeague, "https://www.transfermarkt.es/transfers/saisontransfers/statistik/top/plus/0/galerie/0?saison_id=2026"
}

// FetchTopTransfers fetches confirmed transfers or rumors filtered by league (30-min cache per key).
func FetchTopTransfers(mode, league string) (*TransfersResponse, error) {
	normMode, normLeague, sourceURL := buildTransferURL(mode, league)
	cacheKey := normMode + ":" + normLeague

	transferMu.RLock()
	if entry, ok := transferCache[cacheKey]; ok && time.Now().Before(entry.expires) {
		transferMu.RUnlock()
		return entry.res, nil
	}
	transferMu.RUnlock()

	req, err := http.NewRequest(http.MethodGet, sourceURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36")
	req.Header.Set("Accept-Language", "es-ES,es;q=0.9")

	client := &http.Client{Timeout: 12 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("transfermarkt returned status %d", resp.StatusCode)
	}

	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	chunks := tmRowSplitRe.Split(string(raw), -1)
	items := make([]TransferItem, 0, 18)
	for _, row := range chunks[1:] {
		if len(items) >= 18 {
			break
		}
		pm := tmPlayerRe.FindStringSubmatch(row)
		if len(pm) < 4 {
			continue
		}

		portrait := ""
		if im := tmPortraitRe.FindStringSubmatch(row); len(im) >= 2 {
			portrait = im[1]
		}

		position := ""
		if posm := tmPosRe.FindStringSubmatch(row); len(posm) >= 2 {
			position = strings.TrimSpace(html.UnescapeString(posm[1]))
		}

		clubs := tmClubRe.FindAllStringSubmatch(row, -1)
		fromClub, fromLogo, toClub, toLogo := "", "", "", ""
		if len(clubs) == 1 {
			toLogo, toClub = clubs[0][1], html.UnescapeString(clubs[0][2])
		} else if len(clubs) >= 2 {
			fromLogo, fromClub = clubs[0][1], html.UnescapeString(clubs[0][2])
			toLogo, toClub = clubs[1][1], html.UnescapeString(clubs[1][2])
		}

		fee := "—"
		if normMode == "rumors" {
			fee = "Rumor"
			if pcm := tmPctRe.FindStringSubmatch(row); len(pcm) >= 2 {
				fee = pcm[1] + "% prob."
			}
		} else if fm := tmFeeRe.FindStringSubmatch(row); len(fm) >= 2 {
			fee = strings.TrimSpace(html.UnescapeString(fm[1]))
		}

		age := ""
		if am := tmAgeRe.FindStringSubmatch(row); len(am) >= 2 {
			age = am[1]
		}

		items = append(items, TransferItem{
			Player:     strings.TrimSpace(html.UnescapeString(pm[3])),
			PhotoURL:   portrait,
			ProfileURL: "https://www.transfermarkt.es" + pm[2],
			Position:   position,
			Age:        age,
			FromClub:   fromClub,
			FromLogo:   fromLogo,
			ToClub:     toClub,
			ToLogo:     toLogo,
			Fee:        fee,
		})
	}

	res := &TransfersResponse{
		Mode:      normMode,
		League:    normLeague,
		UpdatedAt: time.Now().Format(time.RFC3339),
		SourceURL: sourceURL,
		Transfers: items,
	}

	transferMu.Lock()
	transferCache[cacheKey] = transferCacheEntry{res: res, expires: time.Now().Add(30 * time.Minute)}
	transferMu.Unlock()

	return res, nil
}
