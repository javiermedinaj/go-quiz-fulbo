import QuizCard, { type QuizType } from './QuizCard';

const quizTypes: QuizType[] = [
  {
    id: 'b2b-game',
    index: '01',
    title: 'Box2Box',
    description: 'Grilla 3×3 con fotos reales, banderas y 11.900 jugadores históricos y actuales.',
    image: '/sarachi.png',
    estimatedTime: '3-5 min',
    tag: 'Grilla',
  },
  {
    id: 'bingo-game',
    index: '02',
    title: 'Futbol Bingo',
    description: 'Completá el cartón relacionando club, selección y edad antes de que corra el reloj.',
    image: '/paqueta.png',
    estimatedTime: '2-3 min',
    tag: 'Clásico',
  },
  {
    id: 'nationality-quiz',
    index: '03',
    title: 'Nacionalidad',
    description: 'Adiviná de qué país es cada jugador de las 5 grandes ligas.',
    image: '/nationality.png',
    estimatedTime: '2-3 min',
    tag: 'Quiz',
  },
  {
    id: 'age-quiz',
    index: '04',
    title: 'Adivina la edad',
    description: 'Calculá la edad exacta de figuras y promesas europeas.',
    image: '/pepesand.png',
    estimatedTime: '3-4 min',
    tag: 'Quiz',
  },
  {
    id: 'stats-quiz',
    index: '05',
    title: 'Estadísticas',
    description: 'Compará tablas y goleadores de Argentina, Europa, Brasil y Libertadores.',
    image: '/jijitapia.png',
    estimatedTime: '3-4 min',
    tag: 'Datos',
  },
  {
    id: 'questions',
    index: '06',
    title: 'Preguntas',
    description: 'Listá respuestas y sostené tu racha en desafíos cronometrados.',
    image: '/mono.png',
    estimatedTime: '2 min',
    tag: 'Lista',
  },
  {
    id: 'missing-11',
    index: '07',
    title: 'Missing 11',
    description: 'Completá los 11 titulares de partidos clásicos por dorsal, goles y formación.',
    image: '/pele.png',
    estimatedTime: '3 min',
    tag: 'Once',
  },
];

const QuizGrid = () => {
  return (
    <section id="modos" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight text-[#ededed]">
          Modos de juego
        </h2>
        <span className="font-mono text-xs text-[#666666]">
          7 disponibles
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {quizTypes.map((quiz) => (
          <QuizCard key={quiz.id} quiz={quiz} />
        ))}
      </div>
    </section>
  );
};

export default QuizGrid;
