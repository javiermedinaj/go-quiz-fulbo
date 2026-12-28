'use client';

import { useState, useEffect } from 'react';
import { apiService } from '@/services/apiService';

interface TeamStats {
  name: string;
  position: number;
  points: number;
  matches_played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
}

interface PlayerStats {
  name: string;
  goals: number;
  team: string;
  position: string;
}

type QuestionType = 'table' | 'scorer';

interface Question {
  type: QuestionType;
  question: string;
  correctAnswer: 'mayor' | 'menor' | 'igual';
  option1: string;
  option2: string;
  option1Data: any;
  option2Data: any;
  comparisonValue: string;
}

interface AnswerHistory {
  question: string;
  userAnswer: 'mayor' | 'menor' | 'igual';
  correctAnswer: 'mayor' | 'menor' | 'igual';
  isCorrect: boolean;
  option1: string;
  option2: string;
  option1Value: number;
  option2Value: number;
  type: QuestionType;
}

const LEAGUES = [
  { value: 'argentina', label: 'Liga Argentina' },
  { value: 'premier', label: 'Premier League' },
  { value: 'laliga', label: 'La Liga' },
  { value: 'seriea', label: 'Serie A' },
  { value: 'bundesliga', label: 'Bundesliga' },
  { value: 'ligue1', label: 'Ligue 1' },
];

const StatsQuiz = () => {
  const [selectedLeague, setSelectedLeague] = useState<string>('argentina');
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);
  const [annualTable, setAnnualTable] = useState<TeamStats[]>([]);
  const [topScorers, setTopScorers] = useState<PlayerStats[]>([]);
  const [timeLeft, setTimeLeft] = useState(10);
  const [timerActive, setTimerActive] = useState(false);
  const [answerHistory, setAnswerHistory] = useState<AnswerHistory[]>([]);
  const totalQuestions = 10;

  useEffect(() => {
    loadData();
  }, [selectedLeague]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tableData, scorersData] = await Promise.all([
        apiService.getAnnualTable(selectedLeague),
        apiService.getTopScorers(selectedLeague, 20)
      ]);

      const table = tableData.table || [];
      const scorers = scorersData.scorers || [];
      
      setAnnualTable(table);
      setTopScorers(scorers);
      
      // Resetear el juego cuando cambia la liga
      setScore(0);
      setQuestionsAnswered(0);
      setStreak(0);
      setGameFinished(false);
      setShowResult(false);
      setAnswerHistory([]);
      
      if (table.length > 0 && scorers.length > 0) {
        loadQuestion(table, scorers);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadQuestion = (table: TeamStats[], scorers: PlayerStats[]) => {
    if (table.length === 0 || scorers.length === 0) return;

    const questionType: QuestionType = Math.random() > 0.5 ? 'table' : 'scorer';
    let question: Question | null = null;
    let attempts = 0;
    const maxAttempts = 20; // Evitar loops infinitos

    while (attempts < maxAttempts) {
      if (questionType === 'table') {
        // Pregunta de comparación: ¿Qué equipo tiene más/menos puntos?
        const shuffled = [...table].sort(() => 0.5 - Math.random());
        const team1 = shuffled[0];
        const team2 = shuffled[1];
        
        // Si tienen los mismos puntos, intentar con otros equipos
        if (team1.points === team2.points) {
          attempts++;
          continue;
        }
        
        const isGreater = team1.points > team2.points;
        const correctAnswer = isGreater ? 'mayor' : 'menor';

        const tableType = selectedLeague === 'argentina' ? 'tabla anual' : 'tabla';
        question = {
          type: 'table',
          question: `¿${team1.name} tiene más o menos puntos que ${team2.name} en la ${tableType}?`,
          correctAnswer,
          option1: team1.name,
          option2: team2.name,
          option1Data: team1,
          option2Data: team2,
          comparisonValue: 'puntos'
        };
        break;
      } else {
        // Pregunta sobre goleadores: ¿Quién tiene más/menos goles?
        const topScorersFiltered = scorers.filter(s => s.goals > 0);
        if (topScorersFiltered.length < 2) {
          // Si no hay suficientes goleadores, cargar otra pregunta de tabla
          loadQuestion(table, scorers);
          return;
        }

        const shuffled = [...topScorersFiltered].sort(() => 0.5 - Math.random());
        const scorer1 = shuffled[0];
        const scorer2 = shuffled[1];
        
        // Si tienen los mismos goles, intentar con otros jugadores
        if (scorer1.goals === scorer2.goals) {
          attempts++;
          continue;
        }
        
        const isGreater = scorer1.goals > scorer2.goals;
        const correctAnswer = isGreater ? 'mayor' : 'menor';

        question = {
          type: 'scorer',
          question: `¿${scorer1.name} tiene más o menos goles que ${scorer2.name}?`,
          correctAnswer,
          option1: scorer1.name,
          option2: scorer2.name,
          option1Data: scorer1,
          option2Data: scorer2,
          comparisonValue: 'goles'
        };
        break;
      }
    }

    // Si después de varios intentos no encontramos una pregunta válida, usar la primera disponible
    if (question === null && attempts >= maxAttempts) {
      if (questionType === 'table') {
        const shuffled = [...table].sort(() => 0.5 - Math.random());
        const team1 = shuffled[0];
        const team2 = shuffled[1];
        const isGreater = team1.points > team2.points;
        const correctAnswer = isGreater ? 'mayor' : (team1.points < team2.points ? 'menor' : 'igual');
        const tableType = selectedLeague === 'argentina' ? 'tabla anual' : 'tabla';
        question = {
          type: 'table',
          question: `¿${team1.name} tiene más, menos o iguales puntos que ${team2.name} en la ${tableType}?`,
          correctAnswer,
          option1: team1.name,
          option2: team2.name,
          option1Data: team1,
          option2Data: team2,
          comparisonValue: 'puntos'
        };
      } else {
        const topScorersFiltered = scorers.filter(s => s.goals > 0);
        if (topScorersFiltered.length >= 2) {
          const shuffled = [...topScorersFiltered].sort(() => 0.5 - Math.random());
          const scorer1 = shuffled[0];
          const scorer2 = shuffled[1];
          const isGreater = scorer1.goals > scorer2.goals;
          const correctAnswer = isGreater ? 'mayor' : (scorer1.goals < scorer2.goals ? 'menor' : 'igual');
          question = {
            type: 'scorer',
            question: `¿${scorer1.name} tiene más, menos o iguales goles que ${scorer2.name}?`,
            correctAnswer,
            option1: scorer1.name,
            option2: scorer2.name,
            option1Data: scorer1,
            option2Data: scorer2,
            comparisonValue: 'goles'
          };
        }
      }
    }

    if (question !== null) {
      setCurrentQuestion(question);
      setSelectedAnswer('');
      setShowResult(false);
      setTimeLeft(10);
      setTimerActive(true);
    } else {
      // Si no se pudo generar una pregunta, recargar
      loadQuestion(table, scorers);
    }
  };

  // Reset timer cuando cambia la pregunta
  useEffect(() => {
    if (currentQuestion && !showResult) {
      setTimeLeft(10);
      setTimerActive(true);
    }
  }, [currentQuestion?.question]);

  // Timer effect
  useEffect(() => {
    if (!timerActive || gameFinished || !currentQuestion || showResult) return;

    if (timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && currentQuestion) {
      // Tiempo agotado - marcar como incorrecto automáticamente
      setTimerActive(false);
      const timeoutAnswer: 'mayor' = 'mayor'; // Respuesta incorrecta por defecto
      setSelectedAnswer(timeoutAnswer);
      setShowResult(true);
      const newQuestionsAnswered = questionsAnswered + 1;
      setQuestionsAnswered(newQuestionsAnswered);
      setStreak(0);

      // Guardar en el historial
      const historyEntry: AnswerHistory = {
        question: currentQuestion.question,
        userAnswer: timeoutAnswer,
        correctAnswer: currentQuestion.correctAnswer,
        isCorrect: false,
        option1: currentQuestion.option1,
        option2: currentQuestion.option2,
        option1Value: currentQuestion.type === 'table' 
          ? currentQuestion.option1Data.points 
          : currentQuestion.option1Data.goals,
        option2Value: currentQuestion.type === 'table'
          ? currentQuestion.option2Data.points
          : currentQuestion.option2Data.goals,
        type: currentQuestion.type
      };
      setAnswerHistory(prev => [...prev, historyEntry]);

      const stats = {
        totalQuizzes: newQuestionsAnswered,
        averageScore: Math.round((score / newQuestionsAnswered) * 100),
        bestStreak: bestStreak
      };
      localStorage.setItem('futbolquiz-stats', JSON.stringify(stats));

      // Avanzar automáticamente después de 1.5 segundos
      setTimeout(() => {
        if (newQuestionsAnswered >= totalQuestions) {
          setGameFinished(true);
        } else {
          loadQuestion(annualTable, topScorers);
        }
      }, 1500);
    }
  }, [timeLeft, timerActive, gameFinished, currentQuestion, showResult, questionsAnswered, score, bestStreak, annualTable, topScorers, totalQuestions]);

  const handleAnswerSelect = (answer: 'mayor' | 'menor' | 'igual') => {
    if (showResult || !currentQuestion) return;
    
    setSelectedAnswer(answer);
    setShowResult(true);
    setTimerActive(false);
    const newQuestionsAnswered = questionsAnswered + 1;
    setQuestionsAnswered(newQuestionsAnswered);

    const isCorrect = answer === currentQuestion.correctAnswer;
    
    // Guardar en el historial
    const historyEntry: AnswerHistory = {
      question: currentQuestion.question,
      userAnswer: answer,
      correctAnswer: currentQuestion.correctAnswer,
      isCorrect,
      option1: currentQuestion.option1,
      option2: currentQuestion.option2,
      option1Value: currentQuestion.type === 'table' 
        ? currentQuestion.option1Data.points 
        : currentQuestion.option1Data.goals,
      option2Value: currentQuestion.type === 'table'
        ? currentQuestion.option2Data.points
        : currentQuestion.option2Data.goals,
      type: currentQuestion.type
    };
    setAnswerHistory(prev => [...prev, historyEntry]);
    
    if (isCorrect) {
      setScore(score + 1);
      setStreak(streak + 1);
      if (streak + 1 > bestStreak) {
        setBestStreak(streak + 1);
      }
    } else {
      setStreak(0);
    }

    const stats = {
      totalQuizzes: newQuestionsAnswered,
      averageScore: Math.round(((score + (isCorrect ? 1 : 0)) / newQuestionsAnswered) * 100),
      bestStreak: Math.max(bestStreak, streak + (isCorrect ? 1 : 0))
    };
    localStorage.setItem('futbolquiz-stats', JSON.stringify(stats));

    // Avanzar automáticamente después de 1.5 segundos
    setTimeout(() => {
      if (newQuestionsAnswered >= totalQuestions) {
        setGameFinished(true);
      } else {
        loadQuestion(annualTable, topScorers);
      }
    }, 1500);
  };

  const restartGame = () => {
    setScore(0);
    setQuestionsAnswered(0);
    setStreak(0);
    setGameFinished(false);
    setShowResult(false);
    setAnswerHistory([]);
    if (annualTable.length > 0 && topScorers.length > 0) {
      loadQuestion(annualTable, topScorers);
    }
  };

  const handleLeagueChange = (league: string) => {
    setSelectedLeague(league);
  };

  const getOptionStyle = (option: 'mayor' | 'menor' | 'igual') => {
    if (!showResult || !currentQuestion) {
      return 'bg-white/5 hover:bg-white/10 border-white/20 hover:border-white/30 text-white';
    }
    
    if (option === currentQuestion.correctAnswer) {
      return 'bg-green-600 border-green-500 text-white';
    }
    
    if (option === selectedAnswer && option !== currentQuestion.correctAnswer) {
      return 'bg-red-600 border-red-500 text-white';
    }
    
    return 'bg-white/5 border-white/10 text-white/50';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c0f0e]">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-white/70 text-lg">Cargando datos...</p>
          </div>
        </div>
      </div>
    );
  }

  if (gameFinished) {
    return (
      <div className="min-h-screen bg-[#0c0f0e]">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-6">Resultados</h2>
            <div className="space-y-4 mb-8">
              <div>
                <div className="text-4xl font-bold text-blue-400">{score}/{totalQuestions}</div>
                <div className="text-white/70">Puntuación Final</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-400">{Math.round((score / totalQuestions) * 100)}%</div>
                <div className="text-white/70">Porcentaje de Aciertos</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-400">{bestStreak}</div>
                <div className="text-white/70">Mejor Racha</div>
              </div>
            </div>
            <button
              onClick={restartGame}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
            >
              Jugar de Nuevo
            </button>
          </div>

          {/* Historial de Respuestas */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6">
            <h3 className="text-2xl font-bold text-white mb-6">Resumen de Respuestas</h3>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {answerHistory.map((entry, index) => (
                <div
                  key={index}
                  className={`border-2 rounded-lg p-4 ${
                    entry.isCorrect
                      ? 'border-green-500/50 bg-green-500/10'
                      : 'border-red-500/50 bg-red-500/10'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="text-white font-semibold mb-1">{entry.question}</p>
                      <div className="text-sm text-white/70 space-y-1">
                        <p>
                          {entry.option1}: {entry.option1Value} {entry.type === 'table' ? 'puntos' : 'goles'}
                        </p>
                        <p>
                          {entry.option2}: {entry.option2Value} {entry.type === 'table' ? 'puntos' : 'goles'}
                        </p>
                      </div>
                    </div>
                    <div className={`ml-4 px-3 py-1 rounded-full text-sm font-semibold ${
                      entry.isCorrect
                        ? 'bg-green-500 text-white'
                        : 'bg-red-500 text-white'
                    }`}>
                      {entry.isCorrect ? '✓' : '✗'}
                    </div>
                  </div>
                  <div className="flex gap-4 text-sm mt-3">
                    <div>
                      <span className="text-white/50">Tu respuesta: </span>
                      <span className={`font-semibold ${
                        entry.isCorrect ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {entry.userAnswer === 'mayor' ? 'MÁS' : entry.userAnswer === 'menor' ? 'MENOS' : 'IGUALES'}
                      </span>
                    </div>
                    {!entry.isCorrect && (
                      <div>
                        <span className="text-white/50">Correcta: </span>
                        <span className="text-green-400 font-semibold">
                          {entry.correctAnswer === 'mayor' ? 'MÁS' : entry.correctAnswer === 'menor' ? 'MENOS' : 'IGUALES'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0f0e]">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8">
          <div className="flex flex-col gap-4 mb-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
                  Quiz de Estadísticas
                </h1>
                <p className="text-white/70">
                  {currentQuestion?.type === 'table' 
                    ? '¿Sabes quién está en qué posición?' 
                    : '¿Conoces a los goleadores?'}
                </p>
              </div>
              <div className="flex gap-6 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-400">
                    {score}/{questionsAnswered || 0}
                  </div>
                  <div className="text-white/50 text-sm">Puntuación</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-400">
                    {questionsAnswered}/{totalQuestions}
                  </div>
                  <div className="text-white/50 text-sm">Progreso</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-400">
                    {streak}
                  </div>
                  <div className="text-white/50 text-sm">Racha</div>
                </div>
                {!showResult && currentQuestion && (
                  <div>
                    <div className={`text-2xl font-bold ${
                      timeLeft <= 10 ? 'text-red-400' : timeLeft <= 20 ? 'text-yellow-400' : 'text-white'
                    }`}>
                      {timeLeft}s
                    </div>
                    <div className="text-white/50 text-sm">Tiempo</div>
                  </div>
                )}
              </div>
            </div>
            <div className="border-t border-white/10 pt-4">
              <label className="block text-white/70 text-sm mb-2">Seleccionar Liga:</label>
              <select
                value={selectedLeague}
                onChange={(e) => handleLeagueChange(e.target.value)}
                disabled={loading || questionsAnswered > 0}
                className="w-full sm:w-auto px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {LEAGUES.map((league) => (
                  <option key={league.value} value={league.value} className="bg-gray-800">
                    {league.label}
                  </option>
                ))}
              </select>
              {questionsAnswered > 0 && (
                <p className="text-white/50 text-xs mt-2">
                  No se puede cambiar de liga durante el juego. Reinicia para cambiar.
                </p>
              )}
            </div>
          </div>
        </div>

        {currentQuestion && (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 text-center">
              {currentQuestion.question}
            </h2>
            
            <div className={`grid gap-4 max-w-2xl mx-auto ${
              currentQuestion.correctAnswer === 'igual' ? 'grid-cols-3' : 'grid-cols-2'
            }`}>
              <button
                onClick={() => handleAnswerSelect('mayor')}
                disabled={showResult}
                className={`p-6 rounded-xl border-2 transition-all duration-200 font-bold text-xl ${getOptionStyle('mayor')} ${
                  !showResult ? 'hover:scale-105 cursor-pointer' : 'cursor-default'
                }`}
              >
                <div className="flex flex-col items-center justify-center gap-2">
                  <span>MÁS</span>
                  {showResult && 'mayor' === currentQuestion.correctAnswer && (
                    <span className="text-2xl">✓</span>
                  )}
                  {showResult && 'mayor' === selectedAnswer && 'mayor' !== currentQuestion.correctAnswer && (
                    <span className="text-2xl">✗</span>
                  )}
                </div>
              </button>
              {currentQuestion.correctAnswer === 'igual' && (
                <button
                  onClick={() => handleAnswerSelect('igual')}
                  disabled={showResult}
                  className={`p-6 rounded-xl border-2 transition-all duration-200 font-bold text-xl ${getOptionStyle('igual')} ${
                    !showResult ? 'hover:scale-105 cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <span>IGUALES</span>
                    {showResult && 'igual' === currentQuestion.correctAnswer && (
                      <span className="text-2xl">✓</span>
                    )}
                    {showResult && 'igual' === selectedAnswer && 'igual' !== currentQuestion.correctAnswer && (
                      <span className="text-2xl">✗</span>
                    )}
                  </div>
                </button>
              )}
              <button
                onClick={() => handleAnswerSelect('menor')}
                disabled={showResult}
                className={`p-6 rounded-xl border-2 transition-all duration-200 font-bold text-xl ${getOptionStyle('menor')} ${
                  !showResult ? 'hover:scale-105 cursor-pointer' : 'cursor-default'
                }`}
              >
                <div className="flex flex-col items-center justify-center gap-2">
                  <span>MENOS</span>
                  {showResult && 'menor' === currentQuestion.correctAnswer && (
                    <span className="text-2xl">✓</span>
                  )}
                  {showResult && 'menor' === selectedAnswer && 'menor' !== currentQuestion.correctAnswer && (
                    <span className="text-2xl">✗</span>
                  )}
                </div>
              </button>
            </div>
          </div>
        )}

        {showResult && currentQuestion && (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
            <div className={`text-2xl font-bold mb-4 ${
              selectedAnswer === currentQuestion.correctAnswer ? 'text-green-400' : 'text-red-400'
            }`}>
              {selectedAnswer === currentQuestion.correctAnswer ? 'Correcto' : 'Incorrecto'}
            </div>
            
            {selectedAnswer !== currentQuestion.correctAnswer && (
              <div className="text-white/70 mb-4">
                <p className="mb-2">
                  La respuesta correcta era: <span className="text-green-400 font-semibold">
                    {currentQuestion.correctAnswer === 'mayor' ? 'MÁS' : 
                     currentQuestion.correctAnswer === 'menor' ? 'MENOS' : 'IGUALES'}
                  </span>
                </p>
                {currentQuestion.type === 'table' && (
                  <p className="text-sm text-white/50">
                    {currentQuestion.option1} tiene {currentQuestion.option1Data.points} puntos y {currentQuestion.option2} tiene {currentQuestion.option2Data.points} puntos
                  </p>
                )}
                {currentQuestion.type === 'scorer' && (
                  <p className="text-sm text-white/50">
                    {currentQuestion.option1} tiene {currentQuestion.option1Data.goals} goles y {currentQuestion.option2} tiene {currentQuestion.option2Data.goals} goles
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsQuiz;

