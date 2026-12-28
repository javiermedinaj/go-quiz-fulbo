package data

import (
	"encoding/json"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

var (
	photoIndexOnce sync.Once
	photoIndex     map[string]string

	externalPhotoMu    sync.RWMutex
	externalPhotoCache = make(map[string]PhotoResult)
)

// PhotoResult holds a resolved player image URL and its source.
type PhotoResult struct {
	Name   string `json:"name"`
	URL    string `json:"url"`
	Source string `json:"source"`
}

var accentReplacer = strings.NewReplacer(
	"á", "a", "à", "a", "ä", "a", "â", "a", "ã", "a", "å", "a",
	"é", "e", "è", "e", "ë", "e", "ê", "e",
	"í", "i", "ì", "i", "ï", "i", "î", "i",
	"ó", "o", "ò", "o", "ö", "o", "ô", "o", "õ", "o", "ø", "o",
	"ú", "u", "ù", "u", "ü", "u", "û", "u",
	"ñ", "n", "ç", "c", "ć", "c", "č", "c", "š", "s", "ž", "z", "ł", "l",
)

func normalizePlayerName(s string) string {
	return accentReplacer.Replace(strings.TrimSpace(strings.ToLower(s)))
}

func ensurePhotoIndex() {
	photoIndexOnce.Do(func() {
		idx := make(map[string]string, 3000)
		for _, p := range AllPlayers() {
			if p.PhotoURL == "" {
				continue
			}
			key := normalizePlayerName(p.Name)
			if key != "" {
				if _, exists := idx[key]; !exists {
					idx[key] = p.PhotoURL
				}
			}
		}
		photoIndex = idx
	})
}

// ResolvePlayerPhoto checks the embedded Transfermarkt index first, then falls back
// to Wikipedia/Wikimedia Commons pageimages (free, no API key, cached in memory).
func ResolvePlayerPhoto(name string) PhotoResult {
	cleanName := strings.TrimSpace(name)
	key := normalizePlayerName(cleanName)
	if key == "" {
		return PhotoResult{Name: cleanName, Source: "none"}
	}

	ensurePhotoIndex()
	if localURL, ok := photoIndex[key]; ok {
		return PhotoResult{Name: cleanName, URL: localURL, Source: "transfermarkt"}
	}

	externalPhotoMu.RLock()
	if cached, ok := externalPhotoCache[key]; ok {
		externalPhotoMu.RUnlock()
		return cached
	}
	externalPhotoMu.RUnlock()

	result := fetchFromWikipedia(cleanName)

	externalPhotoMu.Lock()
	externalPhotoCache[key] = result
	externalPhotoMu.Unlock()

	return result
}

func fetchFromWikipedia(name string) PhotoResult {
	endpoint := "https://en.wikipedia.org/w/api.php?action=query&titles=" +
		url.QueryEscape(name) +
		"&prop=pageimages&format=json&pithumbsize=240&redirects=1"

	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		return PhotoResult{Name: name, Source: "none"}
	}
	req.Header.Set("User-Agent", "FulboQuiz/1.0 (https://github.com/javiermedinaj/go-quiz-fulbo)")

	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Do(req)
	if err != nil || resp.StatusCode != http.StatusOK {
		if resp != nil {
			_ = resp.Body.Close()
		}
		return PhotoResult{Name: name, Source: "none"}
	}
	defer resp.Body.Close()

	var payload struct {
		Query struct {
			Pages map[string]struct {
				Thumbnail struct {
					Source string `json:"source"`
				} `json:"thumbnail"`
			} `json:"pages"`
		} `json:"query"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&payload); err != nil {
		return PhotoResult{Name: name, Source: "none"}
	}

	for _, page := range payload.Query.Pages {
		if page.Thumbnail.Source != "" {
			return PhotoResult{Name: name, URL: page.Thumbnail.Source, Source: "wikipedia"}
		}
	}
	return PhotoResult{Name: name, Source: "none"}
}
