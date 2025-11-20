import { useEffect, useState } from 'react';
import { PlusCircle, Pencil, Trash2, X, Save } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

interface B2BCategory {
    id?: number;
    displayName?: string;
    [key: string]: any;
}

interface B2BGame {
    id: number;
    remit: B2BCategory[][];
}

export function B2BGamesManager() {
    const [games, setGames] = useState<B2BGame[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingGame, setEditingGame] = useState<B2BGame | null>(null);
    const [formGame, setFormGame] = useState<B2BGame>({ id: 0, remit: [] });

    const getAuthHeaders = () => {
        const token = localStorage.getItem('token');
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        };
    };

    const fetchGames = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await fetch(`${API_BASE_URL}/api/dashboard/b2b/games`, {
                headers: getAuthHeaders(),
            });

            if (!response.ok) {
                throw new Error('Error al cargar juegos');
            }

            const data = await response.json();
            setGames(data.games || []);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error desconocido');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGames();
    }, []);

    const handleCreate = () => {
        setEditingGame(null);
        setFormGame({ id: 0, remit: [] });
        setIsFormOpen(true);
    };

    const handleEdit = (game: B2BGame) => {
        setEditingGame(game);
        setFormGame(JSON.parse(JSON.stringify(game))); // Deep copy
        setIsFormOpen(true);
    };

    const handleDelete = async (id: number) => {
        if (!confirm(`¿Estás seguro de eliminar el juego #${id}?`)) {
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/dashboard/b2b/games/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
            });

            if (!response.ok) {
                throw new Error('Error al eliminar juego');
            }

            setSuccessMessage(`Juego #${id} eliminado exitosamente`);
            setTimeout(() => setSuccessMessage(null), 3000);
            fetchGames();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al eliminar');
        }
    };

    const handleSave = async () => {
        try {
            setError(null);
            const url = editingGame
                ? `${API_BASE_URL}/api/dashboard/b2b/games/${editingGame.id}`
                : `${API_BASE_URL}/api/dashboard/b2b/games`;
            
            const method = editingGame ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                body: JSON.stringify(formGame),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Error al guardar juego');
            }

            setSuccessMessage(editingGame ? 'Juego actualizado exitosamente' : 'Juego creado exitosamente');
            setTimeout(() => setSuccessMessage(null), 3000);
            setIsFormOpen(false);
            fetchGames();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al guardar');
        }
    };

    const addCategory = () => {
        setFormGame({
            ...formGame,
            remit: [...formGame.remit, []],
        });
    };

    const removeCategory = (categoryIndex: number) => {
        setFormGame({
            ...formGame,
            remit: formGame.remit.filter((_, i) => i !== categoryIndex),
        });
    };

    const addItemToCategory = (categoryIndex: number) => {
        const newRemit = [...formGame.remit];
        newRemit[categoryIndex] = [...newRemit[categoryIndex], { id: 0, displayName: '' }];
        setFormGame({ ...formGame, remit: newRemit });
    };

    const removeItemFromCategory = (categoryIndex: number, itemIndex: number) => {
        const newRemit = [...formGame.remit];
        newRemit[categoryIndex] = newRemit[categoryIndex].filter((_, i) => i !== itemIndex);
        setFormGame({ ...formGame, remit: newRemit });
    };

    const updateItem = (categoryIndex: number, itemIndex: number, field: string, value: any) => {
        const newRemit = [...formGame.remit];
        newRemit[categoryIndex][itemIndex] = {
            ...newRemit[categoryIndex][itemIndex],
            [field]: value,
        };
        setFormGame({ ...formGame, remit: newRemit });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-black text-white p-4 md:p-8">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center py-12">Cargando juegos...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-white p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gray-900 p-6 rounded-xl shadow-lg">
                    <div>
                        <h1 className="text-3xl font-bold text-emerald-400">BOX2BOX Games</h1>
                        <p className="text-gray-100 mt-2">Gestiona los juegos BOX2BOX scrapeados</p>
                    </div>
                    <button
                        onClick={handleCreate}
                        className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg transition-colors"
                    >
                        <PlusCircle size={18} />
                        Crear Juego
                    </button>
                </header>

                {error && (
                    <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {successMessage && (
                    <div className="bg-green-500/10 border border-green-500 text-green-400 px-4 py-3 rounded-lg">
                        {successMessage}
                    </div>
                )}

                <div className="bg-gray-800/70 border border-gray-700 rounded-xl p-4 md:p-6">
                    <div className="space-y-4">
                        {games.length === 0 ? (
                            <div className="text-center py-12 text-gray-400">
                                No hay juegos disponibles. Crea uno nuevo para comenzar.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {games.map((game) => (
                                    <div
                                        key={game.id}
                                        className="bg-gray-900 border border-gray-700 rounded-lg p-4 hover:border-emerald-500 transition-colors"
                                    >
                                        <div className="flex items-center justify-between mb-3">
                                            <h3 className="text-xl font-bold text-emerald-400">
                                                Juego #{game.id}
                                            </h3>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleEdit(game)}
                                                    className="text-blue-400 hover:text-blue-300"
                                                    title="Editar"
                                                >
                                                    <Pencil size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(game.id)}
                                                    className="text-red-400 hover:text-red-300"
                                                    title="Eliminar"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="text-sm text-gray-400">
                                            <p>Categorías: {game.remit.length}</p>
                                            <p className="mt-1">
                                                Items: {game.remit.reduce((sum, cat) => sum + cat.length, 0)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {isFormOpen && (
                    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
                        <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold text-emerald-400">
                                    {editingGame ? `Editar Juego #${editingGame.id}` : 'Crear Nuevo Juego'}
                                </h2>
                                <button
                                    onClick={() => setIsFormOpen(false)}
                                    className="text-gray-400 hover:text-white"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-2">ID del Juego</label>
                                    <input
                                        type="number"
                                        value={formGame.id}
                                        onChange={(e) => setFormGame({ ...formGame, id: parseInt(e.target.value) || 0 })}
                                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                        disabled={!!editingGame}
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <label className="block text-sm text-gray-400">Categorías (Remit)</label>
                                        <button
                                            onClick={addCategory}
                                            className="text-emerald-400 hover:text-emerald-300 text-sm flex items-center gap-1"
                                        >
                                            <PlusCircle size={16} />
                                            Agregar Categoría
                                        </button>
                                    </div>

                                    <div className="space-y-4">
                                        {formGame.remit.map((category, categoryIndex) => (
                                            <div
                                                key={categoryIndex}
                                                className="bg-gray-800 border border-gray-700 rounded-lg p-4"
                                            >
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="text-sm font-semibold text-gray-300">
                                                        Categoría {categoryIndex + 1}
                                                    </span>
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => addItemToCategory(categoryIndex)}
                                                            className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1"
                                                        >
                                                            <PlusCircle size={14} />
                                                            Item
                                                        </button>
                                                        <button
                                                            onClick={() => removeCategory(categoryIndex)}
                                                            className="text-red-400 hover:text-red-300"
                                                        >
                                                            <X size={18} />
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    {category.map((item, itemIndex) => (
                                                        <div
                                                            key={itemIndex}
                                                            className="flex gap-2 items-start bg-gray-900 p-2 rounded"
                                                        >
                                                            <div className="flex-1 space-y-2">
                                                                <input
                                                                    type="number"
                                                                    placeholder="ID"
                                                                    value={item.id || ''}
                                                                    onChange={(e) =>
                                                                        updateItem(
                                                                            categoryIndex,
                                                                            itemIndex,
                                                                            'id',
                                                                            parseInt(e.target.value) || 0
                                                                        )
                                                                    }
                                                                    className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm focus:outline-none focus:border-emerald-500"
                                                                />
                                                                <input
                                                                    type="text"
                                                                    placeholder="Display Name"
                                                                    value={item.displayName || ''}
                                                                    onChange={(e) =>
                                                                        updateItem(
                                                                            categoryIndex,
                                                                            itemIndex,
                                                                            'displayName',
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm focus:outline-none focus:border-emerald-500"
                                                                />
                                                            </div>
                                                            <button
                                                                onClick={() => removeItemFromCategory(categoryIndex, itemIndex)}
                                                                className="text-red-400 hover:text-red-300 mt-1"
                                                            >
                                                                <X size={18} />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex gap-3 pt-4 border-t border-gray-700">
                                    <button
                                        onClick={handleSave}
                                        className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-lg transition-colors"
                                    >
                                        <Save size={18} />
                                        Guardar
                                    </button>
                                    <button
                                        onClick={() => setIsFormOpen(false)}
                                        className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-6 py-2 rounded-lg transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

