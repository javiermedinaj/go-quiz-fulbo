import QuizCard, { type QuizType } from './QuizCard';

const quizTypes: QuizType[] = [
  {
    id: 'bingo-game',
    title: 'Futbol Bingo',
    description: 'Completá el cartón relacionando jugadores con su club, selección y edad.',
    image: '/paqueta.png',
    estimatedTime: '2-3 min',
    badge: 'Destacado',
    featured: true,
  },
  {
    id: 'nationality-quiz',
    title: 'Nacionalidad',
    description: 'Adiviná de qué país es cada jugador antes de que se acabe el reloj.',
    image: '/nationality.png',
    estimatedTime: '2-3 min',
    badge: 'Clásico',
  },
  {
    id: 'age-quiz',
    title: 'Adivina la edad',
    description: '¿Cuántos años tienen hoy los cracks de las grandes ligas?',
    image: '/pepesand.png',
    estimatedTime: '3-4 min',
  },
  {
    id: 'stats-quiz',
    title: 'Estadísticas',
    description: 'Compará tablas de posiciones y goleadores de Argentina, Europa y más.',
    image: '/jijitapia.png',
    estimatedTime: '3-4 min',
    badge: 'Ligas + Copa',
  },
  {
    id: 'questions',
    title: 'Preguntas',
    description: 'Listá respuestas y sumá racha en desafíos cronometrados de fútbol.',
    image: '/mono.png',
    estimatedTime: '2 min',
    badge: 'Nuevo',
  },
  {
    id: 'b2b-game',
    title: 'Box2Box',
    description: 'Encontrá el jugador exacto que cumpla la fila y la columna del tablero.',
    image: '/sarachi.png',
    estimatedTime: '3-5 min',
    badge: 'Grilla',
  },
];

const QuizGrid = () => {
  return (
    <section id="modos" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Elegí tu desafío
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#eef5f0] sm:text-4xl">
            Modos de juego
          </h2>
        </div>
        <p className="max-w-md text-sm text-[#93a89d]">
          Todos los modos corren directo sobre Next.js y Route Handlers en Go, sin servidores externos.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {quizTypes.map((quiz) => (
          <QuizCard key={quiz.id} quiz={quiz} />
        ))}
      </div>
    </section>
  );
};

export default QuizGrid;
