package main

import (
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

var leagues = []string{
	"argentina",
	"premier",
	"laliga",
	"seriea",
	"bundesliga",
	"ligue1",
	"brasileirao",
	"libertadores",
}

func main() {
	// Encontrar el directorio del scraper
	scraperDir := findScraperDir()
	if scraperDir == "" {
		log.Fatal("No se encontró el directorio cmd/scrape_promiedos")
	}

	fmt.Println("=== Scraping de todas las ligas de Promiedos ===")
	fmt.Printf("Directorio del scraper: %s\n\n", scraperDir)

	// Guardar el directorio actual
	originalDir, err := os.Getwd()
	if err != nil {
		log.Fatalf("Error obteniendo directorio actual: %v", err)
	}

	// Cambiar al directorio del scraper
	if err := os.Chdir(scraperDir); err != nil {
		log.Fatalf("Error cambiando al directorio del scraper: %v", err)
	}
	defer os.Chdir(originalDir) // Volver al directorio original al finalizar

	successCount := 0
	failCount := 0

	for i, league := range leagues {
		fmt.Printf("[%d/%d] Scrapeando liga: %s\n", i+1, len(leagues), league)

		cmd := exec.Command("go", "run", "main.go", league)
		cmd.Stdout = os.Stdout
		cmd.Stderr = os.Stderr

		if err := cmd.Run(); err != nil {
			log.Printf("❌ Error scrapeando %s: %v", league, err)
			failCount++
		} else {
			fmt.Printf("✅ %s completado\n\n", league)
			successCount++
		}

		// Esperar un poco entre requests para no sobrecargar la API
		if i < len(leagues)-1 {
			fmt.Println("Esperando 3 segundos antes del siguiente scraper...")
			time.Sleep(3 * time.Second)
		}
	}

	fmt.Println("\n=== Resumen ===")
	fmt.Printf("✅ Exitosos: %d\n", successCount)
	fmt.Printf("❌ Fallidos: %d\n", failCount)
	fmt.Printf("📊 Total: %d\n", len(leagues))
}

func findScraperDir() string {
	candidates := []string{
		filepath.Join("cmd", "scrape_promiedos"),
		filepath.Join("..", "cmd", "scrape_promiedos"),
		filepath.Join("..", "..", "cmd", "scrape_promiedos"),
		filepath.Join(".", "cmd", "scrape_promiedos"),
	}

	for _, candidate := range candidates {
		if info, err := os.Stat(candidate); err == nil && info.IsDir() {
			absPath, err := filepath.Abs(candidate)
			if err == nil {
				return absPath
			}
		}
	}

	return ""
}
