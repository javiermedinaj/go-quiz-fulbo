package main

import (
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"time"
)

type ScrapingJob struct {
	League   string `json:"league"`
	URL      string `json:"url"`
	LastRun  string `json:"last_run"`
	NextRun  string `json:"next_run"`
	Interval int    `json:"interval_hours"`
	Enabled  bool   `json:"enabled"`
}

type ScrapingConfig struct {
	Jobs       []ScrapingJob `json:"jobs"`
	DataDir    string        `json:"data_dir"`
	LogFile    string        `json:"log_file"`
	MaxRetries int           `json:"max_retries"`
}

func main() {
	if len(os.Args) < 2 {
		fmt.Println("Uso: go run main.go <comando>")
		fmt.Println("Comandos disponibles:")
		fmt.Println("  - run        - Ejecuta scraping automático")
		fmt.Println("  - once       - Ejecuta scraping una sola vez")
		fmt.Println("  - status     - Muestra estado de los trabajos")
		fmt.Println("  - config     - Muestra configuración actual")
		fmt.Println("  - init       - Inicializa configuración por defecto")
		os.Exit(1)
	}

	command := os.Args[1]
	configFile := "scraping_config.json"

	switch command {
	case "init":
		initConfig(configFile)

	case "run":
		runAutoScraping(configFile)

	case "once":
		runOnce(configFile)

	case "status":
		showStatus(configFile)

	case "config":
		showConfig(configFile)

	default:
		fmt.Printf("Comando '%s' no reconocido\n", command)
		os.Exit(1)
	}
}

func initConfig(filename string) {
	config := ScrapingConfig{
		DataDir:    "./data",
		LogFile:    "./scraping.log",
		MaxRetries: 3,
		Jobs: []ScrapingJob{
			{
				League:   "argentina",
				URL:      "https://api.promiedos.com.ar/league/tables_and_fixtures/hc",
				LastRun:  "",
				NextRun:  time.Now().Add(24 * time.Hour).Format(time.RFC3339),
				Interval: 24,
				Enabled:  true,
			},
			{
				League:   "premier",
				URL:      "https://api.promiedos.com.ar/league/tables_and_fixtures/h",
				LastRun:  "",
				NextRun:  time.Now().Add(24 * time.Hour).Format(time.RFC3339),
				Interval: 24,
				Enabled:  true,
			},
			{
				League:   "laliga",
				URL:      "https://api.promiedos.com.ar/league/tables_and_fixtures/bb",
				LastRun:  "",
				NextRun:  time.Now().Add(24 * time.Hour).Format(time.RFC3339),
				Interval: 24,
				Enabled:  true,
			},
			{
				League:   "seriea",
				URL:      "https://api.promiedos.com.ar/league/tables_and_fixtures/bh",
				LastRun:  "",
				NextRun:  time.Now().Add(24 * time.Hour).Format(time.RFC3339),
				Interval: 24,
				Enabled:  true,
			},
			{
				League:   "bundesliga",
				URL:      "https://api.promiedos.com.ar/league/tables_and_fixtures/cf",
				LastRun:  "",
				NextRun:  time.Now().Add(24 * time.Hour).Format(time.RFC3339),
				Interval: 24,
				Enabled:  true,
			},
			{
				League:   "ligue1",
				URL:      "https://api.promiedos.com.ar/league/tables_and_fixtures/df",
				LastRun:  "",
				NextRun:  time.Now().Add(24 * time.Hour).Format(time.RFC3339),
				Interval: 24,
				Enabled:  true,
			},
			{
				League:   "libertadores",
				URL:      "https://api.promiedos.com.ar/league/tables_and_fixtures/bac",
				LastRun:  "",
				NextRun:  time.Now().Add(12 * time.Hour).Format(time.RFC3339),
				Interval: 12,
				Enabled:  true,
			},
			{
				League:   "brasileirao",
				URL:      "https://api.promiedos.com.ar/league/tables_and_fixtures/bbd",
				LastRun:  "",
				NextRun:  time.Now().Add(24 * time.Hour).Format(time.RFC3339),
				Interval: 24,
				Enabled:  true,
			},
		},
	}

	if err := os.MkdirAll(config.DataDir, 0755); err != nil {
		log.Fatalf("Error creando directorio de datos: %v", err)
	}

	if err := saveConfig(filename, config); err != nil {
		log.Fatalf("Error guardando configuración: %v", err)
	}

	fmt.Printf("Configuración inicializada en %s\n", filename)
	fmt.Printf("Directorio de datos: %s\n", config.DataDir)
	fmt.Printf("Trabajos configurados: %d\n", len(config.Jobs))
}

func runAutoScraping(configFile string) {
	config, err := loadConfig(configFile)
	if err != nil {
		log.Fatalf("Error cargando configuración: %v", err)
	}

	fmt.Println("Iniciando scraping automático...")
	fmt.Printf("Directorio de datos: %s\n", config.DataDir)
	fmt.Printf("Trabajos activos: %d\n", countEnabledJobs(config.Jobs))
	fmt.Println("Presiona Ctrl+C para detener")

	if err := os.MkdirAll(config.DataDir, 0755); err != nil {
		log.Fatalf("Error creando directorio de datos: %v", err)
	}

	ticker := time.NewTicker(1 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			processJobs(config, configFile)
		}
	}
}

func runOnce(configFile string) {
	config, err := loadConfig(configFile)
	if err != nil {
		log.Fatalf("Error cargando configuración: %v", err)
	}

	fmt.Println("Ejecutando scraping una sola vez...")
	processJobs(config, configFile)
	fmt.Println("Scraping completado")
}

func processJobs(config *ScrapingConfig, configFile string) {
	now := time.Now()
	updated := false

	for i, job := range config.Jobs {
		if !job.Enabled {
			continue
		}

		nextRun, err := time.Parse(time.RFC3339, job.NextRun)
		if err != nil {
			log.Printf("Error parseando NextRun para %s: %v", job.League, err)
			continue
		}

		if now.After(nextRun) {
			fmt.Printf("Ejecutando scraping para %s...\n", job.League)

			// Ejecutar scraping
			if err := scrapeLeague(job, config.DataDir); err != nil {
				log.Printf("Error scraping %s: %v", job.League, err)
				continue
			}

			// Actualizar tiempos
			config.Jobs[i].LastRun = now.Format(time.RFC3339)
			config.Jobs[i].NextRun = now.Add(time.Duration(job.Interval) * time.Hour).Format(time.RFC3339)
			updated = true

			fmt.Printf("Scraping completado para %s\n", job.League)

			// Pausa entre trabajos para evitar sobrecarga
			time.Sleep(5 * time.Second)
		}
	}

	// Guardar configuración actualizada si hubo cambios
	if updated {
		if err := saveConfig(configFile, *config); err != nil {
			log.Printf("Error guardando configuración: %v", err)
		}
	}
}

func scrapeLeague(job ScrapingJob, dataDir string) error {
	// Por ahora, solo crear un archivo de placeholder
	// Aquí implementarías la lógica real de scraping
	filename := filepath.Join(dataDir, fmt.Sprintf("%s_stats_%s.json",
		job.League, time.Now().Format("2006-01-02_15-04-05")))

	// Crear datos de ejemplo
	data := map[string]interface{}{
		"league":     job.League,
		"url":        job.URL,
		"scraped_at": time.Now().Format(time.RFC3339),
		"status":     "placeholder",
		"note":       "Implementar scraping real de Promiedos aquí",
	}

	// Guardar archivo
	file, err := os.Create(filename)
	if err != nil {
		return err
	}
	defer file.Close()

	encoder := json.NewEncoder(file)
	encoder.SetIndent("", "  ")
	return encoder.Encode(data)
}

func showStatus(configFile string) {
	config, err := loadConfig(configFile)
	if err != nil {
		log.Fatalf("Error cargando configuración: %v", err)
	}

	fmt.Println("=== ESTADO DE SCRAPING ===")
	fmt.Printf("Directorio de datos: %s\n", config.DataDir)
	fmt.Printf("Trabajos totales: %d\n", len(config.Jobs))
	fmt.Printf("Trabajos activos: %d\n", countEnabledJobs(config.Jobs))
	fmt.Println()

	now := time.Now()
	for i, job := range config.Jobs {
		fmt.Printf("Liga: %s\n", job.League)
		fmt.Printf("  Estado: %s\n", getJobStatus(job.Enabled))
		fmt.Printf("  URL: %s\n", job.Interval)
		fmt.Printf("  Intervalo: %d horas\n", job.Interval)

		if job.LastRun != "" {
			fmt.Printf("  Última ejecución: %s\n", job.LastRun)
		} else {
			fmt.Printf("  Última ejecución: Nunca\n")
		}

		if job.NextRun != "" {
			nextRun, _ := time.Parse(time.RFC3339, job.NextRun)
			timeUntil := nextRun.Sub(now)
			if timeUntil > 0 {
				fmt.Printf("  Próxima ejecución: en %s\n", formatDuration(timeUntil))
			} else {
				fmt.Printf("  Próxima ejecución: Pendiente\n")
			}
		}

		if i < len(config.Jobs)-1 {
			fmt.Println()
		}
	}
}

func showConfig(configFile string) {
	config, err := loadConfig(configFile)
	if err != nil {
		log.Fatalf("Error cargando configuración: %v", err)
	}

	data, err := json.MarshalIndent(config, "", "  ")
	if err != nil {
		log.Fatalf("Error serializando configuración: %v", err)
	}

	fmt.Println("=== CONFIGURACIÓN ACTUAL ===")
	fmt.Println(string(data))
}

func loadConfig(filename string) (*ScrapingConfig, error) {
	data, err := os.ReadFile(filename)
	if err != nil {
		return nil, err
	}

	var config ScrapingConfig
	if err := json.Unmarshal(data, &config); err != nil {
		return nil, err
	}

	return &config, nil
}

func saveConfig(filename string, config ScrapingConfig) error {
	data, err := json.MarshalIndent(config, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(filename, data, 0644)
}

func countEnabledJobs(jobs []ScrapingJob) int {
	count := 0
	for _, job := range jobs {
		if job.Enabled {
			count++
		}
	}
	return count
}

func getJobStatus(enabled bool) string {
	if enabled {
		return "Activo"
	}
	return "Inactivo"
}

func formatDuration(d time.Duration) string {
	if d < time.Hour {
		return fmt.Sprintf("%.0f minutos", d.Minutes())
	}
	if d < 24*time.Hour {
		return fmt.Sprintf("%.0f horas", d.Hours())
	}
	days := int(d.Hours() / 24)
	return fmt.Sprintf("%d días", days)
}
