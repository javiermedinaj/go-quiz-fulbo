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
	UpdatedAt string         `json:"updatedAt"`
	SourceURL string         `json:"sourceUrl"`
	Transfers []TransferItem `json:"transfers"`
}

var (
	transferMu      sync.RWMutex
	transferCached  *TransfersResponse
	transferExpires time.Time

	tmRowSplitRe = regexp.MustCompile(`<tr class="(?:odd|even)">`)
	tmPlayerRe   = regexp.MustCompile(`<a title="([^"]+)" href="(/[^"]+/profil/spieler/\d+)">([^<]+)</a>`)
	tmPortraitRe = regexp.MustCompile(`data-src="(https://img\.a\.transfermarkt\.technology/portrait/[^"]+)"`)
	tmClubRe     = regexp.MustCompile(`<img src="(https://[^"]+/wappen/[^"]+)"[^>]*title="([^"]+)"`)
	tmFeeRe      = regexp.MustCompile(`<td class="rechts hauptlink[^"]*">\s*(?:<a[^>]*>)?([^<]+)(?:</a>)?\s*</td>`)
	tmAgeRe      = regexp.MustCompile(`<td class="zentriert">(\d{2})</td>`)
	tmPosRe      = regexp.MustCompile(`</tr>\s*<tr>\s*<td>([^<]+)</td>`)
)

const transferSourceURL = "https://www.transfermarkt.es/transfers/saisontransfers/statistik/top/plus/0/galerie/0?saison_id=2026"

// FetchTopTransfers parses top 2026/27 transfers from Transfermarkt (30-min cache).
func FetchTopTransfers() (*TransfersResponse, error) {
	transferMu.RLock()
	if transferCached != nil && time.Now().Before(transferExpires) {
		out := transferCached
		transferMu.RUnlock()
		return out, nil
	}
	transferMu.RUnlock()

	req, err := http.NewRequest(http.MethodGet, transferSourceURL, nil)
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

	// Split by outer <tr class="odd|even"> so nested inline-table </tr> tags never truncate a row.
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
		if fm := tmFeeRe.FindStringSubmatch(row); len(fm) >= 2 {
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
		UpdatedAt: time.Now().Format(time.RFC3339),
		SourceURL: transferSourceURL,
		Transfers: items,
	}

	transferMu.Lock()
	transferCached = res
	transferExpires = time.Now().Add(30 * time.Minute)
	transferMu.Unlock()

	return res, nil
}
