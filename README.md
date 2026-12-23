# Fulbo Quiz (`go-quiz-fulbo`)

Aplicación unificada de trivias y minijuegos de fútbol construida con **Next.js 16.5 (Turbopack)** y **Route Handlers nativos en Go (`route.go`)** con datos embebidos (`//go:embed`), lista para desplegarse en un **único proyecto de Vercel** sin necesidad de servidores separados.

## Arquitectura actual (raíz del repo)

- **`src/app/`** — Páginas Next.js App Router:
  - `/` — Home rediseñada con bento grid y todos los modos desbloqueados
  - `/bingo-game` — Futbol Bingo
  - `/nationality-quiz` — Nacionalidad
  - `/age-quiz` — Adivina la edad
  - `/stats-quiz` — Estadísticas (tablas y goleadores)
  - `/questions` — Preguntas cronometradas
  - `/b2b-game` — Box2Box
- **`src/app/api/**/route.go`** — API REST nativa en Go (`experimental.goRoutes: true`):
  - `GET /api/health`
  - `GET /api/list/[league]`
  - `GET /api/get/[league]/[team]`
  - `GET /api/players/random?count=N&league=X`
  - `GET /api/quiz/questions?count=N`
  - `GET /api/stats/[league]/anual`
  - `GET /api/stats/[league]/goalscorer?limit=N`
  - `GET /api/b2b/game/random`
  - `GET /api/b2b/game/[id]`
  - `GET /api/b2b/players`
- **`internal/data/`** — Capa de datos Go con `//go:embed json` (~2.4 MB embebidos en el binario, cero errores de ruta en serverless).
- **`backend/`** — Código legacy de scrapers y servidor Gin original (útil si querés volver a correr los scrapers para actualizar los JSON).
- **`fulboquiz/`** — Frontend Vite legacy conservado temporalmente como referencia.

## Requisitos locales

- Node.js `20+`
- Go `1.24+` (para compilar los `route.go` en `next dev` / `next build`)

## Ejecución local

```bash
npm install
npm run dev
```

Build de producción y tests de datos Go:

```bash
go test ./...
npm run build
npm run start
```

## Deploy en Vercel

Al importar el repositorio en Vercel:
- **Root Directory:** raíz del repo (`./`) — ya no hace falta apuntar a `fulboquiz/` ni usar Render.
- **Framework Preset:** Next.js (detectado automáticamente).
- **Nota sobre el Dashboard Admin:** los endpoints CRUD del backend viejo escribían archivos `.json` al disco local. En Vercel Serverless el filesystem es efímero, por lo que para persistir ediciones desde un panel admin en producción se recomienda sumar una base de datos externa (por ejemplo Vercel Postgres / Neon / Supabase).
