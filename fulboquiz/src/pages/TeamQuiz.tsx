import { useState, useEffect, useRef } from 'react';
import { apiService } from '../services/apiService';
import type { Player } from '../services/apiService';

interface AnswerHistory {
  questionNumber: number;
  correctPlayers: Player[];
  selectedPlayers: Player[];
  correctTeam: string;
  isCorrect: boolean;
  timeSpent: number;
}

const TeamQuiz = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<Player[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [loading, setLoading] = useState(true);
  const [correctTeam, setCorrectTeam] = useState('');
  const [correctPlayers, setCorrectPlayers] = useState<Player[]>([]);
  const [streak, setStreak] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [answerHistory, setAnswerHistory] = useState<AnswerHistory[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const questionStartTime = useRef<number>(Date.now());
  const totalQuestions = 10;

  const loadQuestion = async () => {
    setLoading(true);
    // Reset timer
    setTimeLeft(30);
    questionStartTime.current = Date.now();
    
    // Clear previous timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    
    try {
      const allPlayers = await apiService.getRandomPlayers(20);
      
      if (allPlayers.length < 9) {
        console.error('No se pudieron cargar suficientes jugadores');
        return;
      }

      const playersByTeam: { [key: string]: Player[] } = {};
      allPlayers.forEach(player => {
        const team = player.team;
        if (!playersByTeam[team]) {
          playersByTeam[team] = [];
        }
        playersByTeam[team].push(player);
      });

      let targetTeam = '';
      let targetPlayers: Player[] = [];
      
      // Buscar un equipo con al menos 2 jugadores (solo necesitamos 2)
      for (const [team, teamPlayers] of Object.entries(playersByTeam)) {
        if (teamPlayers.length >= 2) {
          targetTeam = team;
          // Tomar solo 2 jugadores del equipo correcto
          targetPlayers = teamPlayers.slice(0, 2);
          break;
        }
      }

      if (!targetTeam) {
        const shuffledPlayers = allPlayers.sort(() => 0.5 - Math.random()).slice(0, 9);
        setPlayers(shuffledPlayers);
        setCorrectTeam('ninguno');
        setCorrectPlayers([]);
      } else {
        // Obtener 7 jugadores de otros equipos
        const otherPlayers = allPlayers
          .filter(p => p.team !== targetTeam)
          .sort(() => 0.5 - Math.random())
          .slice(0, 7);
        
        // Combinar: 2 del equipo correcto + 7 de otros = 9 total
        const questionPlayers = [...targetPlayers, ...otherPlayers]
          .sort(() => 0.5 - Math.random());
        
        setPlayers(questionPlayers);
        setCorrectTeam(targetTeam);
        setCorrectPlayers(targetPlayers);
      }

      setSelectedPlayers([]);
      setShowResult(false);
      
      // Iniciar temporizador
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            if (timerRef.current) {
              clearInterval(timerRef.current);
            }
            // Auto-submit cuando se acaba el tiempo
            if (!showResult && selectedPlayers.length >= 2) {
              submitAnswer();
            } else if (!showResult) {
              // Si no hay suficientes seleccionados, marcar como incorrecto
              handleTimeUp();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      console.error('Error loading question:', error);
    }
    setLoading(false);
  };

  const handleTimeUp = () => {
    if (showResult) return;
    setShowResult(true);
    setQuestionsAnswered(questionsAnswered + 1);
    
    const timeSpent = 30 - timeLeft;
    
    setStreak(0);
    
    // Guardar en historial
    const historyEntry: AnswerHistory = {
      questionNumber: questionsAnswered + 1,
      correctPlayers: correctPlayers,
      selectedPlayers: selectedPlayers,
      correctTeam: correctTeam,
      isCorrect: false,
      timeSpent: timeSpent
    };
    setAnswerHistory(prev => [...prev, historyEntry]);

    setTimeout(() => {
      if (questionsAnswered + 1 >= totalQuestions) {
        setGameFinished(true);
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
      } else {
        loadQuestion();
      }
    }, 2000);
  };

  const handlePlayerClick = (player: Player) => {
    if (showResult) return;

    if (selectedPlayers.some(p => p.name === player.name && p.team === player.team)) {
      setSelectedPlayers(selectedPlayers.filter(p => !(p.name === player.name && p.team === player.team)));
    } else {
      setSelectedPlayers([...selectedPlayers, player]);
    }
  };

  const submitAnswer = () => {
    if (selectedPlayers.length < 2) return;
    
    // Detener temporizador
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    setShowResult(true);
    setQuestionsAnswered(questionsAnswered + 1);

    const timeSpent = 30 - timeLeft;
    
    // Verificar si todos los seleccionados son del mismo equipo
    const selectedTeams = [...new Set(selectedPlayers.map(p => p.team))];
    const allSameTeam = selectedTeams.length === 1;
    
    // Verificar si el equipo seleccionado es el correcto
    const selectedCorrectTeam = allSameTeam && selectedTeams[0] === correctTeam;
    
    // Verificar que al menos se seleccionaron 2 jugadores del equipo correcto
    const selectedCorrectCount = selectedPlayers.filter(p => p.team === correctTeam).length;
    const hasCorrectPlayers = selectedCorrectCount >= 2 && selectedCorrectTeam;

    // Es correcto si:
    // 1. Todos los seleccionados son del mismo equipo Y ese equipo es el correcto
    // 2. O si no hay equipo correcto (ninguno) y no todos son del mismo equipo
    const isCorrect = hasCorrectPlayers || (correctTeam === 'ninguno' && !allSameTeam);
    
    if (isCorrect) {
      setScore(score + 1);
      setStreak(streak + 1);
    } else {
      setStreak(0);
    }

    // Guardar en historial
    const historyEntry: AnswerHistory = {
      questionNumber: questionsAnswered + 1,
      correctPlayers: correctPlayers,
      selectedPlayers: [...selectedPlayers],
      correctTeam: correctTeam,
      isCorrect: isCorrect,
      timeSpent: timeSpent
    };
    setAnswerHistory(prev => [...prev, historyEntry]);

    const stats = {
      totalQuizzes: questionsAnswered + 1,
      averageScore: Math.round(((score + (isCorrect ? 1 : 0)) / (questionsAnswered + 1)) * 100),
      bestStreak: Math.max(streak, streak + (isCorrect ? 1 : 0))
    };
    localStorage.setItem('futbolquiz-stats', JSON.stringify(stats));

    setTimeout(() => {
      if (questionsAnswered + 1 >= totalQuestions) {
        setGameFinished(true);
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
      } else {
        loadQuestion();
      }
    }, 2000);
  };

  // Función para siguiente pregunta (se mantiene para compatibilidad futura)
  // const nextQuestion = () => {
  //   if (questionsAnswered >= totalQuestions) {
  //     setGameFinished(true);
  //     return;
  //   }
  //   loadQuestion();
  // };

  const restartGame = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setScore(0);
    setQuestionsAnswered(0);
    setStreak(0);
    setGameFinished(false);
    setShowResult(false);
    setAnswerHistory([]);
    setTimeLeft(30);
    loadQuestion();
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const getPlayerCardStyle = (player: Player) => {
    const isSelected = selectedPlayers.some(p => p.name === player.name && p.team === player.team);
    
    if (!showResult) {
      return isSelected 
        ? 'bg-white/10 backdrop-blur-sm border border-blue-500 rounded-xl p-4 cursor-pointer hover:bg-white/15 transition-all duration-200' 
        : 'bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 cursor-pointer hover:bg-white/10 transition-all duration-200';
    }
    
    const isCorrectPlayer = player.team === correctTeam;
    
    if (isSelected && isCorrectPlayer) {
      return 'bg-green-500/20 backdrop-blur-sm border border-green-500 rounded-xl p-4';
    } else if (isSelected && !isCorrectPlayer) {
      return 'bg-red-500/20 backdrop-blur-sm border border-red-500 rounded-xl p-4';
    } else if (!isSelected && isCorrectPlayer) {
      return 'bg-yellow-500/20 backdrop-blur-sm border border-yellow-500 rounded-xl p-4';
    }
    
    return 'bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4';
  };

  useEffect(() => {
    loadQuestion();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-black">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-white/70 text-lg">Cargando pregunta...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
                Quiz: Mismo Equipo
              </h1>
              <p className="text-white/70">
                Selecciona los jugadores que juegan en el mismo equipo
              </p>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-400">
                  {score}/{questionsAnswered}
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
              {!gameFinished && (
                <div>
                  <div className={`text-2xl font-bold ${
                    timeLeft <= 10 ? 'text-red-400 animate-pulse' : 
                    timeLeft <= 20 ? 'text-yellow-400' : 'text-orange-400'
                  }`}>
                    {timeLeft}s
                  </div>
                  <div className="text-white/50 text-sm">Tiempo</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {!gameFinished && (
        <div className="bg-blue-900/20 backdrop-blur-sm border border-blue-800 rounded-xl p-6 mb-6">
          <div className="flex items-start space-x-3">

            <div>
              <h3 className="font-semibold text-blue-300 mb-1">Instrucciones:</h3>
              <p className="text-blue-200">
                Selecciona 2 o más jugadores que jueguen en el mismo equipo. 
              </p>
            </div>
          </div>
        </div>
        )}

        {/* Players Grid */}
        {!gameFinished && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {players.map((player, index) => (
            <div
              key={`${player.name}-${player.team}-${index}`}
              className={`${getPlayerCardStyle(player)} relative`}
              onClick={() => handlePlayerClick(player)}
            >
              {/* Player Photo */}
              {player.photo_url && (
                <div className="mb-3">
                  <img 
                    src={player.photo_url} 
                    alt={player.name}
                    className="w-16 h-16 md:w-20 md:h-20 rounded-full mx-auto object-cover border-2 border-white/20"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              )}
              
              {/* Player Info */}
              <div className="text-center space-y-1">
                <h3 className="font-semibold text-white text-sm md:text-base">
                  {player.name}
                </h3>
              </div>

              {/* Selection Indicator */}
              {selectedPlayers.some(p => p.name === player.name && p.team === player.team) && !showResult && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs">✓</span>
                </div>
              )}

              {/* Result Indicators */}
              {showResult && (
                <div className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center">
                  {selectedPlayers.some(p => p.name === player.name && p.team === player.team) && player.team === correctTeam && (
                    <span className="text-green-400 text-lg">✓</span>
                  )}
                  {selectedPlayers.some(p => p.name === player.name && p.team === player.team) && player.team !== correctTeam && (
                    <span className="text-red-400 text-lg">✗</span>
                  )}
                  {!selectedPlayers.some(p => p.name === player.name && p.team === player.team) && player.team === correctTeam && (
                    <span className="text-yellow-400 text-lg">!</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        )}

        {/* Controls */}
        {!showResult && !gameFinished && (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
            <p className="text-white/70 mb-4">
              Jugadores seleccionados: <span className="text-blue-400 font-semibold">{selectedPlayers.length}</span>
            </p>
            <button 
              onClick={submitAnswer}
              disabled={selectedPlayers.length < 2}
              className={`bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-200 ${
                selectedPlayers.length < 2 ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'
              }`}
            >
              Enviar Respuesta
            </button>
          </div>
        )}

        {/* Result */}
        {showResult && !gameFinished && (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
            <div className="mb-4">
              {(() => {
                const teams = [...new Set(selectedPlayers.map(p => p.team))];
                const allSameTeam = teams.length === 1;
                const selectedCorrectTeam = allSameTeam && teams[0] === correctTeam;
                const isCorrect = selectedCorrectTeam || (correctTeam === 'ninguno' && !allSameTeam);

                return (
                  <div className={`text-2xl font-bold mb-4 ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                    {isCorrect ? 'Bien' : 'Mal'}
                  </div>
                );
              })()}
            </div>
            
            <p className="text-white/70 mb-2">
              {correctTeam !== 'ninguno' 
                ? `Los jugadores correctos eran los de: ${correctTeam}`
                : 'En esta ronda no había jugadores del mismo equipo'
              }
            </p>
            {correctTeam !== 'ninguno' && correctPlayers.length > 0 && (
              <p className="text-white/50 text-sm mb-6">
                Jugadores correctos: {correctPlayers.map(p => p.name).join(', ')}
              </p>
            )}
            
            <p className="text-sm text-white/50">
              Avanzando automáticamente en 2 segundos...
            </p>
          </div>
        )}

        {gameFinished && (
          <div className="space-y-8">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center">
              <div className="text-4xl font-bold text-blue-400 mb-6">
                Puntaje
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                  <div className="text-3xl font-bold text-green-400 mb-2">
                    {score}/{totalQuestions}
                  </div>
                  <div className="text-white/50">Respuestas Correctas</div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                  <div className="text-3xl font-bold text-purple-400 mb-2">
                    {Math.round((score / totalQuestions) * 100)}%
                  </div>
                  <div className="text-white/50">Porcentaje</div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                  <div className="text-3xl font-bold text-yellow-400 mb-2">
                    {streak}
                  </div>
                  <div className="text-white/50">Mejor Racha</div>
                </div>
              </div>

              <div className="mb-6">
                {score >= 8 && (
                  <p className="text-green-400 text-lg mb-2">Excelente sos god</p>
                )}
                {score >= 6 && score < 8 && (
                  <p className="text-blue-400 text-lg mb-2">Algo sabes</p>
                )}
                {score >= 4 && score < 6 && (
                  <p className="text-yellow-400 text-lg mb-2">sos un pt</p>
                )}
                {score < 4 && (
                  <p className="text-orange-400 text-lg mb-2">¡Necesitas conocer mejor los equipos! No te rindas 🎯</p>
                )}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button 
                  onClick={restartGame}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-200 hover:scale-105"
                >
                  Jugar de Nuevo
                </button>
                <button 
                  onClick={() => window.location.href = '/'}
                  className="bg-white/10 hover:bg-white/20 text-white font-bold py-3 px-6 rounded-lg border border-white/20 hover:border-white/30 transition-all duration-200"
                >
                  Volver al Inicio
                </button>
              </div>
            </div>

            {/* Tabla de respuestas */}
            {answerHistory.length > 0 && (
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6">
                <h3 className="text-2xl font-bold text-white mb-6 text-center">
                  Resumen de Respuestas
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/20">
                        <th className="pb-3 text-white/70 font-semibold">Pregunta</th>
                        <th className="pb-3 text-white/70 font-semibold">Equipo Correcto</th>
                        <th className="pb-3 text-white/70 font-semibold">Jugadores Correctos</th>
                        <th className="pb-3 text-white/70 font-semibold">Tu Selección</th>
                        <th className="pb-3 text-white/70 font-semibold text-center">Resultado</th>
                        <th className="pb-3 text-white/70 font-semibold text-center">Tiempo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {answerHistory.map((entry, index) => (
                        <tr 
                          key={index} 
                          className={`border-b border-white/10 ${
                            entry.isCorrect ? 'bg-green-500/10' : 'bg-red-500/10'
                          }`}
                        >
                          <td className="py-3 text-white font-medium">
                            #{entry.questionNumber}
                          </td>
                          <td className="py-3 text-white/90">
                            {entry.correctTeam !== 'ninguno' ? entry.correctTeam : 'Ninguno'}
                          </td>
                          <td className="py-3">
                            {entry.correctPlayers.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {entry.correctPlayers.map((player, idx) => (
                                  <span key={idx} className="text-white/80 text-sm">
                                    {player.name}{idx < entry.correctPlayers.length - 1 ? ',' : ''}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-white/50 text-sm">-</span>
                            )}
                          </td>
                          <td className="py-3">
                            {entry.selectedPlayers.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {entry.selectedPlayers.map((player, idx) => {
                                  const isCorrect = entry.correctPlayers.some(
                                    cp => cp.name === player.name && cp.team === player.team
                                  );
                                  return (
                                    <span 
                                      key={idx} 
                                      className={`text-sm ${
                                        isCorrect ? 'text-green-400' : 'text-red-400'
                                      }`}
                                    >
                                      {player.name}{idx < entry.selectedPlayers.length - 1 ? ',' : ''}
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-white/50 text-sm">Ninguno</span>
                            )}
                          </td>
                          <td className="py-3 text-center">
                            {entry.isCorrect ? (
                              <span className="text-green-400 text-xl">✓</span>
                            ) : (
                              <span className="text-red-400 text-xl">✗</span>
                            )}
                          </td>
                          <td className="py-3 text-center text-white/70">
                            {entry.timeSpent}s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamQuiz;
