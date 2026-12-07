import React, { useState, useMemo } from 'react';
import {
  Trophy,
  Medal,
  Calendar,
  Shield,
  Star,
  Filter,
  CheckSquare,
  Square,
  FolderOpen,
  Layers,
  Download,
  Search,
  Sparkles,
  ChevronDown,
  BarChart3,
  ExternalLink
} from 'lucide-react';
import { ProjectState, ProjectFolder, ChampionRanking, ChampionProjectTrophy } from '../types';

interface RankingsSectionProps {
  project: ProjectState;
  allProjects: ProjectState[];
  folders: ProjectFolder[];
  onSelectProject?: (project: ProjectState) => void;
  onBackToEditor: () => void;
}

type FilterMode = 'current' | 'folder' | 'custom' | 'all';
export type ClubCriteria = 'all' | 'both_competitions' | 'only_selected';

export const RankingsSection: React.FC<RankingsSectionProps> = ({
  project,
  allProjects,
  folders,
  onSelectProject,
  onBackToEditor,
}) => {
  const [filterMode, setFilterMode] = useState<FilterMode>('current');
  const [selectedFolderId, setSelectedFolderId] = useState<string>(project.folderId || 'folder_geral');
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([project.id]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [clubCriteria, setClubCriteria] = useState<ClubCriteria>('all');

  // Folder map for fast name lookup
  const folderMap = useMemo(() => {
    return new Map(folders.map((f) => [f.id, f]));
  }, [folders]);

  // Which projects are included in this ranking
  const activeProjects = useMemo(() => {
    if (filterMode === 'current') {
      return [project];
    }
    if (filterMode === 'all') {
      return allProjects;
    }
    if (filterMode === 'folder') {
      const projsInFolder = allProjects.filter((p) => (p.folderId || 'folder_geral') === selectedFolderId);
      return projsInFolder.length > 0 ? projsInFolder : [project];
    }
    if (filterMode === 'custom') {
      const selected = allProjects.filter((p) => selectedProjectIds.includes(p.id));
      return selected.length > 0 ? selected : [project];
    }
    return [project];
  }, [filterMode, project, allProjects, selectedFolderId, selectedProjectIds]);

  // Handle toggling a project in custom mode
  const handleToggleProject = (id: string) => {
    setSelectedProjectIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter((pId) => pId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleSelectAllProjects = () => {
    setSelectedProjectIds(allProjects.map((p) => p.id));
  };

  const handleSelectFolder = (folderId: string) => {
    setSelectedFolderId(folderId);
    setFilterMode('folder');
    // Also select all projects in that folder for consistency
    const inFolder = allProjects.filter((p) => (p.folderId || 'folder_geral') === folderId).map((p) => p.id);
    if (inFolder.length > 0) {
      setSelectedProjectIds(inFolder);
    }
  };

  // Aggregate champions across all active projects
  const aggregatedData = useMemo(() => {
    // Map team identifier (normalized name) -> aggregated data
    interface TempChampionData {
      name: string;
      url: string;
      imageId: string | null;
      count: number;
      years: (string | number)[];
      projectBreakdown: Map<string, ChampionProjectTrophy>;
    }

    const map = new Map<string, TempChampionData>();
    let totalAssignedEditions = 0;
    let totalPossibleEditions = 0;

    activeProjects.forEach((proj) => {
      const bankMap = new Map(proj.imageBank.map((img) => [img.id, img]));
      totalPossibleEditions += proj.cells.length;

      proj.cells.forEach((cell) => {
        if (cell.imageId || cell.championName) {
          totalAssignedEditions++;
          const bankItem = cell.imageId ? bankMap.get(cell.imageId) : undefined;
          const champName = (bankItem ? bankItem.name : cell.championName || 'Campeão').trim();
          const champUrl = bankItem ? bankItem.url : cell.customImageUrl || '';
          const yearVal = cell.override?.yearText || cell.year;

          // Normalized key for deduplicating across projects (e.g. "real madrid" in La Liga and Champions)
          const normKey = champName.toLowerCase();

          if (!map.has(normKey)) {
            const breakdownMap = new Map<string, ChampionProjectTrophy>();
            breakdownMap.set(proj.id, {
              projectId: proj.id,
              projectName: proj.name,
              count: 1,
              years: [yearVal],
            });

            map.set(normKey, {
              name: champName,
              url: champUrl,
              imageId: cell.imageId || null,
              count: 1,
              years: [yearVal],
              projectBreakdown: breakdownMap,
            });
          } else {
            const existing = map.get(normKey)!;
            existing.count += 1;
            existing.years.push(yearVal);
            // If existing doesn't have an image but this one does, adopt it
            if (!existing.url && champUrl) {
              existing.url = champUrl;
              existing.imageId = cell.imageId || null;
            }

            if (!existing.projectBreakdown.has(proj.id)) {
              existing.projectBreakdown.set(proj.id, {
                projectId: proj.id,
                projectName: proj.name,
                count: 1,
                years: [yearVal],
              });
            } else {
              const projEntry = existing.projectBreakdown.get(proj.id)!;
              projEntry.count += 1;
              projEntry.years.push(yearVal);
            }
          }
        }
      });
    });

    const list: ChampionRanking[] = [];
    map.forEach((val) => {
      list.push({
        imageId: val.imageId,
        name: val.name,
        url: val.url,
        count: val.count,
        years: val.years,
        projectBreakdown: Array.from(val.projectBreakdown.values()).sort((a, b) => b.count - a.count),
      });
    });

    // Sort descending by title count, then name
    list.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });

    return {
      list,
      totalAssignedEditions,
      totalPossibleEditions,
      uniqueClubsCount: list.length,
      maxTitles: list[0]?.count || 1,
    };
  }, [activeProjects]);

  // Map of club normalized name -> set of all project IDs where that club was ever a champion across ALL projects
  const allProjectsClubWinsMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    allProjects.forEach((proj) => {
      const bankMap = new Map(proj.imageBank.map((img) => [img.id, img]));
      proj.cells.forEach((cell) => {
        if (cell.imageId || cell.championName) {
          const bankItem = cell.imageId ? bankMap.get(cell.imageId) : undefined;
          const champName = (bankItem ? bankItem.name : cell.championName || 'Campeão').trim();
          const normKey = champName.toLowerCase();
          if (!map.has(normKey)) {
            map.set(normKey, new Set<string>());
          }
          map.get(normKey)!.add(proj.id);
        }
      });
    });
    return map;
  }, [allProjects]);

  // Set of active project IDs for fast lookup
  const activeProjectIdSet = useMemo(() => {
    return new Set(activeProjects.map((p) => p.id));
  }, [activeProjects]);

  // Filter list by criteria (both competitions, only selected competitions) and search query
  const filteredList = useMemo(() => {
    let list = aggregatedData.list;

    // Filter by club criteria
    if (clubCriteria === 'both_competitions') {
      // Must be champion in all selected active projects (e.g. if 2 competitions selected, won BOTH)
      list = list.filter((c) => {
        const winningProjectIds = new Set(c.projectBreakdown?.map((pb) => pb.projectId) || []);
        return activeProjects.every((ap) => winningProjectIds.has(ap.id));
      });
    } else if (clubCriteria === 'only_selected') {
      // Club has titles ONLY in the active selected competition(s) and nowhere else in the database
      list = list.filter((c) => {
        const normKey = c.name.toLowerCase();
        const allTrophiesProjects = allProjectsClubWinsMap.get(normKey);
        if (!allTrophiesProjects || allTrophiesProjects.size === 0) return true;
        // Every project where this club has trophies must be one of the selected active projects
        for (const projId of allTrophiesProjects) {
          if (!activeProjectIdSet.has(projId)) {
            return false;
          }
        }
        return true;
      });
    }

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.projectBreakdown?.some((pb) => pb.projectName.toLowerCase().includes(q))
    );
  }, [aggregatedData.list, clubCriteria, activeProjects, allProjectsClubWinsMap, activeProjectIdSet, searchQuery]);

  // Export accumulated ranking to CSV
  const handleExportCsv = () => {
    let csv = '\uFEFFPosição,Clube Campeão,Total de Títulos Acumulados,Torneios e Projetos,Anos e Edições\n';
    filteredList.forEach((champ, idx) => {
      const position = idx + 1;
      const breakdownStr = (champ.projectBreakdown || [])
        .map((p) => `${p.projectName}: ${p.count}x (${p.years.join('; ')})`)
        .join(' | ');
      const allYearsStr = champ.years.join('; ');

      csv += `"${position}","${champ.name}","${champ.count}","${breakdownStr.replace(/"/g, '""')}","${allYearsStr.replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ranking_acumulado_${filterMode}_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const currentFolder = folderMap.get(selectedFolderId);

  return (
    <div className="flex-1 bg-neutral-950 p-4 md:p-8 overflow-y-auto min-h-screen">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
          <div>
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Hall da Fama & Ranking Acumulado</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              <span>Classificação Histórica de Campeões</span>
              {activeProjects.length > 1 && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 font-bold uppercase tracking-wider">
                  Acúmulo ({activeProjects.length} Projetos)
                </span>
              )}
            </h1>
            <p className="text-xs md:text-sm text-neutral-400 mt-1">
              Filtre por projeto individual, pasta completa ou combine múltiplos campeonatos para somar títulos históricos.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportCsv}
              disabled={filteredList.length === 0}
              className="px-3.5 py-2 text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-neutral-200 hover:text-white rounded-xl border border-neutral-700 flex items-center gap-1.5 transition-colors disabled:opacity-40"
              title="Baixar planilha .CSV com o ranking acumulado"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Exportar .CSV</span>
            </button>

            <button
              onClick={onBackToEditor}
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md transition-colors"
            >
              Voltar ao Editor
            </button>
          </div>
        </div>

        {/* Filter Bar Controls */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 md:p-5 shadow-lg space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-300">
              <Filter className="w-4 h-4 text-indigo-400" />
              <span>Filtro de Projetos para Acúmulo:</span>
            </div>

            {/* Filter Mode Selector Pills */}
            <div className="flex flex-wrap items-center gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
              <button
                onClick={() => setFilterMode('current')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  filterMode === 'current'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Apenas Projeto Atual
              </button>

              <button
                onClick={() => setFilterMode('folder')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                  filterMode === 'folder'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Por Pasta</span>
              </button>

              <button
                onClick={() => setFilterMode('custom')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                  filterMode === 'custom'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Múltiplos Selecionados</span>
                {selectedProjectIds.length > 0 && (
                  <span className="bg-white/20 text-[10px] px-1.5 py-0.2 rounded-full font-mono">
                    {selectedProjectIds.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  filterMode === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Todos os Projetos ({allProjects.length})
              </button>
            </div>
          </div>

          {/* Secondary Filter details based on mode */}
          {filterMode === 'folder' && (
            <div className="pt-3 border-t border-neutral-800/80 flex flex-wrap items-center gap-2">
              <span className="text-xs text-neutral-400 font-medium">Selecione a Pasta:</span>
              {folders.map((folder) => {
                const isSelected = selectedFolderId === folder.id;
                const count = allProjects.filter((p) => (p.folderId || 'folder_geral') === folder.id).length;
                return (
                  <button
                    key={folder.id}
                    onClick={() => handleSelectFolder(folder.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                      isSelected
                        ? 'bg-neutral-800 text-white border-indigo-500 shadow-xs'
                        : 'bg-neutral-950/60 text-neutral-400 border-neutral-800 hover:border-neutral-700 hover:text-neutral-200'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: folder.color || '#6366f1' }}
                    />
                    <span>{folder.name}</span>
                    <span className="text-[10px] font-mono text-neutral-500 bg-neutral-900 px-1.5 py-0.2 rounded">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {filterMode === 'custom' && (
            <div className="pt-3 border-t border-neutral-800/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">
                  Marque os projetos que deseja somar no ranking acumulado:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSelectAllProjects}
                    className="text-indigo-400 hover:text-indigo-300 font-semibold"
                  >
                    Selecionar Todos
                  </button>
                  <span className="text-neutral-600">·</span>
                  <button
                    onClick={() => setSelectedProjectIds([project.id])}
                    className="text-neutral-400 hover:text-white"
                  >
                    Apenas Atual
                  </button>
                </div>
              </div>

              {/* Checkboxes grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1 bg-neutral-950/50 rounded-xl border border-neutral-800">
                {allProjects.map((p) => {
                  const isChecked = selectedProjectIds.includes(p.id);
                  const folder = folderMap.get(p.folderId || 'folder_geral');
                  return (
                    <label
                      key={p.id}
                      onClick={() => handleToggleProject(p.id)}
                      className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer border text-xs transition-all select-none ${
                        isChecked
                          ? 'bg-neutral-800/90 border-indigo-500/70 text-white'
                          : 'bg-neutral-900/60 border-neutral-800/80 text-neutral-400 hover:bg-neutral-800/50'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-neutral-600 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate">{p.name}</div>
                        <div className="text-[10px] text-neutral-500 truncate flex items-center gap-1">
                          <span
                            className="w-1.5 h-1.5 rounded-full inline-block shrink-0"
                            style={{ backgroundColor: folder?.color || '#6366f1' }}
                          />
                          <span>{folder?.name || 'Geral'}</span>
                          <span>•</span>
                          <span>{p.cells.length} anos</span>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Club Criteria Selector (Both Competitions vs Only Selected Competitions) */}
          <div className="pt-3 border-t border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Critério de Clubes:
              </span>
              <span className="text-[11px] text-neutral-400">
                {activeProjects.length === 2
                  ? '(Filtro para as 2 competições selecionadas)'
                  : `(Filtro para as ${activeProjects.length} competições selecionadas)`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
              <button
                type="button"
                onClick={() => setClubCriteria('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  clubCriteria === 'all'
                    ? 'bg-neutral-800 text-white shadow-xs'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Todos os Campeões
              </button>

              <button
                type="button"
                onClick={() => setClubCriteria('both_competitions')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                  clubCriteria === 'both_competitions'
                    ? 'bg-amber-600 text-white shadow-xs font-bold'
                    : 'text-neutral-400 hover:text-amber-300'
                }`}
                title={
                  activeProjects.length === 2
                    ? 'Exibe apenas clubes que foram campeões em AMBAS as duas competições selecionadas'
                    : `Exibe apenas clubes que foram campeões em TODAS as ${activeProjects.length} competições selecionadas`
                }
              >
                <Trophy className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {activeProjects.length === 2
                    ? 'Campeões das DUAS competições'
                    : `Campeões de TODAS as competições (${activeProjects.length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setClubCriteria('only_selected')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                  clubCriteria === 'only_selected'
                    ? 'bg-indigo-600 text-white shadow-xs font-bold'
                    : 'text-neutral-400 hover:text-indigo-300'
                }`}
                title="Exibe apenas clubes que possuem títulos EXCLUSIVAMENTE nas competições selecionadas (sem títulos em outros torneios)"
              >
                <Shield className="w-3.5 h-3.5 text-cyan-300" />
                <span>
                  {activeProjects.length === 1
                    ? 'SOMENTE a competição selecionada'
                    : 'SOMENTE as competições selecionadas'}
                </span>
              </button>
            </div>
          </div>

          {/* Active summary banner */}
          <div className="pt-3 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-neutral-300">Projetos no Acúmulo:</span>
              <div className="flex flex-wrap gap-1.5">
                {activeProjects.map((ap) => (
                  <span
                    key={ap.id}
                    className="px-2 py-0.5 rounded-md bg-neutral-800 border border-neutral-700 text-neutral-200 text-[11px] font-medium"
                  >
                    {ap.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Club Search Field */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-neutral-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar clube campeão..."
                className="w-full pl-8 pr-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Overview Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-neutral-400">Total de Troféus Acumulados</span>
            <div className="text-2xl font-bold font-mono text-white mt-1">
              {aggregatedData.totalAssignedEditions}
            </div>
            <span className="text-[11px] text-neutral-500">
              de {aggregatedData.totalPossibleEditions} edições avaliadas
            </span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-neutral-400">Clubes Campeões Distintos</span>
            <div className="text-2xl font-bold font-mono text-indigo-400 mt-1">
              {aggregatedData.uniqueClubsCount}
            </div>
            <span className="text-[11px] text-neutral-500">
              Vencedores catalogados
            </span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-neutral-400">Maior Campeão Acumulado</span>
            <div className="text-lg font-bold text-amber-400 truncate mt-1">
              {aggregatedData.list[0]?.name || 'Nenhum'}
            </div>
            <span className="text-[11px] text-neutral-500 font-mono">
              {aggregatedData.list[0]?.count || 0} troféus no acúmulo
            </span>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 shadow-sm">
            <span className="text-xs text-neutral-400">Projetos Combinados</span>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
              {activeProjects.length}
            </div>
            <span className="text-[11px] text-neutral-500">
              {filterMode === 'folder'
                ? `Pasta: ${currentFolder?.name || 'Geral'}`
                : filterMode === 'current'
                ? 'Projeto ativo individual'
                : 'Projetos selecionados'}
            </span>
          </div>
        </div>

        {/* Ranking List Table */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Medal className="w-5 h-5 text-amber-400" />
                <span>Quadro Geral de Honra por Títulos</span>
              </h2>
              {clubCriteria === 'both_competitions' && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300">
                  Campeões de Ambas
                </span>
              )}
              {clubCriteria === 'only_selected' && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300">
                  Apenas nas Selecionadas
                </span>
              )}
            </div>
            <span className="text-xs text-neutral-400">
              Exibindo {filteredList.length} de {aggregatedData.list.length} clubes
            </span>
          </div>

          {filteredList.length === 0 ? (
            <div className="p-12 text-center text-neutral-500">
              <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30 text-neutral-400" />
              <p className="text-sm font-semibold text-neutral-300">Nenhum campeão encontrado</p>
              <p className="text-xs text-neutral-500 mt-1">
                {clubCriteria === 'both_competitions'
                  ? `Nenhum clube foi campeão simultaneamente em todas as ${activeProjects.length} competições selecionadas.`
                  : clubCriteria === 'only_selected'
                  ? 'Nenhum clube possui títulos exclusivamente nas competições selecionadas.'
                  : searchQuery
                  ? 'Nenhum clube corresponde ao termo buscado.'
                  : 'Atribua campeões aos anos no editor ou na planilha para que apareçam aqui.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-800/80">
              {filteredList.map((champ, index) => {
                const position = index + 1;
                const percentage = Math.round((champ.count / aggregatedData.maxTitles) * 100);

                let badgeColor = 'text-neutral-400 bg-neutral-800 border-neutral-700';
                if (position === 1) {
                  badgeColor = 'text-amber-300 bg-amber-500/10 border-amber-500/30 font-extrabold shadow-amber-500/10';
                } else if (position === 2) {
                  badgeColor = 'text-slate-200 bg-slate-400/10 border-slate-400/30 font-bold';
                } else if (position === 3) {
                  badgeColor = 'text-amber-700 bg-amber-900/10 border-amber-800/30 font-bold';
                }

                return (
                  <div
                    key={champ.name + index}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-neutral-800/40 transition-colors"
                  >
                    {/* Club Info & Badges */}
                    <div className="flex items-center gap-4 min-w-[280px]">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center font-mono text-sm shrink-0 shadow-xs ${badgeColor}`}
                      >
                        {position}º
                      </div>

                      <div className="w-12 h-12 rounded-xl bg-neutral-950 p-1.5 border border-neutral-800 flex items-center justify-center shrink-0">
                        {champ.url ? (
                          <img
                            src={champ.url}
                            alt={champ.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain filter drop-shadow-xs"
                          />
                        ) : (
                          <Shield className="w-6 h-6 text-neutral-600" />
                        )}
                      </div>

                      <div>
                        <div className="text-base font-bold text-white flex items-center gap-2">
                          <span>{champ.name}</span>
                          {position === 1 && (
                            <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                          )}
                        </div>
                        <div className="text-xs text-neutral-400 flex items-center gap-1.5 mt-0.5">
                          <span className="font-extrabold text-indigo-300 font-mono text-sm">
                            {champ.count} {champ.count === 1 ? 'título' : 'títulos'}
                          </span>
                          <span className="text-neutral-600">·</span>
                          <span className="text-neutral-500">
                            {((champ.count / (aggregatedData.totalAssignedEditions || 1)) * 100).toFixed(1)}% do acúmulo
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Breakdown per Project & Years */}
                    <div className="flex-1 lg:max-w-xl space-y-2">
                      {/* Bar indicator */}
                      <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            position === 1 ? 'bg-amber-400' : 'bg-indigo-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      {/* Project Breakdown Pills (when accumulated across multiple projects) */}
                      {champ.projectBreakdown && champ.projectBreakdown.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {champ.projectBreakdown.map((pb) => (
                            <div
                              key={pb.projectId}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-950 border border-neutral-800 text-[11px]"
                            >
                              <span className="text-neutral-400 font-medium">{pb.projectName}:</span>
                              <span className="font-bold text-amber-400 font-mono">{pb.count}x</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Years list */}
                      <div className="flex flex-wrap items-center gap-1 max-h-16 overflow-y-auto">
                        {champ.years.map((yr, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] font-mono font-medium text-neutral-300 bg-neutral-800/90 px-1.5 py-0.5 rounded border border-neutral-700/60"
                          >
                            {yr}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
