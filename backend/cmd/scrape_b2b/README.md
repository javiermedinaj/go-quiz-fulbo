# BOX2BOX Scraper

Este scraper descarga datos del juego BOX2BOX de playfootball.games.

## Endpoints

- **Players (respuestas)**: `https://cdn.playfootball.games//api/box2box/eu1/players.json?v=1`
  - Se scrapea una sola vez (base de datos de jugadores)
  
- **Daily Games (consignas)**: `https://playfootball.games/api/box2box/eu1/daily/{id}.json?v=1`
  - Se scrapea por rango de IDs (ej: 757-921)
  - Cada ID representa un juego diario diferente

## Uso

### Scrapear solo players (una vez)
```bash
cd backend
go run cmd/scrape_b2b/main.go -players
```

### Scrapear solo juegos diarios
```bash
cd backend
go run cmd/scrape_b2b/main.go -games -start 757 -end 921
```

### Scrapear ambos
```bash
cd backend
go run cmd/scrape_b2b/main.go -players -games -start 757 -end 921
```

## Estructura de datos

Los datos se guardan en:
- `data/players/players.json` - Base de datos de jugadores
- `data/games/{id}.json` - Juegos diarios (ej: `757.json`, `758.json`, etc.)

## Ejemplo de datos

### Players JSON
```json
{
  "players": [
    {
      "n": "Adailton",
      "v": [6, 111, 130, 132, 210, 298, 403, 566],
      "p": "ST",
      "a": "17/02/1982"
    }
  ]
}
```

### Game JSON
```json
{
  "remit": [
    [
      {
        "id": 339,
        "displayName": "Serie A Golden Boot"
      }
    ],
    [
      {
        "id": 83,
        "displayName": "MIL"
      }
    ]
  ]
}
```

## Notas

- El scraper incluye una pausa de 200ms entre requests para no sobrecargar el servidor
- Los juegos que no existen (404) se saltan automáticamente
- Al final se muestra un resumen con estadísticas del scraping

