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
];

const QuizGrid = () => {
  return (
    <section id="modos" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(244,242,236,0.18)] pb-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9a9e99]">
            Archivo de juegos
          </div>
          <h2 className="mt-1 font-display text-3xl uppercase text-[#f4f2ec] sm:text-4xl">
            6 modos disponibles
          </h2>
        </div>
        <span className="text-xs text-[#9a9e99]">
          Elegí un desafío para arrancar
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {quizTypes.map((quiz) => (
          <QuizCard key={quiz.id} quiz={quiz} />
        ))}
      </div>
    </section>
  );
};

export default QuizGrid;
