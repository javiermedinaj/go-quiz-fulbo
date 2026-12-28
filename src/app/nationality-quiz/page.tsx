'use client';

import { useState, useEffect } from 'react';
import { apiService } from '@/services/apiService';
import type { Player } from '@/services/apiService';

interface AnswerHistory {
  playerName: string;
  playerPhoto?: string;
  correctNationality: string;
  selectedAnswer: string;
  isCorrect: boolean;
}

const NationalityQuiz = () => {
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);
  const [answerHistory, setAnswerHistory] = useState<AnswerHistory[]>([]);
  const [usedPlayerIds, setUsedPlayerIds] = useState<Set<string>>(new Set());
  const [timeLeft, setTimeLeft] = useState(10);
  const [timerActive, setTimerActive] = useState(false);
  const totalQuestions = 10;

  // Normaliza un string eliminando acentos y convirtiendo a minúsculas
  const normalizeString = (str: string): string => {
    return str
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''); // Elimina diacríticos
  };

  // Encuentra el grupo de variaciones al que pertenece una nacionalidad
  const findNationalityGroup = (nationality: string): string[] | null => {
    const normalized = normalizeString(nationality);
    for (const variations of Object.values(nationalityMapping)) {
      const normalizedVariations = variations.map(v => normalizeString(v));
      if (normalizedVariations.includes(normalized)) {
        return variations;
      }
    }
    return null;
  };

  // Mapeo de nacionalidades a su versión en español
  const nationalityToSpanish: { [key: string]: string } = {
    'Germany': 'Alemania',
    'German': 'Alemania',
    'Germán': 'Alemania',
    'France': 'Francia',
    'French': 'Francia',
    'Francés': 'Francia',
    'Frances': 'Francia',
    'Spain': 'España',
    'Spanish': 'España',
    'Español': 'España',
    'Espanol': 'España',
    'Italy': 'Italia',
    'Italian': 'Italia',
    'England': 'Inglaterra',
    'English': 'Inglaterra',
    'Brazil': 'Brasil',
    'Brazilian': 'Brasil',
    'Argentina': 'Argentina',
    'Argentine': 'Argentina',
    'Portugal': 'Portugal',
    'Portuguese': 'Portugal',
    'Netherlands': 'Holanda',
    'Dutch': 'Holanda',
    'Belgium': 'Bélgica',
    'Belgian': 'Bélgica',
    'Croatia': 'Croacia',
    'Croatian': 'Croacia',
    'Switzerland': 'Suiza',
    'Swiss': 'Suiza',
    'Denmark': 'Dinamarca',
    'Danish': 'Dinamarca',
    'Norway': 'Noruega',
    'Norwegian': 'Noruega',
    'Sweden': 'Suecia',
    'Swedish': 'Suecia',
    'Poland': 'Polonia',
    'Polish': 'Polonia',
    'Ukraine': 'Ucrania',
    'Ukrainian': 'Ucrania',
    'Serbia': 'Serbia',
    'Serbian': 'Serbia',
    'Slovenia': 'Eslovenia',
    'Slovenian': 'Eslovenia',
    'Austria': 'Austria',
    'Austrian': 'Austria',
    'Czech Republic': 'República Checa',
    'Czech': 'República Checa',
    'Slovakia': 'Eslovaquia',
    'Slovak': 'Eslovaquia',
    'Hungary': 'Hungría',
    'Hungarian': 'Hungría',
    'Romania': 'Rumania',
    'Romanian': 'Rumania',
    'Bulgaria': 'Bulgaria',
    'Bulgarian': 'Bulgaria',
    'Greece': 'Grecia',
    'Greek': 'Grecia',
    'Turkey': 'Turquía',
    'Turkish': 'Turquía',
    'Morocco': 'Marruecos',
    'Moroccan': 'Marruecos',
    'Algeria': 'Argelia',
    'Algerian': 'Argelia',
    'Tunisia': 'Túnez',
    'Tunisian': 'Túnez',
    'Senegal': 'Senegal',
    'Senegalés': 'Senegal',
    'Nigeria': 'Nigeria',
    'Nigerian': 'Nigeria',
    'Ghana': 'Ghana',
    'Ghanés': 'Ghana',
    'Ivory Coast': 'Costa de Marfil',
    'Ivorian': 'Costa de Marfil',
    'Cameroon': 'Camerún',
    'Cameroonian': 'Camerún',
    'Egypt': 'Egipto',
    'Egyptian': 'Egipto',
    'South Africa': 'Sudáfrica',
    'South African': 'Sudáfrica',
    'Japan': 'Japón',
    'Japanese': 'Japón',
    'South Korea': 'Corea del Sur',
    'Korean': 'Corea del Sur',
    'China': 'China',
    'Chinese': 'China',
    'Australia': 'Australia',
    'Australian': 'Australia',
    'United States': 'Estados Unidos',
    'USA': 'Estados Unidos',
    'American': 'Estados Unidos',
    'Canada': 'Canadá',
    'Canadian': 'Canadá',
    'Mexico': 'México',
    'Mexican': 'México',
    'Colombia': 'Colombia',
    'Colombian': 'Colombia',
    'Chile': 'Chile',
    'Chilean': 'Chile',
    'Uruguay': 'Uruguay',
    'Uruguayan': 'Uruguay',
    'Paraguay': 'Paraguay',
    'Paraguayan': 'Paraguay',
    'Peru': 'Perú',
    'Peruvian': 'Perú',
    'Ecuador': 'Ecuador',
    'Ecuadorian': 'Ecuador',
    'Venezuela': 'Venezuela',
    'Venezuelan': 'Venezuela',
    'Bolivia': 'Bolivia',
    'Bolivian': 'Bolivia',
  };

  const normalizeNationality = (nationality: string): string => {
    // Primero intentar convertir a español usando el mapeo
    if (nationalityToSpanish[nationality]) {
      return nationalityToSpanish[nationality];
    }
    
    // Si no está en el mapeo, buscar en grupos
    const group = findNationalityGroup(nationality);
    if (group) {
      // Buscar la versión en español en el grupo
      const spanishVersion = group.find(v => 
        nationalityToSpanish[v] !== undefined || 
        (v !== nationality && 
         !v.endsWith('n') && 
         !v.endsWith('ese') && 
         !v.endsWith('ian') &&
         !v.endsWith('ish') &&
         !v.endsWith('an'))
      );
      
      if (spanishVersion && nationalityToSpanish[spanishVersion]) {
        return nationalityToSpanish[spanishVersion];
      }
      
      // Si hay una versión en español directa en el grupo, usarla
      const directSpanish = group.find(v => 
        v === 'España' || v === 'Alemania' || v === 'Francia' || 
        v === 'Italia' || v === 'Inglaterra' || v === 'Brasil' ||
        v.includes('Español') || v.includes('Alemán') || v.includes('Francés')
      );
      if (directSpanish) {
        return directSpanish;
      }
      
      // Si no, usar la primera versión en español del grupo o la primera disponible
      return spanishVersion || group[0] || nationality;
    }
    
    // Si no está en ningún grupo y no está en el mapeo, devolverla tal cual
    return nationality;
  };

  const areEquivalentNationalities = (nat1: string, nat2: string): boolean => {
    if (nat1 === nat2) return true;
    
    // Normalización robusta: sin acentos y minúsculas
    const normalized1 = normalizeString(nat1);
    const normalized2 = normalizeString(nat2);
    if (normalized1 === normalized2) return true;
    
    const mapped1 = normalizeNationality(nat1);
    const mapped2 = normalizeNationality(nat2);
    
    const normalizedMapped1 = normalizeString(mapped1);
    const normalizedMapped2 = normalizeString(mapped2);
    if (normalizedMapped1 === normalizedMapped2) return true;
    
    // Verificar si ambas están en el mismo grupo de variaciones
    for (const variations of Object.values(nationalityMapping)) {
      const normalizedVariations = variations.map(v => normalizeString(v));
      if (normalizedVariations.includes(normalized1) && normalizedVariations.includes(normalized2)) {
        return true;
      }
      if (normalizedVariations.includes(normalizedMapped1) && normalizedVariations.includes(normalizedMapped2)) {
        return true;
      }
    }
    return false;
  };

  const loadQuestion = async () => {
    setLoading(true);
    try {
      // Obtener más jugadores para tener opciones después de filtrar los ya usados
      const players = await apiService.getRandomPlayers(50);
      
      // Filtrar jugadores con foto y que no hayan sido usados
      const playersWithPhoto = players.filter(player => {
        if (!player.photo_url) return false;
        // Crear un ID único para el jugador (nombre + equipo para evitar duplicados)
        const playerId = `${player.name}-${player.team || 'unknown'}`;
        return !usedPlayerIds.has(playerId);
      });
      
      let randomPlayer: Player | null = null;
      
      if (playersWithPhoto.length === 0) {
        // Si no hay más jugadores disponibles, resetear la lista de usados
        console.log('No hay más jugadores disponibles, reseteando lista');
        setUsedPlayerIds(new Set());
        // Intentar de nuevo con todos los jugadores
        const allPlayers = await apiService.getRandomPlayers(50);
        const allWithPhoto = allPlayers.filter(player => player.photo_url);
        if (allWithPhoto.length === 0) {
          console.error('No se encontraron jugadores con foto');
          return;
        }
        randomPlayer = allWithPhoto[Math.floor(Math.random() * allWithPhoto.length)];
        const playerId = `${randomPlayer.name}-${randomPlayer.team || 'unknown'}`;
        setUsedPlayerIds(new Set([playerId]));
      } else {
        randomPlayer = playersWithPhoto[Math.floor(Math.random() * playersWithPhoto.length)];
        // Marcar este jugador como usado
        const playerId = `${randomPlayer.name}-${randomPlayer.team || 'unknown'}`;
        setUsedPlayerIds(prev => new Set([...prev, playerId]));
      }
      
      if (!randomPlayer) {
        console.error('No se pudo seleccionar un jugador');
        return;
      }
      
      setCurrentPlayer(randomPlayer);

      const allNationalities = [...new Set(players.map(p => p.nationality).filter(Boolean))];
      const correctNationality = randomPlayer.nationality;
      
      const normalizedCorrect = normalizeNationality(correctNationality);
      
      const uniqueNationalities = new Set<string>();
      const processedNationalities = new Set<string>();
      
      for (const nationality of allNationalities) {
        const normalized = normalizeNationality(nationality);
        
        let isDuplicate = false;
        for (const existing of uniqueNationalities) {
          if (areEquivalentNationalities(normalized, existing)) {
            isDuplicate = true;
            break;
          }
        }
        
        if (!isDuplicate) {
          uniqueNationalities.add(normalized);
        }
        processedNationalities.add(normalized);
      }
      
      const availableOptions = Array.from(uniqueNationalities)
        .filter(nat => !areEquivalentNationalities(nat, normalizedCorrect))
        .sort(() => 0.5 - Math.random())
        .slice(0, 3);
      
      while (availableOptions.length < 3 && allNationalities.length > 4) {
        const remaining = allNationalities
          .map(nat => normalizeNationality(nat))
          .filter(nat => 
            !areEquivalentNationalities(nat, normalizedCorrect) &&
            !availableOptions.some(opt => areEquivalentNationalities(opt, nat))
          );
        
        if (remaining.length > 0) {
          const randomNat = remaining[Math.floor(Math.random() * remaining.length)];
          availableOptions.push(randomNat);
        } else {
          break;
        }
      }
      
      const allOptions = [...availableOptions, normalizedCorrect]
        .sort(() => 0.5 - Math.random());
      
      
      setOptions(allOptions);
      setSelectedAnswer('');
      setShowResult(false);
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
    } else if (timeLeft === 0 && currentPlayer) {
      // Tiempo agotado - marcar como incorrecto automáticamente
      setTimerActive(false);
      const timeoutAnswer = options[0] || ''; // Respuesta incorrecta por defecto
      setSelectedAnswer(timeoutAnswer);
      setShowResult(true);
      const newQuestionsAnswered = questionsAnswered + 1;
      setQuestionsAnswered(newQuestionsAnswered);
      setStreak(0);

      // Guardar en el historial
      const historyEntry: AnswerHistory = {
        playerName: currentPlayer.name,
        playerPhoto: currentPlayer.photo_url,
        correctNationality: normalizeNationality(currentPlayer.nationality),
        selectedAnswer: normalizeNationality(timeoutAnswer),
        isCorrect: false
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
          loadQuestion();
        }
      }, 1500);
    }
  }, [timeLeft, timerActive, gameFinished, currentPlayer, showResult, questionsAnswered, score, bestStreak, options, totalQuestions]);

  // Reset timer cuando cambia la pregunta
  useEffect(() => {
    if (currentPlayer && !showResult) {
      setTimeLeft(10);
      setTimerActive(true);
    }
  }, [currentPlayer?.name]);

  const nationalityMapping: { [key: string]: string[] } = {
    'Germany': ['Germany', 'Alemania', 'German', 'Alemán', 'Germán'],
    'France': ['France', 'Francia', 'French', 'Francés', 'Frances'],
    'Spain': ['Spain', 'España', 'Spanish', 'Español', 'Espanol'],
    'Italy': ['Italy', 'Italia', 'Italian'],
    'England': ['England', 'Inglaterra', 'English'],
    'Brazil': ['Brazil', 'Brasil', 'Brazilian'],
    'Argentina': ['Argentina', 'Argentine'],
    'Portugal': ['Portugal', 'Portuguese'],
    'Netherlands': ['Netherlands', 'Holanda', 'Dutch'],
    'Belgium': ['Belgium', 'Bélgica', 'Belgian'],
    'Croatia': ['Croatia', 'Croacia', 'Croatian'],
    'Switzerland': ['Switzerland', 'Suiza', 'Swiss'],
    'Denmark': ['Denmark', 'Dinamarca', 'Danish'],
    'Norway': ['Norway', 'Noruega', 'Norwegian'],
    'Sweden': ['Sweden', 'Suecia', 'Swedish'],
    'Poland': ['Poland', 'Polonia', 'Polish'],
    'Ukraine': ['Ukraine', 'Ucrania', 'Ukrainian'],
    'Serbia': ['Serbia', 'Serbian'],
    'Slovenia': ['Slovenia', 'Eslovenia', 'Slovenian'],
    'Austria': ['Austria', 'Austria', 'Austrian'],
    'Czech Republic': ['Czech Republic', 'República Checa', 'Czech'],
    'Slovakia': ['Slovakia', 'Eslovaquia', 'Slovak'],
    'Hungary': ['Hungary', 'Hungría', 'Hungarian'],
    'Romania': ['Romania', 'Rumania', 'Romanian'],
    'Bulgaria': ['Bulgaria', 'Bulgaria', 'Bulgarian'],
    'Greece': ['Greece', 'Grecia', 'Greek'],
    'Turkey': ['Turkey', 'Turquía', 'Turkish'],
    'Morocco': ['Morocco', 'Marruecos', 'Moroccan'],
    'Algeria': ['Algeria', 'Argelia', 'Algerian'],
    'Tunisia': ['Tunisia', 'Túnez', 'Tunisian'],
    'Senegal': ['Senegal', 'Senegalés'],
    'Nigeria': ['Nigeria', 'Nigerian'],
    'Ghana': ['Ghana', 'Ghanés'],
    'Ivory Coast': ['Ivory Coast', 'Costa de Marfil', 'Ivorian'],
    'Cameroon': ['Cameroon', 'Camerún', 'Cameroonian'],
    'Egypt': ['Egypt', 'Egipto', 'Egyptian'],
    'South Africa': ['South Africa', 'Sudáfrica', 'South African'],
    'Japan': ['Japan', 'Japón', 'Japanese'],
    'South Korea': ['South Korea', 'Corea del Sur', 'Korean'],
    'China': ['China', 'Chinese'],
    'Australia': ['Australia', 'Australian'],
    'United States': ['United States', 'Estados Unidos', 'USA', 'American'],
    'Canada': ['Canada', 'Canadá', 'Canadian'],
    'Mexico': ['Mexico', 'México', 'Mexican'],
    'Colombia': ['Colombia', 'Colombian'],
    'Chile': ['Chile', 'Chilean'],
    'Uruguay': ['Uruguay', 'Uruguayan'],
    'Paraguay': ['Paraguay', 'Paraguayan'],
    'Peru': ['Peru', 'Perú', 'Peruvian'],
    'Ecuador': ['Ecuador', 'Ecuadorian'],
    'Venezuela': ['Venezuela', 'Venezuelan'],
    'Bolivia': ['Bolivia', 'Bolivian']
  };

  const isCorrectNationality = (answer: string, correctNationality: string): boolean => {
    if (!answer || !correctNationality) return false;
    
    // Comparación directa
    if (answer === correctNationality) return true;
    
    // Normalización robusta: sin acentos y minúsculas
    const normalizedAnswer = normalizeString(answer);
    const normalizedCorrect = normalizeString(correctNationality);
    if (normalizedAnswer === normalizedCorrect) return true;
    
    // Verificar si ambas están en el mismo grupo de variaciones
    const answerGroup = findNationalityGroup(answer);
    const correctGroup = findNationalityGroup(correctNationality);
    
    if (answerGroup && correctGroup) {
      // Si ambas están en grupos, verificar si son el mismo grupo
      const normalizedAnswerGroup = answerGroup.map(v => normalizeString(v));
      const normalizedCorrectGroup = correctGroup.map(v => normalizeString(v));
      
      // Verificar si hay alguna coincidencia entre los grupos normalizados
      for (const ans of normalizedAnswerGroup) {
        if (normalizedCorrectGroup.includes(ans)) {
          return true;
        }
      }
    }
    
    return false;
  };

  const handleAnswerSelect = (answer: string) => {
    if (showResult) return;
    
    setSelectedAnswer(answer);
    setShowResult(true);
    setTimerActive(false);
    const newQuestionsAnswered = questionsAnswered + 1;
    setQuestionsAnswered(newQuestionsAnswered);

    const isCorrect = isCorrectNationality(answer, currentPlayer?.nationality || '');
    
    // Guardar en el historial
    if (currentPlayer) {
      const historyEntry: AnswerHistory = {
        playerName: currentPlayer.name,
        playerPhoto: currentPlayer.photo_url,
        correctNationality: normalizeNationality(currentPlayer.nationality),
        selectedAnswer: normalizeNationality(answer),
        isCorrect
      };
      setAnswerHistory(prev => [...prev, historyEntry]);
    }
    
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

  const getOptionStyle = (option: string) => {
    if (!showResult) {
      return 'bg-white/5 hover:bg-white/10 border-white/20 hover:border-white/30 text-white';
    }
    
    if (isCorrectNationality(option, currentPlayer?.nationality || '')) {
      return 'bg-green-600 border-green-500 text-white';
    }
    
    if (option === selectedAnswer && !isCorrectNationality(option, currentPlayer?.nationality || '')) {
      return 'bg-red-600 border-red-500 text-white';
    }
    
    return 'bg-white/5 border-white/10 text-white/50';
  };

  useEffect(() => {
    loadQuestion();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c0f0e]">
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
    <div className="min-h-screen bg-[#0c0f0e]">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                         <div>
               <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
                 Quiz de Nacionalidad
               </h1>
               <p className="text-white/70">
                 ¿De qué país es este jugador?
               </p>
               <p className="text-white/50 text-sm">
                 Tip: Puedes responder en español o inglés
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
              {!showResult && currentPlayer && (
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
        </div>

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

        {!gameFinished && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswerSelect(option)}
              disabled={showResult}
              className={`p-4 md:p-6 rounded-xl border-2 transition-all duration-200 font-medium text-lg ${getOptionStyle(option)} ${
                !showResult ? 'hover:scale-105 cursor-pointer' : 'cursor-default'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>{option}</span>
                {showResult && isCorrectNationality(option, currentPlayer?.nationality || '') && (
                  <span className="text-xl">✓</span>
                )}
                {showResult && option === selectedAnswer && !isCorrectNationality(option, currentPlayer?.nationality || '') && (
                  <span className="text-xl">✗</span>
                )}
              </div>
            </button>
          ))}
        </div>
        )}

        {showResult && !gameFinished && (
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
            <div className={`text-2xl font-bold mb-4 ${
              isCorrectNationality(selectedAnswer, currentPlayer?.nationality || '') ? 'text-green-400' : 'text-red-400'
            }`}>
              {isCorrectNationality(selectedAnswer, currentPlayer?.nationality || '') ? 'Correcto' : 'Incorrecto'}
            </div>
            
            {!isCorrectNationality(selectedAnswer, currentPlayer?.nationality || '') && (
              <p className="text-white/70 mb-6">
                La respuesta correcta era: <span className="text-green-400 font-semibold">{normalizeNationality(currentPlayer?.nationality || '')}</span>
                <br />
                <span className="text-sm text-white/50">
                  (Se aceptan variaciones en ambos idiomas)
                </span>
              </p>
            )}
          </div>
        )}

        {gameFinished && (
          <div className="space-y-8">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center">
              <div className="text-4xl font-bold text-blue-400 mb-6">
                Terminado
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
                    {bestStreak}
                  </div>
                  <div className="text-white/50">Mejor Racha</div>
                </div>
              </div>

              <div className="mb-6">
                {score >= 8 && (
                  <p className="text-green-400 text-lg mb-2">excelente sos god</p>
                )}
                {score >= 6 && score < 8 && (
                  <p className="text-blue-400 text-lg mb-2">Algo sabes</p>
                )}
                {score >= 4 && score < 6 && (
                  <p className="text-yellow-400 text-lg mb-2">sos un pt</p>
                )}
                {score < 4 && (
                  <p className="text-orange-400 text-lg mb-2">Practica mas</p>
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
                        <th className="pb-3 text-white/70 font-semibold">Respuesta Correcta</th>
                        <th className="pb-3 text-white/70 font-semibold text-center">Resultado</th>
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
                              entry.isCorrect ? 'text-green-400' : 'text-red-400'
                            } font-medium`}>
                              {entry.selectedAnswer}
                            </span>
                          </td>
                          <td className="py-3">
                            <span className="text-white/90">{entry.correctNationality}</span>
                          </td>
                          <td className="py-3 text-center">
                            {entry.isCorrect ? (
                              <span className="text-green-400 text-xl">✓</span>
                            ) : (
                              <span className="text-red-400 text-xl">✗</span>
                            )}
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

export default NationalityQuiz;
