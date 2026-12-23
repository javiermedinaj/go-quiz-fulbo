'use client';

import { useState, useEffect } from 'react';
import { apiService } from '@/services/apiService';
import type { Player } from '@/services/apiService';

interface AnswerHistory {
  playerName: string;
  playerPhoto?: string;
  correctAge: number;
  selectedAge: number;
  difference: number;
  points: number;
}

const AgeQuiz = () => {
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [options, setOptions] = useState<number[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actualAge, setActualAge] = useState<number | null>(null);
  const [points, setPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);
  const [answerHistory, setAnswerHistory] = useState<AnswerHistory[]>([]);
  const [usedPlayerIds, setUsedPlayerIds] = useState<Set<string>>(new Set());
  const [timeLeft, setTimeLeft] = useState(10);
  const [timerActive, setTimerActive] = useState(false);
  const totalQuestions = 10;

  const parseAge = (ageString: string): number | null => {
    if (!ageString) return null;
    
    // Buscar patrones como "24/01/1996 (29)" o "(29)"
    const matches = ageString.match(/\((\d+)\)/);
    if (matches) {
      return parseInt(matches[1]);
    }
    
    // Si es solo un número
    const numMatch = ageString.match(/^\d+$/);
    if (numMatch) {
      return parseInt(ageString);
    }
    
    return null;
  };

  const loadQuestion = async () => {
    setLoading(true);
    try {
      // Obtener más jugadores para tener opciones después de filtrar los ya usados
      const players = await apiService.getRandomPlayers(50);
      
      // Filtrar jugadores que tengan edad válida, foto y que no hayan sido usados
      const validPlayers = players.filter(player => {
        const age = parseAge(player.age);
        if (!age || age <= 16 || age >= 45 || !player.photo_url) return false;
        
        // Crear un ID único para el jugador (nombre + equipo para evitar duplicados)
        const playerId = `${player.name}-${player.team || 'unknown'}`;
        return !usedPlayerIds.has(playerId);
      });

      let randomPlayer: Player | null = null;
      let realAge: number | null = null;

      if (validPlayers.length === 0) {
        // Si no hay más jugadores disponibles, resetear la lista de usados
        console.log('No hay más jugadores disponibles, reseteando lista');
        setUsedPlayerIds(new Set());
        // Intentar de nuevo con todos los jugadores
        const allPlayers = await apiService.getRandomPlayers(50);
        const allValid = allPlayers.filter(player => {
          const age = parseAge(player.age);
          return age && age > 16 && age < 45 && player.photo_url;
        });
        
        if (allValid.length === 0) {
          console.error('No se pudieron encontrar jugadores con edad válida');
          return;
        }
        
        randomPlayer = allValid[Math.floor(Math.random() * allValid.length)];
        realAge = parseAge(randomPlayer.age);
        
        if (!realAge) {
          console.error('No se pudo obtener la edad del jugador');
          return;
        }
        
        const playerId = `${randomPlayer.name}-${randomPlayer.team || 'unknown'}`;
        setUsedPlayerIds(new Set([playerId]));
      } else {
        randomPlayer = validPlayers[Math.floor(Math.random() * validPlayers.length)];
        realAge = parseAge(randomPlayer.age);
        
        if (!realAge) {
          console.error('No se pudo obtener la edad del jugador');
          return;
        }
        
        // Marcar este jugador como usado
        const playerId = `${randomPlayer.name}-${randomPlayer.team || 'unknown'}`;
        setUsedPlayerIds(prev => new Set([...prev, playerId]));
      }

      setCurrentPlayer(randomPlayer);
      setActualAge(realAge);
      
      // Generar opciones realistas (edad real + 3 opciones cercanas)
      const generateOptions = (correctAge: number): number[] => {
        const options = [correctAge];
        const range = [-4, -3, -2, -1, 1, 2, 3, 4]; // Diferencias posibles
        
        // Agregar opciones dentro de un rango realista
        while (options.length < 4) {
          const randomDiff = range[Math.floor(Math.random() * range.length)];
          const newAge = correctAge + randomDiff;
          
          // Asegurar que la edad esté en un rango válido y no se repita
          if (newAge >= 17 && newAge <= 42 && !options.includes(newAge)) {
            options.push(newAge);
          }
        }
        
        return options.sort(() => 0.5 - Math.random()); // Mezclar opciones
      };

      setOptions(generateOptions(realAge));
      setSelectedAnswer(null);
      setShowResult(false);
      setPoints(0);
      setTimeLeft(10);
      setTimerActive(true);
    } catch (error) {
      console.error('Error loading question:', error);
    }
    setLoading(false);
  };

  // Timer effect
  useEffect(() => {
    if (!timerActive || gameFinished || !currentPlayer || showResult) return;

    if (timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && currentPlayer && actualAge) {
      // Tiempo agotado - marcar como incorrecto automáticamente (0 puntos)
      setTimerActive(false);
      const timeoutAnswer = options[0] || actualAge; // Primera opción como respuesta
      setSelectedAnswer(timeoutAnswer);
      setShowResult(true);
      const newQuestionsAnswered = questionsAnswered + 1;
      setQuestionsAnswered(newQuestionsAnswered);
      setStreak(0);
      setPoints(0);

      // Guardar en historial
      const difference = Math.abs(timeoutAnswer - actualAge);
      const historyEntry: AnswerHistory = {
        playerName: currentPlayer.name,
        playerPhoto: currentPlayer.photo_url,
        correctAge: actualAge,
        selectedAge: timeoutAnswer,
        difference: difference,
        points: 0
      };
      setAnswerHistory(prev => [...prev, historyEntry]);

      const stats = {
        totalQuizzes: newQuestionsAnswered,
        averageScore: Math.round((score / (newQuestionsAnswered * 10)) * 100),
        bestStreak: streak
      };
      localStorage.setItem('futbolquiz-stats', JSON.stringify(stats));

      // Avanzar automáticamente después de 1.5 segundos
      setTimeout(() => {
        if (newQuestionsAnswered >= totalQuestions) {
          setGameFinished(true);
        } else {
          loadQuestion();
        }
      }, 1500);
    }
  }, [timeLeft, timerActive, gameFinished, currentPlayer, showResult, questionsAnswered, score, streak, actualAge, options, totalQuestions]);

  // Reset timer cuando cambia la pregunta
  useEffect(() => {
    if (currentPlayer && !showResult) {
      setTimeLeft(10);
      setTimerActive(true);
    }
  }, [currentPlayer?.name]);

  const handleAnswerSelect = (selectedAge: number) => {
    if (showResult || !actualAge || !currentPlayer) return;

    setSelectedAnswer(selectedAge);
    setShowResult(true);
    setTimerActive(false);
    const newQuestionsAnswered = questionsAnswered + 1;
    setQuestionsAnswered(newQuestionsAnswered);

    // Calcular puntos basado en qué tan cerca estuvo
    const difference = Math.abs(selectedAge - actualAge);
    let earnedPoints = 0;
    
    if (difference === 0) {
      earnedPoints = 10; // Edad exacta
    } else if (difference === 1) {
      earnedPoints = 8; // Muy cerca
    } else if (difference === 2) {
      earnedPoints = 6; // Cerca
    } else if (difference <= 3) {
      earnedPoints = 4; // Aceptable
    } else if (difference <= 5) {
      earnedPoints = 2; // Lejos pero algo
    }
    // difference > 5 = 0 puntos

    setPoints(earnedPoints);
    setScore(score + earnedPoints);

    // Guardar en historial
    const historyEntry: AnswerHistory = {
      playerName: currentPlayer.name,
      playerPhoto: currentPlayer.photo_url,
      correctAge: actualAge,
      selectedAge: selectedAge,
      difference: difference,
      points: earnedPoints
    };
    setAnswerHistory(prev => [...prev, historyEntry]);

    if (earnedPoints > 0) {
      setStreak(streak + 1);
    } else {
      setStreak(0);
    }

    // Guardar estadísticas
    const stats = {
      totalQuizzes: newQuestionsAnswered,
      averageScore: Math.round(((score + earnedPoints) / (newQuestionsAnswered * 10)) * 100),
      bestStreak: Math.max(streak, streak + (earnedPoints > 0 ? 1 : 0))
    };
    localStorage.setItem('futbolquiz-stats', JSON.stringify(stats));

    // Avanzar automáticamente después de 1.5 segundos
    setTimeout(() => {
      if (newQuestionsAnswered >= totalQuestions) {
        setGameFinished(true);
      } else {
        loadQuestion();
      }
    }, 1500);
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
    setScore(0);
    setQuestionsAnswered(0);
    setStreak(0);
    setGameFinished(false);
    setShowResult(false);
    setAnswerHistory([]);
    setUsedPlayerIds(new Set());
    setTimeLeft(10);
    setTimerActive(false);
    loadQuestion();
  };

  const getDifferenceMessage = () => {
    if (!actualAge || selectedAnswer === null) return { message: '', color: '', points: 0 };
    
    const difference = Math.abs(selectedAnswer - actualAge);
    
    if (difference === 0) {
      return { message: '¡Exacto!', color: 'text-green-400', points: 10 };
    } else if (difference === 1) {
      return { message: '¡Muy cerca!', color: 'text-green-400', points: 8 };
    } else if (difference === 2) {
      return { message: 'Cerca', color: 'text-yellow-400', points: 6 };
    } else if (difference <= 3) {
      return { message: 'Aceptable', color: 'text-yellow-400', points: 4 };
    } else if (difference <= 5) {
      return { message: 'Un poco lejos', color: 'text-orange-400', points: 2 };
    } else {
      return { message: 'Muy lejos', color: 'text-red-400', points: 0 };
    }
  };

  const getOptionStyle = (option: number) => {
    if (!showResult) {
      return 'bg-white/5 hover:bg-white/10 border-white/20 hover:border-white/30 text-white hover:scale-105';
    }
    
    if (option === actualAge) {
      return 'bg-green-600 border-green-500 text-white';
    }
    
    if (option === selectedAnswer && option !== actualAge) {
      return 'bg-red-600 border-red-500 text-white';
    }
    
    return 'bg-white/5 border-white/10 text-white/50';
  };

  useEffect(() => {
    loadQuestion();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070c0a]">
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-white/70 text-lg">Cargando pregunta...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070c0a]">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
                Quiz de Edad
              </h1>
              <p className="text-white/70">
                ¿Cuántos años tiene este jugador?
              </p>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-400">
                  {score}
                </div>
                <div className="text-white/50 text-sm">Puntos</div>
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
              {!showResult && currentPlayer && (
                <div>
                  <div className={`text-2xl font-bold ${
                    timeLeft <= 3 ? 'text-red-400' : timeLeft <= 6 ? 'text-yellow-400' : 'text-white'
                  }`}>
                    {timeLeft}s
                  </div>
                  <div className="text-white/50 text-sm">Tiempo</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Instructions */}
        {!gameFinished && (
        <div className="bg-purple-900/20 backdrop-blur-sm border border-purple-800 rounded-xl p-6 mb-6">
          <div className="flex items-start space-x-3">
            <div>
              <h3 className="font-semibold text-purple-300 mb-1">Sistema de Puntuación:</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-purple-200">
                <div>Exacto: <span className="text-green-400 font-semibold">10 pts</span></div>
                <div>±1 año: <span className="text-green-400 font-semibold">8 pts</span></div>
                <div>±2 años: <span className="text-yellow-400 font-semibold">6 pts</span></div>
                <div>±3 años: <span className="text-yellow-400 font-semibold">4 pts</span></div>
                <div>±4-5 años: <span className="text-orange-400 font-semibold">2 pts</span></div>
                <div>+5 años: <span className="text-red-400 font-semibold">0 pts</span></div>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Player Card */}
        {currentPlayer && !gameFinished && (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8 text-center">
            <div className="mb-6">
              {currentPlayer.photo_url && (
                <div className="relative inline-block">
                  <img 
                    src={currentPlayer.photo_url} 
                    alt="Jugador"
                    className="w-32 h-32 md:w-48 md:h-48 rounded-2xl mx-auto object-cover shadow-2xl border border-white/20"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">
                {currentPlayer.name}
              </h2>
            </div>
          </div>
        )}

        {!showResult && !gameFinished && (
          <div className="grid grid-cols-2 gap-4 mb-8">
            {options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(option)}
                className={`p-6 rounded-xl border-2 transition-all duration-200 font-medium text-2xl ${getOptionStyle(option)} cursor-pointer`}
              >
                <div className="flex items-center justify-center">
                  <span>{option} años</span>
                </div>
              </button>
            ))}
          </div>
        )}
        {showResult && !gameFinished && (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
            <div className="mb-6">
              <div className={`text-3xl font-bold mb-2 ${getDifferenceMessage().color}`}>
                {getDifferenceMessage().message}
              </div>
              <div className="text-xl text-white/70 mb-4">
                Tu respuesta: <span className="text-blue-400 font-semibold">{selectedAnswer} años</span>
              </div>
              <div className="text-xl text-white/70 mb-4">
                Edad real: <span className="text-green-400 font-semibold">{actualAge} años</span>
              </div>
              <div className="text-2xl font-bold text-purple-400">
                +{points} puntos
              </div>
            </div>
          </div>
        )}
        {gameFinished && (
          <div className="space-y-8">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center">
              <div className="text-4xl font-bold text-blue-400 mb-6">
                Quiz Completado
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                  <div className="text-3xl font-bold text-green-400 mb-2">
                    {score}/{totalQuestions * 10}
                  </div>
                  <div className="text-white/50">Puntos Totales</div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                  <div className="text-3xl font-bold text-purple-400 mb-2">
                    {Math.round((score / (totalQuestions * 10)) * 100)}%
                  </div>
                  <div className="text-white/50">Precisión</div>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                  <div className="text-3xl font-bold text-yellow-400 mb-2">
                    {streak}
                  </div>
                  <div className="text-white/50">Mejor Racha</div>
                </div>
              </div>

              <div className="mb-6">
                {score >= 80 && (
                  <p className="text-green-400 text-lg mb-2">Excelente sos god</p>
                )}
                {score >= 60 && score < 80 && (
                  <p className="text-blue-400 text-lg mb-2">Algo sabes</p>
                )}
                {score >= 40 && score < 60 && (
                  <p className="text-yellow-400 text-lg mb-2">practica</p>
                )}
                {score < 40 && (
                  <p className="text-orange-400 text-lg mb-2">sos un pt</p>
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
                        <th className="pb-3 text-white/70 font-semibold">Jugador</th>
                        <th className="pb-3 text-white/70 font-semibold">Tu Respuesta</th>
                        <th className="pb-3 text-white/70 font-semibold">Edad Correcta</th>
                        <th className="pb-3 text-white/70 font-semibold">Diferencia</th>
                        <th className="pb-3 text-white/70 font-semibold text-center">Puntos</th>
                        <th className="pb-3 text-white/70 font-semibold text-center">Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {answerHistory.map((entry, index) => {
                        const getDifferenceColor = (diff: number) => {
                          if (diff === 0) return 'text-green-400';
                          if (diff <= 1) return 'text-green-400';
                          if (diff <= 2) return 'text-yellow-400';
                          if (diff <= 3) return 'text-yellow-400';
                          if (diff <= 5) return 'text-orange-400';
                          return 'text-red-400';
                        };
                        
                        return (
                          <tr 
                            key={index} 
                            className={`border-b border-white/10 ${
                              entry.points > 0 ? 'bg-green-500/10' : 'bg-red-500/10'
                            }`}
                          >
                            <td className="py-3">
                              <div className="flex items-center gap-3">
                                {entry.playerPhoto && (
                                  <img 
                                    src={entry.playerPhoto} 
                                    alt={entry.playerName}
                                    className="w-10 h-10 rounded-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                  />
                                )}
                                <span className="text-white font-medium">{entry.playerName}</span>
                              </div>
                            </td>
                            <td className="py-3">
                              <span className={`${
                                entry.selectedAge === entry.correctAge ? 'text-green-400' : 'text-red-400'
                              } font-medium`}>
                                {entry.selectedAge} años
                              </span>
                            </td>
                            <td className="py-3">
                              <span className="text-white/90">{entry.correctAge} años</span>
                            </td>
                            <td className="py-3">
                              <span className={getDifferenceColor(entry.difference)}>
                                {entry.difference === 0 ? 'Exacto' : `±${entry.difference} años`}
                              </span>
                            </td>
                            <td className="py-3 text-center">
                              <span className={`font-semibold ${
                                entry.points >= 8 ? 'text-green-400' :
                                entry.points >= 4 ? 'text-yellow-400' :
                                entry.points > 0 ? 'text-orange-400' : 'text-red-400'
                              }`}>
                                {entry.points} pts
                              </span>
                            </td>
                            <td className="py-3 text-center">
                              {entry.points > 0 ? (
                                <span className="text-green-400 text-xl">✓</span>
                              ) : (
                                <span className="text-red-400 text-xl">✗</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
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

export default AgeQuiz;
