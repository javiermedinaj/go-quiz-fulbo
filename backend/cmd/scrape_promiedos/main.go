package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// PlayerStats representa las estadísticas de un jugador desde Promiedos
type PlayerStats struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Team        string `json:"team"`
	Position    string `json:"position"`
	Goals       int    `json:"goals"`
	Assists     int    `json:"assists"`
	YellowCards int    `json:"yellow_cards"`
	RedCards    int    `json:"red_cards"`
	Minutes     int    `json:"minutes"`
	Matches     int    `json:"matches"`
	League      string `json:"league"`
}

// TeamStats representa las estadísticas de un equipo
type TeamStats struct {
	Name           string `json:"name"`
	League         string `json:"league"`
	Position       int    `json:"position"`
	Points         int    `json:"points"`
	MatchesPlayed  int    `json:"matches_played"`
	Wins           int    `json:"wins"`
	Draws          int    `json:"draws"`
	Losses         int    `json:"losses"`
	GoalsFor       int    `json:"goals_for"`
	GoalsAgainst   int    `json:"goals_against"`
	GoalDifference int    `json:"goal_difference"`
}

// LeagueData representa todos los datos de una liga
type LeagueData struct {
	League      string        `json:"league"`
	Teams       []TeamStats   `json:"teams"`
	AnnualTable []TeamStats   `json:"annual_table,omitempty"` // Tabla anual (30 equipos)
	TopScorers  []PlayerStats `json:"top_scorers"`
	TopAssists  []PlayerStats `json:"top_assists"`
	UpdatedAt   string        `json:"updated_at"`
}

func main() {
	if len(os.Args) < 2 {
		fmt.Println("Uso: go run main.go <liga>")
		fmt.Println("Ligas disponibles:")
		fmt.Println("  - argentina (liga argentina)")
		fmt.Println("  - premier")
		fmt.Println("  - laliga")
		fmt.Println("  - seriea")
		fmt.Println("  - bundesliga")
		fmt.Println("  - ligue1")
		fmt.Println("  - libertadores")
		fmt.Println("  - brasileirao")
		os.Exit(1)
	}

	liga := os.Args[1]
	url := getLeagueURL(liga)
	if url == "" {
		log.Fatalf("Liga '%s' no reconocida", liga)
	}

	fmt.Printf("Scraping %s desde: %s\n", liga, url)

	data, err := scrapeLeague(url, liga)
	if err != nil {
		log.Fatalf("Error scraping: %v", err)
	}

	// Guardar datos en la carpeta data/leagues/
	filename := fmt.Sprintf("data/leagues/%s_stats.json", liga)
	if err := saveJSON(filename, data); err != nil {
		log.Fatalf("Error guardando: %v", err)
	}

	fmt.Printf("Datos guardados en %s\n", filename)
	fmt.Printf("Equipos: %d", len(data.Teams))
	if len(data.AnnualTable) > 0 {
		fmt.Printf(", Tabla Anual: %d equipos", len(data.AnnualTable))
	}
	fmt.Printf(", Top Scorers: %d, Top Assists: %d\n",
		len(data.TopScorers), len(data.TopAssists))
}

func getLeagueURL(liga string) string {
	urls := map[string]string{
		"argentina":    "https://api.promiedos.com.ar/league/tables_and_fixtures/hc",
		"premier":      "https://api.promiedos.com.ar/league/tables_and_fixtures/h",
		"laliga":       "https://api.promiedos.com.ar/league/tables_and_fixtures/bb",
		"seriea":       "https://api.promiedos.com.ar/league/tables_and_fixtures/bh",
		"bundesliga":   "https://api.promiedos.com.ar/league/tables_and_fixtures/cf",
		"ligue1":       "https://api.promiedos.com.ar/league/tables_and_fixtures/df",
		"libertadores": "https://api.promiedos.com.ar/league/tables_and_fixtures/bac",
		"brasileirao":  "https://api.promiedos.com.ar/league/tables_and_fixtures/bbd",
	}
	return urls[liga]
}

func scrapeLeague(url, liga string) (*LeagueData, error) {
	client := &http.Client{Timeout: 30 * time.Second}

	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return nil, err
	}

	// Headers para evitar bloqueos
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
	req.Header.Set("Accept", "application/json,text/html,*/*")
	req.Header.Set("Accept-Language", "es-ES,es;q=0.9,en;q=0.8")
	req.Header.Set("Referer", "https://www.promiedos.com.ar/")

	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("HTTP %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	// Intentar parsear como JSON primero
	var rawData map[string]interface{}
	if err := json.Unmarshal(body, &rawData); err == nil {
		return parsePromiedosJSON(rawData, liga)
	}

	// Si no es JSON, intentar parsear HTML
	return parsePromiedosHTML(string(body), liga)
}

func parsePromiedosJSON(data map[string]interface{}, liga string) (*LeagueData, error) {
	fmt.Println("Parsing JSON de Promiedos...")

	leagueData := &LeagueData{
		League:      liga,
		Teams:       []TeamStats{},
		AnnualTable: []TeamStats{},
		TopScorers:  []PlayerStats{},
		TopAssists:  []PlayerStats{},
		UpdatedAt:   time.Now().Format(time.RFC3339),
	}

	// Extraer equipos de todas las tablas de posiciones
	if tablesGroups, ok := data["tables_groups"].([]interface{}); ok {
		// Tomar todas las tablas del primer grupo (más reciente, ej: Clausura con Grupo A y B)
		// y la tabla anual por separado
		firstGroupProcessed := false

		for _, groupInterface := range tablesGroups {
			group, ok := groupInterface.(map[string]interface{})
			if !ok {
				continue
			}

			tables, ok := group["tables"].([]interface{})
			if !ok {
				continue
			}

			for _, tableInterface := range tables {
				table, ok := tableInterface.(map[string]interface{})
				if !ok {
					continue
				}

				// Verificar si es la tabla "Anual"
				tableName, _ := table["name"].(string)
				isAnnualTable := strings.Contains(strings.ToLower(tableName), "anual")

				tableData, ok := table["table"].(map[string]interface{})
				if !ok {
					continue
				}

				rows, ok := tableData["rows"].([]interface{})
				if !ok {
					continue
				}

				if isAnnualTable {
					// Extraer equipos de la tabla anual
					for _, row := range rows {
						if rowMap, ok := row.(map[string]interface{}); ok {
							team := extractTeamFromRow(rowMap, liga)
							if team.Name != "" {
								leagueData.AnnualTable = append(leagueData.AnnualTable, team)
							}
						}
					}
				} else if !firstGroupProcessed {
					// Extraer equipos de todas las tablas del primer grupo (Grupo A, Grupo B, etc.)
					for _, row := range rows {
						if rowMap, ok := row.(map[string]interface{}); ok {
							team := extractTeamFromRow(rowMap, liga)
							if team.Name != "" {
								// Evitar duplicados dentro del mismo grupo
								exists := false
								for _, existingTeam := range leagueData.Teams {
									if existingTeam.Name == team.Name {
										exists = true
										break
									}
								}
								if !exists {
									leagueData.Teams = append(leagueData.Teams, team)
								}
							}
						}
					}
				}
			}

			// Marcar que ya procesamos el primer grupo
			if !firstGroupProcessed {
				firstGroupProcessed = true
			}
		}
	}

	// Extraer top scorers
	if playersStats, ok := data["players_statistics"].(map[string]interface{}); ok {
		log.Printf("[DEBUG] parsePromiedosJSON: Found players_statistics section")
		if tables, ok := playersStats["tables"].([]interface{}); ok {
			log.Printf("[DEBUG] parsePromiedosJSON: Found %d tables in players_statistics", len(tables))
			// Tabla de goles (índice 0)
			if len(tables) > 0 {
				if goalsTable, ok := tables[0].(map[string]interface{}); ok {
					if rows, ok := goalsTable["rows"].([]interface{}); ok {
						log.Printf("[DEBUG] parsePromiedosJSON: Processing %d scorers", len(rows))
						processedCount := 0
						for i, row := range rows {
							if rowMap, ok := row.(map[string]interface{}); ok {
								player := extractPlayerFromScorer(rowMap, liga)
								if player.Name != "" {
									leagueData.TopScorers = append(leagueData.TopScorers, player)
									processedCount++
									// Log detallado solo para los primeros 3
									if i < 3 {
										log.Printf("[DEBUG] parsePromiedosJSON: Scorer[%d] - Name: %s, Goals: %d, RedCards: %d",
											i, player.Name, player.Goals, player.RedCards)
									}
								}
							}
						}
						log.Printf("[DEBUG] parsePromiedosJSON: Processed %d scorers successfully", processedCount)
					}
				}
			}

			// Tabla de asistencias (índice 1)
			if len(tables) > 1 {
				if assistsTable, ok := tables[1].(map[string]interface{}); ok {
					if rows, ok := assistsTable["rows"].([]interface{}); ok {
						log.Printf("[DEBUG] parsePromiedosJSON: Processing %d assists", len(rows))
						processedCount := 0
						for i, row := range rows {
							if rowMap, ok := row.(map[string]interface{}); ok {
								player := extractPlayerFromAssist(rowMap, liga)
								if player.Name != "" {
									leagueData.TopAssists = append(leagueData.TopAssists, player)
									processedCount++
									// Log detallado solo para los primeros 3
									if i < 3 {
										log.Printf("[DEBUG] parsePromiedosJSON: Assist[%d] - Name: %s, Assists: %d, RedCards: %d",
											i, player.Name, player.Assists, player.RedCards)
									}
								}
							}
						}
						log.Printf("[DEBUG] parsePromiedosJSON: Processed %d assists successfully", processedCount)
					}
				}
			}
		} else {
			log.Printf("[DEBUG] parsePromiedosJSON: No 'tables' field found in players_statistics")
		}
	} else {
		log.Printf("[DEBUG] parsePromiedosJSON: No 'players_statistics' section found in data")
	}

	return leagueData, nil
}

func parsePromiedosHTML(html, liga string) (*LeagueData, error) {
	fmt.Println("Parsing HTML de Promiedos...")

	leagueData := &LeagueData{
		League:      liga,
		Teams:       []TeamStats{},
		AnnualTable: []TeamStats{},
		TopScorers:  []PlayerStats{},
		TopAssists:  []PlayerStats{},
		UpdatedAt:   time.Now().Format(time.RFC3339),
	}

	// Extraer equipos de la tabla de posiciones usando regex
	teams := extractTeamsFromHTML(html)
	leagueData.Teams = teams

	// Extraer top scorers usando regex
	topScorers := extractTopScorersFromHTML(html)
	leagueData.TopScorers = topScorers

	// Extraer top assists usando regex
	topAssists := extractTopAssistsFromHTML(html)
	leagueData.TopAssists = topAssists

	return leagueData, nil
}

func extractTeamFromRow(row map[string]interface{}, liga string) TeamStats {
	team := TeamStats{League: liga}

	// Extraer posición
	if num, ok := row["num"].(float64); ok {
		team.Position = int(num)
	}

	// Extraer nombre del equipo
	if entity, ok := row["entity"].(map[string]interface{}); ok {
		if object, ok := entity["object"].(map[string]interface{}); ok {
			if name, ok := object["name"].(string); ok {
				team.Name = name
			}
		}
	}

	// Extraer valores de la tabla
	if values, ok := row["values"].([]interface{}); ok {
		for _, value := range values {
			if valueMap, ok := value.(map[string]interface{}); ok {
				if key, ok := valueMap["key"].(string); ok {
					if val, ok := valueMap["value"].(string); ok {
						switch key {
						case "Points":
							if points, err := strconv.Atoi(val); err == nil {
								team.Points = points
							}
						case "GamePlayed":
							if matches, err := strconv.Atoi(val); err == nil {
								team.MatchesPlayed = matches
							}
						case "GamesWon":
							if wins, err := strconv.Atoi(val); err == nil {
								team.Wins = wins
							}
						case "GamesEven":
							if draws, err := strconv.Atoi(val); err == nil {
								team.Draws = draws
							}
						case "GamesLost":
							if losses, err := strconv.Atoi(val); err == nil {
								team.Losses = losses
							}
						case "Goals":
							// Los goles vienen en formato "8:4" (a favor:en contra)
							if strings.Contains(val, ":") {
								parts := strings.Split(val, ":")
								if len(parts) == 2 {
									if goalsFor, err := strconv.Atoi(parts[0]); err == nil {
										team.GoalsFor = goalsFor
									}
									if goalsAgainst, err := strconv.Atoi(parts[1]); err == nil {
										team.GoalsAgainst = goalsAgainst
									}
								}
							}
						}
					}
				}
			}
		}
	}

	team.GoalDifference = team.GoalsFor - team.GoalsAgainst
	return team
}

func extractPlayerFromScorer(scorer map[string]interface{}, liga string) PlayerStats {
	player := PlayerStats{League: liga}

	// Extraer nombre del jugador
	if entity, ok := scorer["entity"].(map[string]interface{}); ok {
		if object, ok := entity["object"].(map[string]interface{}); ok {
			if name, ok := object["name"].(string); ok {
				player.Name = name
			}
			if position, ok := object["position"].(string); ok {
				player.Position = position
			}
		}
	}

	// Extraer estadísticas (goles, tarjetas, minutos, partidos, etc.)
	if values, ok := scorer["values"].([]interface{}); ok {
		allKeys := make([]string, 0)
		for _, value := range values {
			if valueMap, ok := value.(map[string]interface{}); ok {
				if key, ok := valueMap["key"].(string); ok {
					allKeys = append(allKeys, key)
					if val, ok := valueMap["value"].(string); ok {
						switch key {
						case "Goals":
							if goals, err := strconv.Atoi(val); err == nil {
								player.Goals = goals
							}
						case "Assists":
							if assists, err := strconv.Atoi(val); err == nil {
								player.Assists = assists
							}
						case "YellowCards":
							if yellowCards, err := strconv.Atoi(val); err == nil {
								player.YellowCards = yellowCards
							}
						case "RedCards":
							if redCards, err := strconv.Atoi(val); err == nil {
								player.RedCards = redCards
								log.Printf("[DEBUG] extractPlayerFromScorer: Found RedCards=%d for player %s", redCards, player.Name)
							}
						case "Minutes":
							if minutes, err := strconv.Atoi(val); err == nil {
								player.Minutes = minutes
							}
						case "Matches":
							if matches, err := strconv.Atoi(val); err == nil {
								player.Matches = matches
							}
						}
					}
				}
			}
		}
		// Log solo para los primeros 3 jugadores para no saturar
		if player.Name != "" && len(allKeys) > 0 {
			log.Printf("[DEBUG] extractPlayerFromScorer: Player=%s, Available keys: %v, RedCards=%d",
				player.Name, allKeys, player.RedCards)
		}
	} else {
		log.Printf("[DEBUG] extractPlayerFromScorer: No 'values' field found for player %s", player.Name)
	}

	// Generar ID único
	player.ID = fmt.Sprintf("%s_%s_%d", liga, strings.ToLower(strings.ReplaceAll(player.Name, " ", "_")), player.Goals)

	return player
}

func extractPlayerFromAssist(assist map[string]interface{}, liga string) PlayerStats {
	player := PlayerStats{League: liga}

	// Extraer nombre del jugador
	if entity, ok := assist["entity"].(map[string]interface{}); ok {
		if object, ok := entity["object"].(map[string]interface{}); ok {
			if name, ok := object["name"].(string); ok {
				player.Name = name
			}
			if position, ok := object["position"].(string); ok {
				player.Position = position
			}
		}
	}

	// Extraer estadísticas (asistencias, tarjetas, minutos, partidos, etc.)
	if values, ok := assist["values"].([]interface{}); ok {
		allKeys := make([]string, 0)
		for _, value := range values {
			if valueMap, ok := value.(map[string]interface{}); ok {
				if key, ok := valueMap["key"].(string); ok {
					allKeys = append(allKeys, key)
					if val, ok := valueMap["value"].(string); ok {
						switch key {
						case "Goals":
							if goals, err := strconv.Atoi(val); err == nil {
								player.Goals = goals
							}
						case "Assists":
							if assists, err := strconv.Atoi(val); err == nil {
								player.Assists = assists
							}
						case "YellowCards":
							if yellowCards, err := strconv.Atoi(val); err == nil {
								player.YellowCards = yellowCards
							}
						case "RedCards":
							if redCards, err := strconv.Atoi(val); err == nil {
								player.RedCards = redCards
								log.Printf("[DEBUG] extractPlayerFromAssist: Found RedCards=%d for player %s", redCards, player.Name)
							}
						case "Minutes":
							if minutes, err := strconv.Atoi(val); err == nil {
								player.Minutes = minutes
							}
						case "Matches":
							if matches, err := strconv.Atoi(val); err == nil {
								player.Matches = matches
							}
						}
					}
				}
			}
		}
		// Log solo para los primeros 3 jugadores para no saturar
		if player.Name != "" && len(allKeys) > 0 {
			log.Printf("[DEBUG] extractPlayerFromAssist: Player=%s, Available keys: %v, RedCards=%d",
				player.Name, allKeys, player.RedCards)
		}
	} else {
		log.Printf("[DEBUG] extractPlayerFromAssist: No 'values' field found for player %s", player.Name)
	}

	// Generar ID único
	player.ID = fmt.Sprintf("%s_%s_%d", liga, strings.ToLower(strings.ReplaceAll(player.Name, " ", "_")), player.Assists)

	return player
}

func extractTeamsFromHTML(html string) []TeamStats {
	var teams []TeamStats

	// Buscar tabla de posiciones con regex
	// Patrón para extraer datos de equipos del HTML
	teamPattern := regexp.MustCompile(`<tr[^>]*>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>([^<]+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?</tr>`)

	matches := teamPattern.FindAllStringSubmatch(html, -1)
	for _, match := range matches {
		if len(match) >= 10 {
			position, _ := strconv.Atoi(match[1])
			name := strings.TrimSpace(match[2])
			matchesPlayed, _ := strconv.Atoi(match[3])
			wins, _ := strconv.Atoi(match[4])
			draws, _ := strconv.Atoi(match[5])
			losses, _ := strconv.Atoi(match[6])
			goalsFor, _ := strconv.Atoi(match[7])
			goalsAgainst, _ := strconv.Atoi(match[8])
			points, _ := strconv.Atoi(match[9])

			team := TeamStats{
				Name:           name,
				Position:       position,
				Points:         points,
				MatchesPlayed:  matchesPlayed,
				Wins:           wins,
				Draws:          draws,
				Losses:         losses,
				GoalsFor:       goalsFor,
				GoalsAgainst:   goalsAgainst,
				GoalDifference: goalsFor - goalsAgainst,
			}
			teams = append(teams, team)
		}
	}

	return teams
}

func extractTopScorersFromHTML(html string) []PlayerStats {
	var scorers []PlayerStats

	// Patrón para extraer top scorers del HTML
	scorerPattern := regexp.MustCompile(`<tr[^>]*>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>([^<]+)</td>.*?<td[^>]*>([^<]+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?</tr>`)

	matches := scorerPattern.FindAllStringSubmatch(html, -1)
	for _, match := range matches {
		if len(match) >= 6 {
			position, _ := strconv.Atoi(match[1])
			name := strings.TrimSpace(match[2])
			team := strings.TrimSpace(match[3])
			goals, _ := strconv.Atoi(match[4])
			assists, _ := strconv.Atoi(match[5])

			player := PlayerStats{
				ID:       strconv.Itoa(position),
				Name:     name,
				Team:     team,
				Position: strconv.Itoa(position),
				Goals:    goals,
				Assists:  assists,
			}
			scorers = append(scorers, player)
		}
	}

	return scorers
}

func extractTopAssistsFromHTML(html string) []PlayerStats {
	var topAssists []PlayerStats

	// Patrón para extraer top assists del HTML
	assistPattern := regexp.MustCompile(`<tr[^>]*>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>([^<]+)</td>.*?<td[^>]*>([^<]+)</td>.*?<td[^>]*>(\d+)</td>.*?<td[^>]*>(\d+)</td>.*?</tr>`)

	matches := assistPattern.FindAllStringSubmatch(html, -1)
	for _, match := range matches {
		if len(match) >= 6 {
			position, _ := strconv.Atoi(match[1])
			name := strings.TrimSpace(match[2])
			team := strings.TrimSpace(match[3])
			assists, _ := strconv.Atoi(match[4])
			goals, _ := strconv.Atoi(match[5])

			player := PlayerStats{
				ID:       strconv.Itoa(position),
				Name:     name,
				Team:     team,
				Position: strconv.Itoa(position),
				Goals:    goals,
				Assists:  assists,
			}
			topAssists = append(topAssists, player)
		}
	}

	return topAssists
}

func saveJSON(filename string, data interface{}) error {
	// Crear directorio si no existe
	dir := "data/leagues"
	if err := os.MkdirAll(dir, 0755); err != nil {
		return fmt.Errorf("error creando directorio: %v", err)
	}

	file, err := os.Create(filename)
	if err != nil {
		return err
	}
	defer file.Close()

	encoder := json.NewEncoder(file)
	encoder.SetIndent("", "  ")
	return encoder.Encode(data)
}
