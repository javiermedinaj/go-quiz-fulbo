# Fulbo Quiz (`go-quiz-fulbo`)

Aplicación full-stack de trivias y minijuegos de fútbol con datos de las 5 grandes ligas europeas (Premier League, La Liga, Bundesliga, Serie A y Ligue 1), además de estadísticas de Liga Argentina, Brasileirao y Copa Libertadores.

## Estructura del proyecto

- **`backend/`** — API REST en Go (`gin`) + scrapers + datos JSON (`scrape_*`).
- **`fulboquiz/`** — Frontend en React 19 + TypeScript + Vite + Tailwind CSS v4.

## Modos de juego (Frontend)

- **Futbol Bingo** (`/bingo-game`)
- **Nacionalidad** (`/nationality-quiz`)
- **Adivina la edad** (`/age-quiz`)
- **Estadísticas** (`/stats-quiz`)
- **Preguntas** (`/questions`)
- **Box2Box** (`/b2b-game`)
- **Dashboard Admin** (`/login`, `/dashboard`)

## Requisitos

- Go `1.24+`
- Node.js `20+` y npm

## Ejecución local

### 1. Backend

```bash
cd backend
go mod tidy
go run ./cmd/api
```

Variables de entorno opcionales:

| Variable | Default | Descripción |
|---|---|---|
| `PORT` | `8080` | Puerto HTTP del servidor |
| `GIN_MODE` | `debug` | `debug` o `release` |
| `CORS_ORIGIN` | `*` | Origen(es) permitidos separados por coma |
| `ADMIN_USERNAME` | `admin` | Usuario del dashboard admin |
| `ADMIN_PASSWORD` | `1234` | Contraseña del dashboard (cambiar en producción) |
| `AUTH_TOKEN` | `dummy-token-12345` | Token de sesión (cambiar en producción) |

### 2. Frontend

```bash
cd fulboquiz
npm install
npm run dev
```

Para apuntar a otra URL de API, configurá `VITE_API_BASE_URL` en `.env` (por defecto `http://localhost:8080`).

## Endpoints principales

- `GET /health` — Health check del servidor
- `GET /` — Información de la API y ligas disponibles
- `GET /api/list/:league` — Lista de equipos de una liga
- `GET /api/get/:league/:team` — Datos y plantilla de un equipo
- `GET /api/quiz/questions?count=N` — Preguntas aleatorias del quiz
- `GET /api/stats/:league/anual` — Tabla de posiciones / tabla anual
- `GET /api/stats/:league/goalscorer?limit=N` — Goleadores
- `GET /api/b2b/game/random` — Juego Box2Box aleatorio
- `GET /api/b2b/game/:id` — Juego Box2Box por ID
- `GET /api/b2b/players` — Jugadores para Box2Box
- `POST /api/auth/login` — Autenticación de administrador
- `/api/dashboard/*` — CRUD de jugadores y juegos Box2Box (requiere `Bearer <token>`)

## Tests y build

```bash
# Backend
cd backend
go test ./...
go build ./...

# Frontend
cd fulboquiz
npm run build
```

## Docker

Desde la raíz del repositorio:

```bash
docker build -t go-quiz-fulbo .
docker run -p 8080:8080 -e ADMIN_PASSWORD=tu-password-seguro go-quiz-fulbo
```
