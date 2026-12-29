'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useBingoGame } from '@/hooks/useBingoGame';

import {
  BingoBoard,
  CurrentPlayer,
  GameStats,
  GameStart,
  GameResults
} from '@/components/bingo';

const BingoGame: React.FC = () => {
  const router = useRouter();
  const {
    currentPlayer,
    bingoBoard,
    timeLeft,
    gameStarted,
    gameFinished,
    score,
    correctPlacements,
    wrongPlacements,
    loading,
    gameErrors,
    feedback,
    startGame,
    handleCategoryClick,
    skipPlayer
  } = useBingoGame();

  if (loading) {
    return (
      <div className="min-h-screen bg-black px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-5xl rounded-lg border border-[#1f1f1f] bg-[#0a0a0a] p-12 text-center">
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-[#333333] border-t-white" />
          <p className="text-sm text-[#888888]">Cargando jugadores...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black px-4 py-10 text-[#ededed] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#1f1f1f] pb-6 lg:flex-row lg:items-end">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex items-center gap-1.5 text-xs text-[#888888] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight text-[#ededed] sm:text-3xl">
              Futbol Bingo
            </h1>
            <p className="mt-1 text-sm text-[#888888]">
              Ubicá cada jugador en la categoría correcta antes de que termine el reloj.
            </p>
          </div>

          <GameStats
            score={score}
            correctPlacements={correctPlacements}
            wrongPlacements={wrongPlacements}
            timeLeft={timeLeft}
            showTimer={gameStarted && !gameFinished}
          />
        </div>

        {!gameStarted ? (
          <GameStart onStart={startGame} />
        ) : gameFinished ? (
          <GameResults
            score={score}
            correctPlacements={correctPlacements}
            wrongPlacements={wrongPlacements}
            gameErrors={gameErrors}
            onRestart={startGame}
            onGoHome={() => router.push('/')}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="xl:col-span-1">
              {currentPlayer && (
                <CurrentPlayer
                  player={currentPlayer}
                  onSkip={skipPlayer}
                  disabled={gameFinished}
                  feedback={feedback}
                />
              )}
            </div>

            <div className="xl:col-span-2">
              <BingoBoard
                categories={bingoBoard}
                onCategoryClick={handleCategoryClick}
                disabled={gameFinished}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BingoGame;
