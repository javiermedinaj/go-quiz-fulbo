import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LogOut,
    Search,
    PlusCircle,
    X,
    Pencil,
    Trash2,
    RefreshCcw,
    Shuffle,
    Globe,
    Gamepad2,
    Users,
} from 'lucide-react';
import { B2BGamesManager } from './B2BGamesManager';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const ALL_OPTION = { key: 'all', name: 'Todas las ligas' };

interface TeamOption {
    file: string;
    team: string;
}

interface LeagueOption {
    key: string;
    name: string;
}

interface Player {
    id: string;
    name: string;
    number: string;
    age: string;
    nationalities: string[];
    contract: string;
    market_value: string;
    flag_url: string;
    photo_url: string;
}

interface PlayerRecord extends Player {
    league: string;
    team: string;
    teamFile: string;
}

type FormMode = 'create' | 'edit';

const emptyPlayer: Player = {
    id: '',
    name: '',
    number: '',
    age: '',
    nationalities: [],
    contract: '',
    market_value: '',
    flag_url: '',
    photo_url: '',
};

interface FormContext {
    league: string;
    teamFile: string;
    teamName: string;
}

export function DashboardLayout() {
    const navigate = useNavigate();
    const [user] = useState(() => JSON.parse(localStorage.getItem('user') || '{}'));

    const [leagues, setLeagues] = useState<LeagueOption[]>([]);
    const [teams, setTeams] = useState<TeamOption[]>([]);
    const [teamsCache, setTeamsCache] = useState<Record<string, TeamOption[]>>({});

    const [selectedLeague, setSelectedLeague] = useState(ALL_OPTION.key);
    const [selectedTeam, setSelectedTeam] = useState('');
    const [teamName, setTeamName] = useState('Todos los equipos');

    const [players, setPlayers] = useState<PlayerRecord[]>([]);
    const [playersLoading, setPlayersLoading] = useState(true);
    const [teamsLoading, setTeamsLoading] = useState(false);
    const [globalError, setGlobalError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formMode, setFormMode] = useState<FormMode>('create');
    const [formPlayer, setFormPlayer] = useState<Player>(emptyPlayer);
    const [formContext, setFormContext] = useState<FormContext | null>(null);

    const [transferPlayer, setTransferPlayer] = useState<PlayerRecord | null>(null);
    const [transferLeague, setTransferLeague] = useState('');
    const [transferTeam, setTransferTeam] = useState('');
    const [transferTeams, setTransferTeams] = useState<TeamOption[]>([]);
    const [transferLoading, setTransferLoading] = useState(false);

    const [activeTab, setActiveTab] = useState<'players' | 'b2b'>('players');

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
        }
    }, [navigate]);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(searchTerm), 350);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    const showError = (error: unknown) => {
        const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado';
        setGlobalError(message);
        setSuccessMessage(null);
    };

    const showSuccess = (message: string) => {
        setSuccessMessage(message);
        setGlobalError(null);
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const apiFetch = async (path: string, options: RequestInit = {}) => {
        const token = localStorage.getItem('token');
        if (!token) {
            handleLogout();
            throw new Error('Sesión expirada');
        }

        let customHeaders: Record<string, string> = {};
        if (options.headers instanceof Headers) {
            customHeaders = Object.fromEntries(options.headers.entries());
        } else if (Array.isArray(options.headers)) {
            customHeaders = Object.fromEntries(options.headers);
        } else if (options.headers) {
            customHeaders = options.headers as Record<string, string>;
        }

        const headers: Record<string, string> = {
            ...(options.method && options.method !== 'GET' ? { 'Content-Type': 'application/json' } : {}),
            ...customHeaders,
            Authorization: `Bearer ${token}`,
        };

        const response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers,
        });

        if (response.status === 401) {
            handleLogout();
            throw new Error('Sesión expirada');
        }

        if (!response.ok) {
            const detail = await response.json().catch(() => ({}));
            const message = detail?.error || detail?.message || 'Request failed';
            throw new Error(message);
        }

        return response.json();
    };

    const fetchLeagues = async () => {
        try {
            const data = await apiFetch('/api/dashboard/leagues');
            const fetched: LeagueOption[] = data.leagues || [];
            const allOptions = [ALL_OPTION, ...fetched];
            setLeagues(allOptions);
            if (!allOptions.some((league) => league.key === selectedLeague)) {
                setSelectedLeague(ALL_OPTION.key);
            }
        } catch (error) {
            showError(error);
        }
    };

    const fetchTeamsForLeague = async (league: string) => {
        if (!league || league === ALL_OPTION.key) {
            return [];
        }
        if (teamsCache[league]) {
            return teamsCache[league];
        }
        const data = await apiFetch(`/api/dashboard/teams/${league}`);
        const leagueTeams: TeamOption[] = data.teams || [];
        setTeamsCache((prev) => ({ ...prev, [league]: leagueTeams }));
        return leagueTeams;
    };

    const loadTeams = async (league: string) => {
        if (!league || league === ALL_OPTION.key) {
            setTeams([]);
            setSelectedTeam('');
            return;
        }

        setTeamsLoading(true);
        try {
            const leagueTeams = await fetchTeamsForLeague(league);
            setTeams(leagueTeams);
            if (!selectedTeam || !leagueTeams.some((team) => team.file === selectedTeam)) {
                setSelectedTeam(leagueTeams[0]?.file || '');
            }
        } catch (error) {
            showError(error);
        } finally {
            setTeamsLoading(false);
        }
    };

    const loadPlayersForTeam = async (league: string, teamFile: string, search: string) => {
        if (!league || !teamFile) {
            setPlayers([]);
            return;
        }
        setPlayersLoading(true);
        try {
            const query = new URLSearchParams({
                league,
                team: teamFile,
                ...(search ? { search } : {}),
            });
            const data = await apiFetch(`/api/dashboard/players?${query.toString()}`);
            const normalized: PlayerRecord[] = (data.players || []).map((player: Player) => ({
                ...player,
                league,
                team: data.team || teamFile.replace('.json', ''),
                teamFile: data.teamFile || teamFile,
            }));
            setPlayers(normalized);
            setTeamName(data.team || teamFile.replace('.json', ''));
        } catch (error) {
            showError(error);
        } finally {
            setPlayersLoading(false);
        }
    };

    const loadAllPlayers = async (search: string) => {
        setPlayersLoading(true);
        try {
            const query = new URLSearchParams({
                limit: '200',
                ...(search ? { search } : {}),
            });
            const data = await apiFetch(`/api/dashboard/players/all?${query.toString()}`);
            const normalized: PlayerRecord[] = (data.players || []).map((record: any) => ({
                ...record.player,
                league: record.league,
                team: record.team,
                teamFile: record.teamFile,
            }));
            setPlayers(normalized);
            setTeamName('Todos los equipos');
        } catch (error) {
            showError(error);
        } finally {
            setPlayersLoading(false);
        }
    };

    useEffect(() => {
        fetchLeagues();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        loadTeams(selectedLeague);
        if (selectedLeague === ALL_OPTION.key) {
            setTeamName('Todos los equipos');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedLeague]);

    useEffect(() => {
        if (selectedLeague === ALL_OPTION.key) {
            loadAllPlayers(debouncedSearch);
            return;
        }
        if (selectedLeague && selectedTeam) {
            loadPlayersForTeam(selectedLeague, selectedTeam, debouncedSearch);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedLeague, selectedTeam, debouncedSearch]);

    const openCreateForm = () => {
        if (selectedLeague === ALL_OPTION.key || !selectedTeam) return;
        setFormPlayer(emptyPlayer);
        setFormContext({
            league: selectedLeague,
            teamFile: selectedTeam,
            teamName,
        });
        setFormMode('create');
        setIsFormOpen(true);
    };

    const openEditForm = (record: PlayerRecord) => {
        setFormPlayer({ ...record, nationalities: [...(record.nationalities || [])] });
        setFormContext({
            league: record.league,
            teamFile: record.teamFile,
            teamName: record.team,
        });
        setFormMode('edit');
        setIsFormOpen(true);
    };

    const closeForm = () => {
        setIsFormOpen(false);
        setFormPlayer(emptyPlayer);
        setFormContext(null);
    };

    const updateFormField = (field: keyof Player, value: string) => {
        setFormPlayer((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleFormSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!formContext) return;

        const payload = {
            ...formPlayer,
            nationalities: (formPlayer.nationalities || [])
                .map((n) => n.trim())
                .filter(Boolean),
        };

        try {
            if (formMode === 'create') {
                await apiFetch(`/api/dashboard/players/${formContext.league}/${formContext.teamFile}`, {
                    method: 'POST',
                    body: JSON.stringify(payload),
                });
                showSuccess('Jugador creado correctamente');
            } else {
                await apiFetch(`/api/dashboard/players/${formContext.league}/${formContext.teamFile}/${formPlayer.id}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload),
                });
                showSuccess('Jugador actualizado correctamente');
            }
            closeForm();
            if (selectedLeague === ALL_OPTION.key) {
                loadAllPlayers(debouncedSearch);
            } else {
                loadPlayersForTeam(formContext.league, formContext.teamFile, debouncedSearch);
            }
        } catch (error) {
            showError(error);
        }
    };

    const handleDeletePlayer = async (record: PlayerRecord) => {
        const confirmed = window.confirm(`¿Eliminar a ${record.name}?`);
        if (!confirmed) return;

        try {
            await apiFetch(`/api/dashboard/players/${record.league}/${record.teamFile}/${record.id}`, {
                method: 'DELETE',
            });
            showSuccess('Jugador eliminado');
            if (selectedLeague === ALL_OPTION.key) {
                loadAllPlayers(debouncedSearch);
            } else {
                loadPlayersForTeam(record.league, record.teamFile, debouncedSearch);
            }
        } catch (error) {
            showError(error);
        }
    };

    const openTransferPanel = async (record: PlayerRecord) => {
        setTransferPlayer(record);
        setTransferLeague(record.league);
        setTransferTeam(record.teamFile);
        try {
            const teamsForLeague = await fetchTeamsForLeague(record.league);
            setTransferTeams(teamsForLeague);
            if (!teamsForLeague.some((team) => team.file === record.teamFile)) {
                setTransferTeam(teamsForLeague[0]?.file || '');
            }
        } catch (error) {
            showError(error);
        }
    };

    const handleTransferLeagueChange = async (league: string) => {
        setTransferLeague(league);
        setTransferTeam('');
        if (!league) {
            setTransferTeams([]);
            return;
        }
        try {
            const leagueTeams = await fetchTeamsForLeague(league);
            setTransferTeams(leagueTeams);
            setTransferTeam(leagueTeams[0]?.file || '');
        } catch (error) {
            showError(error);
        }
    };

    const handleTransferSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!transferPlayer || !transferLeague || !transferTeam) return;

        setTransferLoading(true);
        try {
            await apiFetch(`/api/dashboard/players/${transferPlayer.league}/${transferPlayer.teamFile}/${transferPlayer.id}/transfer`, {
                method: 'PATCH',
                body: JSON.stringify({
                    targetLeague: transferLeague,
                    targetTeam: transferTeam,
                }),
            });
            showSuccess('Transferencia completada');
            setTransferPlayer(null);
            if (selectedLeague === ALL_OPTION.key) {
                loadAllPlayers(debouncedSearch);
            } else {
                loadPlayersForTeam(transferPlayer.league, transferPlayer.teamFile, debouncedSearch);
            }
        } catch (error) {
            showError(error);
        } finally {
            setTransferLoading(false);
        }
    };

    useEffect(() => {
        if (!isFormOpen) return;
        setSuccessMessage(null);
        setGlobalError(null);
    }, [isFormOpen]);

    const nationalityInput = useMemo(
        () => (formPlayer.nationalities || []).join(', '),
        [formPlayer.nationalities]
    );

    const handleNationalityChange = (value: string) => {
        const parts = value.split(',').map((p) => p.trim()).filter(Boolean);
        setFormPlayer((prev) => ({ ...prev, nationalities: parts }));
    };

    const disableCreate = selectedLeague === ALL_OPTION.key || !selectedTeam;

    return (
        <div className="min-h-screen bg-black text-white p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gray-900 p-6 rounded-xl shadow-lg">
                    <div>
                        <p className="text-sm uppercase tracking-widest text-gray-500 flex items-center gap-2">
                            Fulbo Admin Center
                        </p>
                        <h1 className="text-3xl font-bold text-emerald-400 mt-2">Panel de control</h1>
                        <p className="text-gray-100">{user.username || 'admin'}.</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 px-4 py-2 rounded-lg transition-colors"
                    >
                        <LogOut size={18} />
                        Cerrar sesión
                    </button>
                </header>

                {/* Tabs Navigation */}
                <div className="flex gap-2 border-b border-gray-700">
                    <button
                        onClick={() => setActiveTab('players')}
                        className={`px-6 py-3 font-semibold transition-colors flex items-center gap-2 ${
                            activeTab === 'players'
                                ? 'text-emerald-400 border-b-2 border-emerald-400'
                                : 'text-gray-400 hover:text-white'
                        }`}
                    >
                        <Users size={18} />
                        Jugadores
                    </button>
                    <button
                        onClick={() => setActiveTab('b2b')}
                        className={`px-6 py-3 font-semibold transition-colors flex items-center gap-2 ${
                            activeTab === 'b2b'
                                ? 'text-emerald-400 border-b-2 border-emerald-400'
                                : 'text-gray-400 hover:text-white'
                        }`}
                    >
                        <Gamepad2 size={18} />
                        BOX2BOX Games
                    </button>
                </div>

                {activeTab === 'b2b' ? (
                    <B2BGamesManager />
                ) : (
                    <>
                <section className="bg-gray-800/70 border border-gray-700 rounded-xl p-4 md:p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label className="text-sm text-gray-400 mb-1 block">Liga</label>
                            <select
                                value={selectedLeague}
                                onChange={(e) => setSelectedLeague(e.target.value)}
                                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                            >
                                {leagues.map((league) => (
                                    <option key={league.key} value={league.key}>
                                        {league.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm text-gray-400 mb-1 block">Equipo</label>
                            <select
                                value={selectedTeam}
                                onChange={(e) => setSelectedTeam(e.target.value)}
                                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                                disabled={teamsLoading || selectedLeague === ALL_OPTION.key}
                            >
                                {selectedLeague === ALL_OPTION.key ? (
                                    <option value="">Todos los equipos</option>
                                ) : (
                                    teams.map((team) => (
                                        <option key={team.file} value={team.file}>
                                            {team.team}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>
                        <div className="md:col-span-2">
                            <label className="text-sm text-gray-400 mb-1 block">Buscar jugador</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Nombre, parte del nombre..."
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <p className="text-gray-400 text-sm">
                            {teamName ? `${teamName} · ${players.length} jugadores` : 'Selecciona una liga y equipo'}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                onClick={() => {
                                    if (selectedLeague === ALL_OPTION.key) {
                                        loadAllPlayers(debouncedSearch);
                                    } else {
                                        loadPlayersForTeam(selectedLeague, selectedTeam, debouncedSearch);
                                    }
                                }}
                                className="flex items-center gap-2 bg-gray-700/80 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition"
                            >
                                <RefreshCcw size={16} />
                                Recargar
                            </button>
                            <button
                                onClick={openCreateForm}
                                disabled={disableCreate}
                                className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition"
                            >
                                <PlusCircle size={18} />
                                Nuevo jugador
                            </button>
                        </div>
                    </div>
                </section>

                {(globalError || successMessage) && (
                    <div
                        className={`p-4 rounded-lg border ${
                            globalError ? 'border-red-500/50 bg-red-500/10 text-red-200' : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
                        }`}
                    >
                        {globalError || successMessage}
                    </div>
                )}

                <section className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 md:p-6">
                    {playersLoading ? (
                        <div className="text-center text-gray-500 py-12">Cargando jugadores...</div>
                    ) : players.length === 0 ? (
                        <div className="text-center text-gray-500 py-12">
                            <p>No hay jugadores para este filtro.</p>
                        </div>
                    ) : (
                        <div className="grid gap-4">
                            {players.map((player) => (
                                <div
                                    key={`${player.id}-${player.teamFile}`}
                                    className="bg-gray-800/60 border border-gray-700 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-4"
                                >
                                    <div className="flex items-center gap-4 flex-1">
                                        {player.photo_url ? (
                                            <img
                                                src={player.photo_url}
                                                alt={player.name}
                                                className="w-16 h-16 rounded-full object-cover border border-gray-700"
                                            />
                                        ) : (
                                            <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center text-2xl text-gray-400">
                                                {player.name.charAt(0)}
                                            </div>
                                        )}
                                        <div>
                                            <h3 className="text-xl font-semibold text-white">{player.name}</h3>
                                            <p className="text-gray-400 text-sm">
                                                #{player.number || '—'} · {player.age || '—'} años
                                            </p>
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                {player.nationalities?.map((nation) => (
                                                    <span
                                                        key={nation}
                                                        className="text-xs px-2 py-1 bg-emerald-500/10 border border-emerald-500/40 rounded-full text-emerald-200"
                                                    >
                                                        {nation}
                                                    </span>
                                                ))}
                                                <span className="text-xs px-2 py-1 bg-blue-500/10 border border-blue-500/40 rounded-full text-blue-200 flex items-center gap-1">
                                                    <Globe size={12} />
                                                    {player.team}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-[220px]">
                                        <p className="text-sm text-gray-400">
                                            Contrato: <span className="text-white">{player.contract || '—'}</span>
                                        </p>
                                        <p className="text-sm text-gray-400">
                                            Valor: <span className="text-white">{player.market_value || '—'}</span>
                                        </p>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            <button
                                                onClick={() => openEditForm(player)}
                                                className="flex-1 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg"
                                            >
                                                <Pencil size={14} />
                                                Editar
                                            </button>
                                            <button
                                                onClick={() => openTransferPanel(player)}
                                                className="flex-1 flex items-center justify-center gap-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 px-3 py-2 rounded-lg"
                                            >
                                                <Shuffle size={14} />
                                                Transferir
                                            </button>
                                            <button
                                                onClick={() => handleDeletePlayer(player)}
                                                className="flex-1 flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-300 px-3 py-2 rounded-lg"
                                            >
                                                <Trash2 size={14} />
                                                Borrar
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {isFormOpen && formContext && (
                    <section className="bg-gray-800 border border-gray-700 rounded-xl p-6 relative">
                        <button
                            onClick={closeForm}
                            className="absolute top-4 right-4 text-gray-500 hover:text-white"
                        >
                            <X size={18} />
                        </button>
                        <h2 className="text-2xl font-semibold text-emerald-400 mb-2">
                            {formMode === 'create' ? 'Agregar jugador' : 'Editar jugador'}
                        </h2>
                        <p className="text-sm text-gray-400 mb-6">
                            {formContext.teamName} · {formContext.league.toUpperCase()}
                        </p>
                        <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">Nombre</label>
                                <input
                                    type="text"
                                    value={formPlayer.name}
                                    onChange={(e) => updateFormField('name', e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">Número</label>
                                <input
                                    type="text"
                                    value={formPlayer.number}
                                    onChange={(e) => updateFormField('number', e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">Edad</label>
                                <input
                                    type="text"
                                    value={formPlayer.age}
                                    onChange={(e) => updateFormField('age', e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">Nacionalidades</label>
                                <input
                                    type="text"
                                    value={nationalityInput}
                                    onChange={(e) => handleNationalityChange(e.target.value)}
                                    placeholder="Argentina, España..."
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">Contrato</label>
                                <input
                                    type="text"
                                    value={formPlayer.contract}
                                    onChange={(e) => updateFormField('contract', e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">Valor de mercado</label>
                                <input
                                    type="text"
                                    value={formPlayer.market_value}
                                    onChange={(e) => updateFormField('market_value', e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">URL foto</label>
                                <input
                                    type="text"
                                    value={formPlayer.photo_url}
                                    onChange={(e) => updateFormField('photo_url', e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">URL bandera</label>
                                <input
                                    type="text"
                                    value={formPlayer.flag_url}
                                    onChange={(e) => updateFormField('flag_url', e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500"
                                />
                            </div>
                            <div className="md:col-span-2 flex justify-end gap-3 mt-4">
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="px-4 py-2 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold"
                                >
                                    {formMode === 'create' ? 'Crear jugador' : 'Guardar cambios'}
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {transferPlayer && (
                    <section className="bg-gray-800 border border-gray-700 rounded-xl p-6 relative">
                        <button
                            onClick={() => setTransferPlayer(null)}
                            className="absolute top-4 right-4 text-gray-500 hover:text-white"
                        >
                            <X size={18} />
                        </button>
                        <h2 className="text-2xl font-semibold text-blue-300 mb-2">
                            Transferir a {transferPlayer.name}
                        </h2>
                        <p className="text-sm text-gray-400 mb-6">
                            Origen: {transferPlayer.team} · {transferPlayer.league.toUpperCase()}
                        </p>
                        <form onSubmit={handleTransferSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">Liga destino</label>
                                <select
                                    value={transferLeague}
                                    onChange={(e) => handleTransferLeagueChange(e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                                >
                                    <option value="">Seleccionar liga</option>
                                    {leagues
                                        .filter((league) => league.key !== ALL_OPTION.key)
                                        .map((league) => (
                                            <option key={league.key} value={league.key}>
                                                {league.name}
                                            </option>
                                        ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-sm text-gray-400 mb-1 block">Equipo destino</label>
                                <select
                                    value={transferTeam}
                                    onChange={(e) => setTransferTeam(e.target.value)}
                                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                                    disabled={!transferLeague}
                                >
                                    <option value="">Seleccionar equipo</option>
                                    {transferTeams.map((team) => (
                                        <option key={team.file} value={team.file}>
                                            {team.team}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="md:col-span-2 flex justify-end gap-3 mt-4">
                                <button
                                    type="button"
                                    onClick={() => setTransferPlayer(null)}
                                    className="px-4 py-2 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={transferLoading}
                                    className="px-6 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-semibold disabled:opacity-50"
                                >
                                    {transferLoading ? 'Transfiriendo...' : 'Transferir jugador'}
                                </button>
                            </div>
                        </form>
                    </section>
                )}
                    </>
                )}
            </div>
        </div>
    );
}

