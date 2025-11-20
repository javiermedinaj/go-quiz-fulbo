package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

const (
	playersURL  = "https://cdn.playfootball.games//api/box2box/eu1/players.json?v=1"
	gameBaseURL = "https://playfootball.games/api/box2box/eu1/daily"
)

func scrapePlayers(outDir string) error {
	playersDir := filepath.Join(outDir, "players")
	if err := os.MkdirAll(playersDir, 0o755); err != nil {
		return fmt.Errorf("failed to create players dir: %v", err)
	}

	fmt.Printf("Fetching players from %s\n", playersURL)
	resp, err := http.Get(playersURL)
	if err != nil {
		return fmt.Errorf("error fetching players: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return fmt.Errorf("players endpoint returned status %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return fmt.Errorf("error reading players response: %v", err)
	}

	// Validar que sea JSON válido
	var tmp map[string]interface{}
	if err := json.Unmarshal(body, &tmp); err != nil {
		return fmt.Errorf("invalid JSON in players response: %v", err)
	}

	playersPath := filepath.Join(playersDir, "players.json")
	if err := os.WriteFile(playersPath, body, 0o644); err != nil {
		return fmt.Errorf("failed to write players file: %v", err)
	}

	fmt.Printf("Saved players to %s\n", playersPath)
	return nil
}

func scrapeGames(startID, endID int, outDir string) error {
	gamesDir := filepath.Join(outDir, "games")
	if err := os.MkdirAll(gamesDir, 0o755); err != nil {
		return fmt.Errorf("failed to create games dir: %v", err)
	}

	successCount := 0
	skipCount := 0
	errorCount := 0

	for id := startID; id <= endID; id++ {
		url := fmt.Sprintf("%s/%d.json?v=1", gameBaseURL, id)
		fmt.Printf("Fetching game %d: %s\n", id, url)

		resp, err := http.Get(url)
		if err != nil {
			fmt.Fprintf(os.Stderr, "error fetching game %d: %v\n", id, err)
			errorCount++
			continue
		}

		if resp.StatusCode != 200 {
			fmt.Fprintf(os.Stderr, "skip game %d: status %d\n", id, resp.StatusCode)
			resp.Body.Close()
			skipCount++
			continue
		}

		body, err := io.ReadAll(resp.Body)
		resp.Body.Close()
		if err != nil {
			fmt.Fprintf(os.Stderr, "error reading game %d: %v\n", id, err)
			errorCount++
			continue
		}

		// Validar que sea JSON válido
		var tmp map[string]interface{}
		if err := json.Unmarshal(body, &tmp); err != nil {
			fmt.Fprintf(os.Stderr, "invalid JSON for game %d: %v\n", id, err)
			errorCount++
			continue
		}

		gamePath := filepath.Join(gamesDir, fmt.Sprintf("%d.json", id))
		if err := os.WriteFile(gamePath, body, 0o644); err != nil {
			fmt.Fprintf(os.Stderr, "failed to write game %d: %v\n", id, err)
			errorCount++
			continue
		}

		fmt.Printf("Saved game %d to %s\n", id, gamePath)
		successCount++

		// Pausa de 10 segundos para evitar bloqueos de IP
		if id < endID {
			fmt.Printf("Waiting 30 seconds before next request...\n")
			time.Sleep(10 * time.Second)
		}
	}

	fmt.Printf("\n=== Scraping Summary ===\n")
	fmt.Printf("Success: %d games\n", successCount)
	fmt.Printf("Skipped (404/errors): %d games\n", skipCount)
	fmt.Printf("Errors: %d games\n", errorCount)
	fmt.Printf("Total processed: %d games\n", successCount+skipCount+errorCount)

	return nil
}

func main() {
	scrapePlayersFlag := flag.Bool("players", false, "scrape players.json (one-time)")
	scrapeGamesFlag := flag.Bool("games", false, "scrape daily games")
	start := flag.Int("start", 773, "start game ID (inclusive)")
	end := flag.Int("end", 921, "end game ID (inclusive)")
	outDir := flag.String("out", "data", "output directory (relative to cmd/scrape_b2b or absolute)")
	flag.Parse()

	if !*scrapePlayersFlag && !*scrapeGamesFlag {
		fmt.Println("You must specify at least one action:")
		fmt.Println("  -players    Scrape players.json (one-time)")
		fmt.Println("  -games      Scrape daily games")
		fmt.Println("\nExample:")
		fmt.Println("  go run main.go -players")
		fmt.Println("  go run main.go -games -start 773 -end 921")
		fmt.Println("  go run main.go -players -games -start 773 -end 921")
		os.Exit(1)
	}

	// Obtener el directorio del ejecutable (cmd/scrape_b2b)
	execPath, err := os.Executable()
	if err != nil {
		// Si no podemos obtener el ejecutable, usar el directorio actual
		cwd, err := os.Getwd()
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to get cwd: %v\n", err)
			os.Exit(1)
		}
		execPath = cwd
	}
	execDir := filepath.Dir(execPath)

	// Si estamos ejecutando desde go run, el directorio será cmd/scrape_b2b
	// Si estamos ejecutando el binario, necesitamos ajustar
	if filepath.Base(execDir) != "scrape_b2b" {
		// Intentar encontrar el directorio scrape_b2b
		cwd, err := os.Getwd()
		if err == nil {
			// Si estamos en cmd/scrape_b2b, usar ese
			if filepath.Base(cwd) == "scrape_b2b" {
				execDir = cwd
			} else {
				// Intentar cmd/scrape_b2b desde el directorio actual
				possiblePath := filepath.Join(cwd, "cmd", "scrape_b2b")
				if info, err := os.Stat(possiblePath); err == nil && info.IsDir() {
					execDir = possiblePath
				}
			}
		}
	}

	var fullOut string
	if filepath.IsAbs(*outDir) {
		fullOut = *outDir
	} else {
		fullOut = filepath.Join(execDir, *outDir)
	}

	if err := os.MkdirAll(fullOut, 0o755); err != nil {
		fmt.Fprintf(os.Stderr, "failed to create output dir: %v\n", err)
		os.Exit(1)
	}

	if *scrapePlayersFlag {
		if err := scrapePlayers(fullOut); err != nil {
			fmt.Fprintf(os.Stderr, "Error scraping players: %v\n", err)
			os.Exit(1)
		}
	}

	if *scrapeGamesFlag {
		if *start > *end {
			fmt.Fprintf(os.Stderr, "start ID (%d) must be <= end ID (%d)\n", *start, *end)
			os.Exit(1)
		}
		if err := scrapeGames(*start, *end, fullOut); err != nil {
			fmt.Fprintf(os.Stderr, "Error scraping games: %v\n", err)
			os.Exit(1)
		}
	}

	fmt.Println("\nScraping completed successfully!")
}
