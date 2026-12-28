package main

import (
	"fmt"
	"log"
	"os"
	"strconv"
	"strings"
	"time"

	"futbol912.com/premier"
)

func getenvDefault(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func main() {
	seasonID := getenvDefault("SEASON_ID", "2026")
	delaySec, err := strconv.Atoi(getenvDefault("DELAY_SECONDS", "5"))
	if err != nil || delaySec < 0 {
		delaySec = 5
	}
	delay := time.Duration(delaySec) * time.Second

	args := os.Args[1:]
	if len(args) > 0 && strings.ToLower(args[0]) == "competition" {
		// 20 Premier League clubs (season configurable via SEASON_ID, default 2026)
		teamDefs := []struct{ Slug, ID string }{
			{"fc-arsenal", "11"},
			{"manchester-city", "281"},
			{"manchester-united", "985"},
			{"fc-chelsea", "631"},
			{"fc-liverpool", "31"},
			{"tottenham-hotspur", "148"},
			{"aston-villa", "405"},
			{"newcastle-united", "762"},
			{"brighton-amp-hove-albion", "1237"},
			{"nottingham-forest", "703"},
			{"wolverhampton-wanderers", "543"},
			{"fc-fulham", "931"},
			{"leeds-united", "399"},
			{"afc-bournemouth", "989"},
			{"fc-brentford", "1148"},
			{"crystal-palace", "873"},
			{"fc-burnley", "1132"},
			{"afc-sunderland", "289"},
			{"west-ham-united", "379"},
			{"leicester-city", "452"},
		}
		teams := make([]struct{ Slug, URL string }, 0, len(teamDefs))
		for _, td := range teamDefs {
			teams = append(teams, struct{ Slug, URL string }{
				Slug: td.Slug,
				URL:  fmt.Sprintf("https://www.transfermarkt.com/%s/kader/verein/%s/saison_id/%s", td.Slug, td.ID, seasonID),
			})
		}

		for _, t := range teams {
			fmt.Println("Scraping team:", t.Slug, t.URL)
			var players []premier.Player
			var err error
			// retry loop for each team
			maxAttempts := 3
			for attempt := 1; attempt <= maxAttempts; attempt++ {
				players, err = premier.ScrapeClubRoster(t.URL)
				if err == nil {
					break
				}
				log.Printf("attempt %d/%d failed for %s: %v", attempt, maxAttempts, t.Slug, err)
				// exponential backoff with jitter
				backoff := time.Duration(1<<attempt) * time.Second
				jitter := time.Duration((attempt * 500)) * time.Millisecond
				time.Sleep(backoff + jitter)
			}
			if err != nil {
				log.Printf("giving up on %s after %d attempts: %v", t.Slug, maxAttempts, err)
			} else {
				out := t.Slug + ".json"
				if err := premier.SaveTeamJSON(t.Slug, players, out); err != nil {
					log.Printf("save failed %s: %v", out, err)
				} else {
					fmt.Println("Saved", out, "players:", len(players))
				}
			}
			// polite delay between teams to avoid blocks
			if delay > 0 {
				fmt.Printf("waiting %s before next team...\n", delay)
				time.Sleep(delay)
			}
		}
		os.Exit(0)
	}

	// Single club test (Arsenal)
	url := fmt.Sprintf("https://www.transfermarkt.com/fc-arsenal/kader/verein/11/saison_id/%s", seasonID)
	fmt.Println("Scraping:", url)
	players, err := premier.ScrapeClubRoster(url)
	if err != nil {
		log.Fatalf("scrape failed: %v", err)
	}

	out := "players_index.json"
	if err := premier.SavePlayersIndex(players, out); err != nil {
		log.Fatalf("save failed: %v", err)
	}
	fmt.Println("Saved", out, "entries:", len(players))
	// print sample
	if len(players) > 0 {
		fmt.Println("first:", players[0].Name, players[0].ID)
	}
	os.Exit(0)
}
