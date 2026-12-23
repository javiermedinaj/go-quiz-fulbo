import QuizCard, { type QuizType } from './QuizCard';

const quizTypes: QuizType[] = [
  {
    id: 'bingo-game',
    title: 'Futbol Bingo',
    description: 'Completa el cartón de bingo',
    image: '/paqueta.png',
    estimatedTime: '1 min',
    isNew: false,
    color: 'from-red-100 to-orange-100',
    hoverColor: 'hover:from-red-600 hover:to-orange-100'
  },
  {
    id: 'nationality-quiz',
    title: 'Nacionalidad',
    description: 'Adivina de dónde son',
    image: '/nationality.png',
    estimatedTime: '2-3 min',
    isNew: false,
    color: 'from-green-100 to-emerald-100',
    hoverColor: 'hover:from-green-600 hover:to-emerald-700'
  },
  {
    id: 'age-quiz',
    title: 'Adivina la edad',
    description: 'Cuántos años tienen',
    image: '/pepesand.png',
    estimatedTime: '4-5 min',
    isNew: false,
    color: 'from-purple-100 to-pink-100',
    hoverColor: 'hover:from-purple-600 hover:to-pink-700'
  },
  {
    id: 'stats-quiz',
    title: 'Estadísticas',
    description: 'Tabla y goleadores',
    image: '/jijitapia.png',
    estimatedTime: '3-4 min',
    isNew: false,
    color: 'from-indigo-100 to-blue-100',
    hoverColor: 'hover:from-indigo-600 hover:to-blue-700'
  },
 
];

const QuizGrid = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-8 mb-12">
      {quizTypes.map((quiz) => (
        <QuizCard key={quiz.id} quiz={quiz} />
      ))}
    </div>
  );
};

export default QuizGrid;
