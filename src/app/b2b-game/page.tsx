'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search, CheckCircle } from 'lucide-react';
import { apiConfig } from '@/config/api';

const API_BASE_URL = apiConfig.baseUrl;

interface B2BCategory {
    id?: number;
    displayName?: string;
    [key: string]: any;
}

interface B2BGame {
    id: number;
    remit: B2BCategory[][];
}

interface Player {
    n: string;
    v: number[];
    p?: string;
    a?: string;
}

interface PlayersData {
    players: Player[];
}

interface GridCell {
    id: number | null;
    displayName: string;
    type: 'category' | 'find-player';
    playerName: string | null;
}

export default function B2BGame() {
    const router = useRouter();
    const [game, setGame] = useState<B2BGame | null>(null);
    const [players, setPlayers] = useState<PlayersData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    const [grid, setGrid] = useState<GridCell[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredPlayers, setFilteredPlayers] = useState<Player[]>([]);
    const [selectedCellIndex, setSelectedCellIndex] = useState<number | null>(null);
    const [gameFinished, setGameFinished] = useState(false);
    const [score, setScore] = useState(0);
    const [totalBoxes, setTotalBoxes] = useState(0);
    const [filledBoxes, setFilledBoxes] = useState(0);

    useEffect(() => {
        loadGame();
        loadPlayers();
    }, []);

    useEffect(() => {
        if (players && game && searchTerm) {
            // Obtener todos los IDs de categorías del juego
            const categoryIds = game.remit.flat()
                .map(item => item.id)
                .filter((id): id is number => id !== undefined);

            // Filtrar jugadores que:
            // 1. Coincidan con el término de búsqueda
            // 2. Tengan al menos una categoría del juego en su array v
            const filtered = players.players.filter(player => {
                const matchesSearch = player.n.toLowerCase().includes(searchTerm.toLowerCase());
                const hasCategory = player.v.some(id => categoryIds.includes(id));
                return matchesSearch && hasCategory;
            }).slice(0, 50);
            setFilteredPlayers(filtered);
        } else {
            setFilteredPlayers([]);
        }
    }, [searchTerm, players, game]);

    const loadGame = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/b2b/game/random`);
            if (!response.ok) {
                throw new Error('Error al cargar el juego');
            }
            const data = await response.json();
            setGame(data);
            initializeGrid(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error desconocido');
        } finally {
            setLoading(false);
        }
    };

    const initializeGrid = (gameData: B2BGame) => {
        const newGrid: GridCell[] = [];
        
        // Aplanar todas las categorías
        const flatCategories = gameData.remit.flat().filter(item => item.id && item.displayName);
        
        // Primera fila (4 casillas): Primera categoría + 3 FIND PLAYER
        // O si hay más categorías, poner las primeras 4 categorías
        for (let i = 0; i < 4; i++) {
            if (i < flatCategories.length) {
                newGrid.push({
                    id: flatCategories[i].id!,
                    displayName: flatCategories[i].displayName!,
                    type: 'category',
                    playerName: null,
                });
            } else {
                newGrid.push({
                    id: null,
                    displayName: 'FIND PLAYER',
                    type: 'find-player',
                    playerName: null,
                });
            }
        }
        
        // Filas 2, 3, 4: Patrón de categoría + 3 FIND PLAYER
        let categoryIndex = 4;
        for (let row = 1; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                if (col === 0 && categoryIndex < flatCategories.length) {
                    // Primera columna: categoría
                    newGrid.push({
                        id: flatCategories[categoryIndex].id!,
                        displayName: flatCategories[categoryIndex].displayName!,
                        type: 'category',
                        playerName: null,
                    });
                    categoryIndex++;
                } else {
                    // Resto: FIND PLAYER
                    newGrid.push({
                        id: null,
                        displayName: 'FIND PLAYER',
                        type: 'find-player',
                        playerName: null,
                    });
                }
            }
        }

        setGrid(newGrid);
        
        const findPlayerCount = newGrid.filter(cell => cell.type === 'find-player').length;
        setTotalBoxes(findPlayerCount);
        setFilledBoxes(0);
    };

    const loadPlayers = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/b2b/players`);
            if (response.ok) {
                const data = await response.json();
                setPlayers(data);
            }
        } catch (err) {
            console.error('Error loading players:', err);
        }
    };

    const handleCellClick = (index: number) => {
        const cell = grid[index];
        if (cell.type === 'find-player' && !gameFinished) {
            setSelectedCellIndex(index);
        }
    };

    const handlePlayerSelect = (player: Player) => {
        if (selectedCellIndex === null || !game) return;

        const cell = grid[selectedCellIndex];
        if (cell.type !== 'find-player') return;

        // Asignar el jugador a la casilla
        const newGrid = [...grid];
        newGrid[selectedCellIndex] = {
            ...cell,
            playerName: player.n,
        };
        setGrid(newGrid);
        setSelectedCellIndex(null);
        setSearchTerm('');

        // Actualizar contador de cajas llenas
        const filled = newGrid.filter(c => c.type === 'find-player' && c.playerName !== null).length;
        setFilledBoxes(filled);
    };

    const checkAnswer = () => {
        if (!game || !players) return;

        let correct = 0;
        let total = 0;

        grid.forEach((cell, cellIndex) => {
            if (cell.type === 'find-player') {
                total++;
                if (cell.playerName) {
                    const player = players.players.find(p => p.n === cell.playerName);
                    if (player) {
                        // Buscar categorías adyacentes (arriba, abajo, izquierda, derecha)
                        const row = Math.floor(cellIndex / 4);
                        const col = cellIndex % 4;
                        const adjacentIndices = [
                            row > 0 ? cellIndex - 4 : null, // Arriba
                            row < 3 ? cellIndex + 4 : null, // Abajo
                            col > 0 ? cellIndex - 1 : null, // Izquierda
                            col < 3 ? cellIndex + 1 : null, // Derecha
                        ].filter(idx => idx !== null && idx >= 0 && idx < 16) as number[];

                        // Verificar si el jugador es válido para alguna categoría adyacente
                        // Un jugador es válido si su array v contiene el ID de la categoría
                        const hasMatch = adjacentIndices.some(adjIndex => {
                            const adjCell = grid[adjIndex];
                            if (adjCell.type === 'category' && adjCell.id !== null) {
                                return player.v.includes(adjCell.id);
                            }
                            return false;
                        });

                        if (hasMatch) {
                            correct++;
                        }
                    }
                }
            }
        });

        setScore(correct);
        setGameFinished(true);
    };

    const resetGame = () => {
        if (game) {
            initializeGrid(game);
        }
        setGameFinished(false);
        setScore(0);
        setFilledBoxes(0);
        setSearchTerm('');
        setSelectedCellIndex(null);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#070c0a] text-[#eef5f0]">
                <div className="max-w-6xl mx-auto px-4 py-12">
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center">
                        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
                        <p className="text-white/70 text-lg">Cargando juego...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !game) {
        return (
            <div className="min-h-screen bg-[#070c0a] text-[#eef5f0]">
                <div className="max-w-6xl mx-auto px-4 py-12">
                    <div className="bg-red-500/10 border border-red-500 rounded-xl p-8 text-center">
                        <p className="text-red-400 text-lg">{error || 'Error al cargar el juego'}</p>
                        <button
                            onClick={() => router.push('/')}
                            className="mt-4 px-6 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg transition-colors"
                        >
                            Volver al inicio
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#070c0a] text-[#eef5f0]">
            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                            <button
                                onClick={() => router.push('/')}
                                className="flex items-center gap-2 text-white/70 hover:text-white mb-4 transition-colors"
                            >
                                <ArrowLeft size={20} />
                                Volver
                            </button>
                            <h1 className="text-3xl font-bold text-emerald-400 mb-2">BOX2BOX</h1>
                            <p className="text-white/70">Juego #{game.id} - Encuentra los jugadores correctos</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <div className="text-sm text-white/70">
                                <span className="text-emerald-400 font-semibold">{filledBoxes}</span> / {totalBoxes} cajas llenas
                            </div>
                            {gameFinished && (
                                <div className="text-lg font-bold text-emerald-400">
                                    Puntuación: {score} / {totalBoxes}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Search Bar and Done Button */}
                <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8">
                    <div className="flex gap-4 items-center">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search Player..."
                                className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-10 pr-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-emerald-500"
                                disabled={gameFinished}
                            />
                        </div>
                        <button
                            onClick={gameFinished ? resetGame : checkAnswer}
                            disabled={!gameFinished && filledBoxes < totalBoxes}
                            className={`px-8 py-3 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                                gameFinished
                                    ? 'bg-blue-500 hover:bg-blue-600 text-white'
                                    : 'bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white'
                            }`}
                        >
                            {gameFinished ? (
                                <>
                                    <CheckCircle size={20} />
                                    Jugar de Nuevo
                                </>
                            ) : (
                                <>
                                    <CheckCircle size={20} />
                                    DONE?
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Game Grid 4x4 */}
                <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 mb-8">
                    <div className="grid grid-cols-4 gap-4">
                        {grid.map((cell, index) => {
                            const isSelected = selectedCellIndex === index;
                            const isCategory = cell.type === 'category';
                            const hasPlayer = cell.playerName !== null;

                            return (
                                <div
                                    key={index}
                                    onClick={() => handleCellClick(index)}
                                    className={`aspect-square rounded-lg p-4 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                                        isCategory
                                            ? 'bg-emerald-600/20 border-2 border-emerald-500'
                                            : hasPlayer
                                            ? 'bg-emerald-500/20 border-2 border-emerald-400'
                                            : isSelected
                                            ? 'bg-blue-500/20 border-2 border-blue-400'
                                            : 'bg-gray-800/50 border-2 border-gray-700 hover:border-gray-600'
                                    }`}
                                >
                                    {isCategory ? (
                                        <>
                                            <div className="text-2xl mb-2">⚽</div>
                                            <div className="text-sm font-semibold text-emerald-300">
                                                {cell.displayName}
                                            </div>
                                        </>
                                    ) : hasPlayer ? (
                                        <>
                                            <div className="text-2xl mb-2">👤</div>
                                            <div className="text-sm font-semibold text-emerald-300">
                                                {cell.playerName}
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="text-3xl mb-2">👕</div>
                                            <div className="text-xs font-semibold text-white/70">
                                                {cell.displayName}
                                            </div>
                                        </>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Player Search Results */}
                {searchTerm && filteredPlayers.length > 0 && selectedCellIndex !== null && game && (
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6">
                        <h2 className="text-xl font-bold text-emerald-400 mb-4">
                            Resultados de búsqueda ({filteredPlayers.length})
                        </h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 max-h-96 overflow-y-auto">
                            {filteredPlayers.map((player, idx) => {
                                // Encontrar qué categorías del juego tiene este jugador
                                const applicableCategories = game.remit.flat()
                                    .filter(item => item.id && player.v.includes(item.id))
                                    .map(item => item.displayName || `ID: ${item.id}`);

                                return (
                                    <button
                                        key={idx}
                                        onClick={() => handlePlayerSelect(player)}
                                        className="bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg p-3 text-sm transition-colors text-left"
                                    >
                                        <div className="font-semibold text-white mb-1">{player.n}</div>
                                        {player.p && (
                                            <div className="text-xs text-white/60 mb-2">{player.p}</div>
                                        )}
                                        {applicableCategories.length > 0 && (
                                            <div className="flex flex-wrap gap-1 mt-2">
                                                {applicableCategories.slice(0, 2).map((cat, catIdx) => (
                                                    <span
                                                        key={catIdx}
                                                        className="text-xs bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded"
                                                    >
                                                        {cat}
                                                    </span>
                                                ))}
                                                {applicableCategories.length > 2 && (
                                                    <span className="text-xs text-white/50">
                                                        +{applicableCategories.length - 2}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
                {searchTerm && filteredPlayers.length === 0 && selectedCellIndex !== null && (
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
                        <p className="text-white/70">No se encontraron jugadores que coincidan con la búsqueda y las categorías del juego.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
