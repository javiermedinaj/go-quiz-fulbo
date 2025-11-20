package quiz

import (
	"encoding/json"
	"fmt"
	"math/rand"
	"os"
	"time"
)

// Quiz representa un juego de preguntas
type Quiz struct {
	ID            string   `json:"id"`
	Type          string   `json:"type"`
	Question      string   `json:"question"`
	Options       []string `json:"options"`
	CorrectAnswer int      `json:"correct_answer"`
	PlayerData    []Player `json:"player_data"`
	Difficulty    string   `json:"difficulty"`
	Points        int      `json:"points"`
}

// Player representa un jugador con estadísticas
type Player struct {
	ID            string   `json:"id"`
	Name          string   `json:"name"`
	Team          string   `json:"team"`
	League        string   `json:"league"`
	Position      string   `json:"position"`
	Age           string   `json:"age"`
	Nationalities []string `json:"nationalities"`
	Goals         int      `json:"goals"`
	Assists       int      `json:"assists"`
	MarketValue   string   `json:"market_value"`
	PhotoURL      string   `json:"photo_url"`
}

// QuizGenerator genera diferentes tipos de juegos
type QuizGenerator struct {
	Players []Player
}

// NewQuizGenerator crea un nuevo generador de quizzes
func NewQuizGenerator(players []Player) *QuizGenerator {
	return &QuizGenerator{
		Players: players,
	}
}

// GenerateWhoHasMoreGoals genera un quiz de "¿Quién tiene más goles?"
func (qg *QuizGenerator) GenerateWhoHasMoreGoals() *Quiz {
	// Filtrar jugadores con estadísticas de goles
	var scorers []Player
	for _, p := range qg.Players {
		if p.Goals > 0 {
			scorers = append(scorers, p)
		}
	}

	if len(scorers) < 4 {
		return nil
	}

	// Seleccionar 4 jugadores aleatorios
	rand.Seed(time.Now().UnixNano())
	rand.Shuffle(len(scorers), func(i, j int) {
		scorers[i], scorers[j] = scorers[j], scorers[i]
	})

	selected := scorers[:4]

	// Encontrar el que tiene más goles
	maxGoals := 0
	correctIndex := 0
	for i, p := range selected {
		if p.Goals > maxGoals {
			maxGoals = p.Goals
			correctIndex = i
		}
	}

	// Crear opciones
	options := make([]string, 4)
	for i, p := range selected {
		options[i] = fmt.Sprintf("%s (%s) - %d goles", p.Name, p.Team, p.Goals)
	}

	return &Quiz{
		ID:            fmt.Sprintf("goals_%d", time.Now().Unix()),
		Type:          "who_has_more_goals",
		Question:      "¿Quién tiene más goles esta temporada?",
		Options:       options,
		CorrectAnswer: correctIndex,
		PlayerData:    selected,
		Difficulty:    "medium",
		Points:        10,
	}
}

// GenerateWhoHasMoreAssists genera un quiz de "¿Quién tiene más asistencias?"
func (qg *QuizGenerator) GenerateWhoHasMoreAssists() *Quiz {
	// Filtrar jugadores con estadísticas de asistencias
	var assisters []Player
	for _, p := range qg.Players {
		if p.Assists > 0 {
			assisters = append(assisters, p)
		}
	}

	if len(assisters) < 4 {
		return nil
	}

	// Seleccionar 4 jugadores aleatorios
	rand.Seed(time.Now().UnixNano())
	rand.Shuffle(len(assisters), func(i, j int) {
		assisters[i], assisters[j] = assisters[j], assisters[i]
	})

	selected := assisters[:4]

	// Encontrar el que tiene más asistencias
	maxAssists := 0
	correctIndex := 0
	for i, p := range selected {
		if p.Assists > maxAssists {
			maxAssists = p.Assists
			correctIndex = i
		}
	}

	// Crear opciones
	options := make([]string, 4)
	for i, p := range selected {
		options[i] = fmt.Sprintf("%s (%s) - %d asistencias", p.Name, p.Team, p.Assists)
	}

	return &Quiz{
		ID:            fmt.Sprintf("assists_%d", time.Now().Unix()),
		Type:          "who_has_more_assists",
		Question:      "¿Quién tiene más asistencias esta temporada?",
		Options:       options,
		CorrectAnswer: correctIndex,
		PlayerData:    selected,
		Difficulty:    "medium",
		Points:        10,
	}
}

// GenerateWhoIsYounger genera un quiz de "¿Quién es más joven?"
func (qg *QuizGenerator) GenerateWhoIsYounger() *Quiz {
	// Filtrar jugadores con edad
	var playersWithAge []Player
	for _, p := range qg.Players {
		if p.Age != "" {
			playersWithAge = append(playersWithAge, p)
		}
	}

	if len(playersWithAge) < 4 {
		return nil
	}

	// Seleccionar 4 jugadores aleatorios
	rand.Seed(time.Now().UnixNano())
	rand.Shuffle(len(playersWithAge), func(i, j int) {
		playersWithAge[i], playersWithAge[j] = playersWithAge[j], playersWithAge[i]
	})

	selected := playersWithAge[:4]

	// Encontrar el más joven
	minAge := 100
	correctIndex := 0
	for i, p := range selected {
		age := parseAge(p.Age)
		if age > 0 && age < minAge {
			minAge = age
			correctIndex = i
		}
	}

	// Crear opciones
	options := make([]string, 4)
	for i, p := range selected {
		options[i] = fmt.Sprintf("%s (%s) - %s años", p.Name, p.Team, p.Age)
	}

	return &Quiz{
		ID:            fmt.Sprintf("age_%d", time.Now().Unix()),
		Type:          "who_is_younger",
		Question:      "¿Quién es más joven?",
		Options:       options,
		CorrectAnswer: correctIndex,
		PlayerData:    selected,
		Difficulty:    "easy",
		Points:        5,
	}
}

// GenerateNationalityQuiz genera un quiz de nacionalidad
func (qg *QuizGenerator) GenerateNationalityQuiz() *Quiz {
	// Filtrar jugadores con nacionalidades
	var playersWithNationality []Player
	for _, p := range qg.Players {
		if len(p.Nationalities) > 0 {
			playersWithNationality = append(playersWithNationality, p)
		}
	}

	if len(playersWithNationality) < 4 {
		return nil
	}

	// Seleccionar un jugador aleatorio
	rand.Seed(time.Now().UnixNano())
	selectedPlayer := playersWithNationality[rand.Intn(len(playersWithNationality))]

	// Obtener nacionalidades únicas para las opciones
	nationalities := make(map[string]bool)
	for _, p := range playersWithNationality {
		for _, nat := range p.Nationalities {
			nationalities[nat] = true
		}
	}

	// Crear opciones (incluyendo la correcta)
	options := []string{selectedPlayer.Nationalities[0]}
	correctIndex := 0

	// Agregar opciones incorrectas
	for nat := range nationalities {
		if nat != selectedPlayer.Nationalities[0] && len(options) < 4 {
			options = append(options, nat)
		}
	}

	// Si no hay suficientes nacionalidades, duplicar algunas
	for len(options) < 4 {
		options = append(options, options[rand.Intn(len(options))])
	}

	// Mezclar opciones
	rand.Shuffle(len(options), func(i, j int) {
		options[i], options[j] = options[j], options[i]
	})

	// Encontrar el índice de la respuesta correcta
	for i, opt := range options {
		if opt == selectedPlayer.Nationalities[0] {
			correctIndex = i
			break
		}
	}

	return &Quiz{
		ID:            fmt.Sprintf("nationality_%d", time.Now().Unix()),
		Type:          "nationality_quiz",
		Question:      fmt.Sprintf("¿De qué nacionalidad es %s?", selectedPlayer.Name),
		Options:       options,
		CorrectAnswer: correctIndex,
		PlayerData:    []Player{selectedPlayer},
		Difficulty:    "easy",
		Points:        5,
	}
}

// GenerateTeamQuiz genera un quiz de "¿En qué equipo juega?"
func (qg *QuizGenerator) GenerateTeamQuiz() *Quiz {
	// Obtener equipos únicos
	teams := make(map[string]bool)
	for _, p := range qg.Players {
		if p.Team != "" {
			teams[p.Team] = true
		}
	}

	if len(teams) < 4 {
		return nil
	}

	// Seleccionar un jugador aleatorio
	rand.Seed(time.Now().UnixNano())
	selectedPlayer := qg.Players[rand.Intn(len(qg.Players))]

	// Crear opciones (incluyendo la correcta)
	teamList := make([]string, 0, len(teams))
	for team := range teams {
		teamList = append(teamList, team)
	}

	options := []string{selectedPlayer.Team}
	correctIndex := 0

	// Agregar opciones incorrectas
	for _, team := range teamList {
		if team != selectedPlayer.Team && len(options) < 4 {
			options = append(options, team)
		}
	}

	// Si no hay suficientes equipos, duplicar algunos
	for len(options) < 4 {
		options = append(options, options[rand.Intn(len(options))])
	}

	// Mezclar opciones
	rand.Shuffle(len(options), func(i, j int) {
		options[i], options[j] = options[j], options[i]
	})

	// Encontrar el índice de la respuesta correcta
	for i, opt := range options {
		if opt == selectedPlayer.Team {
			correctIndex = i
			break
		}
	}

	return &Quiz{
		ID:            fmt.Sprintf("team_%d", time.Now().Unix()),
		Type:          "team_quiz",
		Question:      fmt.Sprintf("¿En qué equipo juega %s?", selectedPlayer.Name),
		Options:       options,
		CorrectAnswer: correctIndex,
		PlayerData:    []Player{selectedPlayer},
		Difficulty:    "easy",
		Points:        5,
	}
}

// LoadPlayersFromFile carga jugadores desde un archivo JSON
func LoadPlayersFromFile(filename string) ([]Player, error) {
	data, err := os.ReadFile(filename)
	if err != nil {
		return nil, err
	}

	var players []Player
	if err := json.Unmarshal(data, &players); err != nil {
		return nil, err
	}

	return players, nil
}

// LoadPlayersFromMultipleFiles carga jugadores desde múltiples archivos
func LoadPlayersFromMultipleFiles(filenames []string) ([]Player, error) {
	var allPlayers []Player

	for _, filename := range filenames {
		players, err := LoadPlayersFromFile(filename)
		if err != nil {
			continue // Ignorar archivos que no se pueden cargar
		}
		allPlayers = append(allPlayers, players...)
	}

	return allPlayers, nil
}

// parseAge convierte la edad de string a int
func parseAge(ageStr string) int {
	var age int
	fmt.Sscanf(ageStr, "%d", &age)
	return age
}

// GenerateRandomQuiz genera un quiz aleatorio de cualquier tipo
func (qg *QuizGenerator) GenerateRandomQuiz() *Quiz {
	quizTypes := []func() *Quiz{
		qg.GenerateWhoHasMoreGoals,
		qg.GenerateWhoHasMoreAssists,
		qg.GenerateWhoIsYounger,
		qg.GenerateNationalityQuiz,
		qg.GenerateTeamQuiz,
	}

	rand.Seed(time.Now().UnixNano())
	quizType := quizTypes[rand.Intn(len(quizTypes))]

	return quizType()
}

// GenerateQuizSet genera un conjunto de quizzes para una sesión
func (qg *QuizGenerator) GenerateQuizSet(count int) []*Quiz {
	var quizzes []*Quiz

	for i := 0; i < count; i++ {
		quiz := qg.GenerateRandomQuiz()
		if quiz != nil {
			quizzes = append(quizzes, quiz)
		}
	}

	return quizzes
}
