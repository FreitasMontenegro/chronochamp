import React, { useState, useMemo, useRef } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  Search,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Image as ImageIcon,
  Layout,
  Plus,
  ArrowRight,
  Filter,
  Check,
  Edit2,
  Sparkles,
  RefreshCw,
  Trophy
} from 'lucide-react';
import { ProjectState, YearCell, ImageBankItem } from '../types';
import { exportProjectToCsv, parseCsvToYearAssignments, applyCsvAssignments } from '../utils/csvUtils';

interface SpreadsheetSectionProps {
  project: ProjectState;
  onUpdateProject: (updater: (prev: ProjectState) => ProjectState) => void;
  onBackToEditor: () => void;
  onOpenImagePickerForCell: (cellId: string) => void;
  onOpenImageBank: () => void;
}

export const SpreadsheetSection: React.FC<SpreadsheetSectionProps> = ({
  project,
  onUpdateProject,
  onBackToEditor,
  onOpenImagePickerForCell,
  onOpenImageBank,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'filled' | 'empty'>('all');
  const [editingCellId, setEditingCellId] = useState<string | null>(null);
  const [editNameText, setEditNameText] = useState('');
  const [importNotification, setImportNotification] = useState<{
    message: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const imageBankMap = useMemo(() => {
    return new Map(project.imageBank.map((img) => [img.id, img]));
  }, [project.imageBank]);

  // Statistics
  const stats = useMemo(() => {
    const total = project.cells.length;
    let filled = 0;
    project.cells.forEach((cell) => {
      if (cell.imageId || cell.championName) {
        filled++;
      }
    });
    return {
      total,
      filled,
      empty: total - filled,
      percentage: total > 0 ? Math.round((filled / total) * 100) : 0,
    };
  }, [project.cells]);

  // Filtered cells list
  const filteredCells = useMemo(() => {
    return project.cells.filter((cell) => {
      const bankItem = cell.imageId ? imageBankMap.get(cell.imageId) : undefined;
      const championName = bankItem?.name || cell.championName || '';
      const yearStr = String(cell.year).toLowerCase();
      const isFilled = !!championName;

      // Filter tabs
      if (filterMode === 'filled' && !isFilled) return false;
      if (filterMode === 'empty' && isFilled) return false;

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesYear = yearStr.includes(q);
        const matchesChamp = championName.toLowerCase().includes(q);
        return matchesYear || matchesChamp;
      }

      return true;
    });
  }, [project.cells, imageBankMap, filterMode, searchTerm]);

  // Handle direct inline name change
  const handleSaveName = (cellId: string) => {
    const text = editNameText.trim();
    onUpdateProject((prev) => {
      const matchedImg = prev.imageBank.find((img) => img.name.toLowerCase() === text.toLowerCase());
      return {
        ...prev,
        cells: prev.cells.map((c) => {
          if (c.id === cellId) {
            return {
              ...c,
              championName: text || undefined,
              imageId: matchedImg ? matchedImg.id : c.imageId,
              customImageUrl: matchedImg ? matchedImg.url : c.customImageUrl,
            };
          }
          return c;
        }),
        updatedAt: Date.now(),
      };
    });
    setEditingCellId(null);
  };

  // Clear single cell
  const handleClearCell = (cellId: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      cells: prev.cells.map((c) =>
        c.id === cellId
          ? {
              ...c,
              imageId: null,
              championName: undefined,
              customImageUrl: undefined,
            }
          : c
      ),
      updatedAt: Date.now(),
    }));
  };

  // Handle CSV Import
  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const assignments = parseCsvToYearAssignments(text);

        if (assignments.length === 0) {
          setImportNotification({
            message: 'Nenhum dado encontrado no arquivo CSV. Verifique se contém linhas com Ano e Campeão.',
            type: 'error',
          });
          return;
        }

        const { updatedProject, matchedCount, unmatchedCount } = applyCsvAssignments(project, assignments);
        onUpdateProject(() => updatedProject);

        setImportNotification({
          message: `Planilha importada! ${matchedCount + unmatchedCount} anos atualizados (${matchedCount} com escudos automáticos vinculados, ${unmatchedCount} com nomes de texto).`,
          type: 'success',
        });
      } catch (err) {
        console.error('Erro ao processar CSV:', err);
        setImportNotification({
          message: 'Erro ao processar arquivo CSV. Verifique a formatação do arquivo.',
          type: 'error',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex-1 flex flex-col bg-neutral-950 text-neutral-100 overflow-hidden">
      {/* Top Header Banner */}
      <div className="px-6 py-4 border-b border-neutral-800 bg-neutral-900/90 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">Modo Planilha: Edições & Campeões</h2>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-neutral-800 border border-neutral-700 rounded text-neutral-300 font-mono">
                {project.name}
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              Edite os campeões ano a ano em formato de tabela, ou exporte e importe planilhas no formato .CSV.
            </p>
          </div>
        </div>

        {/* Quick actions */}
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv,text/plain"
            className="hidden"
            onChange={handleImportCsv}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border border-neutral-700 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
            title="Importar lista de anos e campeões via arquivo .CSV"
          >
            <Upload className="w-4 h-4 text-cyan-400" />
            <span>Importar .CSV</span>
          </button>

          <button
            onClick={() => exportProjectToCsv(project)}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.02]"
            title="Exportar planilha completa em formato .CSV para Excel ou Google Sheets"
          >
            <Download className="w-4 h-4" />
            <span>Exportar .CSV</span>
          </button>

          <button
            onClick={onBackToEditor}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all ml-1"
          >
            <Layout className="w-4 h-4" />
            <span>Voltar ao Editor</span>
          </button>
        </div>
      </div>

      {/* Notification Toast/Banner */}
      {importNotification && (
        <div
          className={`px-6 py-2.5 border-b text-xs flex items-center justify-between gap-3 animate-in fade-in shrink-0 ${
            importNotification.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-800 text-emerald-200'
              : 'bg-rose-950/70 border-rose-800 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {importNotification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{importNotification.message}</span>
          </div>
          <button
            onClick={() => setImportNotification(null)}
            className="text-neutral-400 hover:text-white p-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Toolbar: Stats & Filters */}
      <div className="px-6 py-3 border-b border-neutral-800/80 bg-neutral-900/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar por ano ou nome do campeão..."
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-neutral-800 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 text-xs">
          <button
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
              filterMode === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-neutral-800 text-neutral-400 hover:text-white'
            }`}
          >
            Todos ({stats.total})
          </button>

          <button
            onClick={() => setFilterMode('filled')}
            className={`px-3 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
              filterMode === 'filled'
                ? 'bg-emerald-600 text-white'
                : 'bg-neutral-800 text-neutral-400 hover:text-white'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Definidos ({stats.filled})</span>
          </button>

          <button
            onClick={() => setFilterMode('empty')}
            className={`px-3 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
              filterMode === 'empty'
                ? 'bg-amber-600 text-white'
                : 'bg-neutral-800 text-neutral-400 hover:text-white'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Pendentes ({stats.empty})</span>
          </button>
        </div>

        {/* Completion Progress Bar */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-xs font-bold text-white font-mono">{stats.percentage}%</span>
            <span className="text-[10px] text-neutral-400 block">Preenchido</span>
          </div>
          <div className="w-28 h-2 bg-neutral-800 rounded-full overflow-hidden border border-neutral-700/60">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-300"
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Spreadsheet Table Container */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-5xl mx-auto bg-neutral-900 border border-neutral-800 rounded-2xl shadow-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-800 bg-neutral-950/70 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4 w-28">Ano / Edição</th>
                <th className="py-3 px-4 w-20 text-center">Escudo</th>
                <th className="py-3 px-4">Campeão Vencedor</th>
                <th className="py-3 px-4 w-36">Status</th>
                <th className="py-3 px-4 w-44 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/60 text-xs">
              {filteredCells.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-neutral-500">
                    <Trophy className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-semibold text-neutral-300">Nenhuma edição encontrada</p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Verifique os filtros de pesquisa ou volte para a visualização completa.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCells.map((cell, index) => {
                  const bankItem = cell.imageId ? imageBankMap.get(cell.imageId) : undefined;
                  const displayImageUrl = bankItem?.url || cell.customImageUrl;
                  const championName = bankItem?.name || cell.championName || '';
                  const isFilled = !!championName;
                  const isEditing = editingCellId === cell.id;

                  return (
                    <tr
                      key={cell.id}
                      className="hover:bg-neutral-850/60 transition-colors group"
                    >
                      {/* Row Index */}
                      <td className="py-2.5 px-4 text-center text-neutral-500 font-mono text-[11px]">
                        {index + 1}
                      </td>

                      {/* Year */}
                      <td className="py-2.5 px-4">
                        <span className="font-mono font-bold text-white text-sm bg-neutral-800/80 border border-neutral-700/60 px-2.5 py-1 rounded-lg inline-block">
                          {cell.year}
                        </span>
                      </td>

                      {/* Shield Thumbnail */}
                      <td className="py-2.5 px-4 text-center">
                        <button
                          onClick={() => onOpenImagePickerForCell(cell.id)}
                          className="w-10 h-10 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-indigo-500/80 p-1 inline-flex items-center justify-center transition-all hover:scale-105 shadow-xs"
                          title="Clique para escolher ou trocar o escudo do campeão"
                        >
                          {displayImageUrl ? (
                            <img
                              src={displayImageUrl}
                              alt={championName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain filter drop-shadow-xs"
                            />
                          ) : (
                            <Plus className="w-4 h-4 text-neutral-500 hover:text-indigo-400" />
                          )}
                        </button>
                      </td>

                      {/* Champion Name (Text / Edit) */}
                      <td className="py-2.5 px-4">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5 max-w-sm">
                            <input
                              type="text"
                              value={editNameText}
                              onChange={(e) => setEditNameText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveName(cell.id);
                                if (e.key === 'Escape') setEditingCellId(null);
                              }}
                              autoFocus
                              placeholder="Digite o nome do clube..."
                              className="w-full px-2.5 py-1 bg-neutral-950 border border-indigo-500 rounded-lg text-white font-semibold text-xs focus:outline-none"
                            />
                            <button
                              onClick={() => handleSaveName(cell.id)}
                              className="p-1 text-emerald-400 hover:text-emerald-300"
                              title="Salvar Nome"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {isFilled ? (
                              <span
                                onClick={() => {
                                  setEditingCellId(cell.id);
                                  setEditNameText(championName);
                                }}
                                className="font-bold text-white text-sm hover:text-indigo-300 cursor-pointer transition-colors"
                                title="Clique para editar nome de texto"
                              >
                                {championName}
                              </span>
                            ) : (
                              <span
                                onClick={() => onOpenImagePickerForCell(cell.id)}
                                className="text-neutral-500 italic hover:text-neutral-300 cursor-pointer transition-colors"
                              >
                                Nenhum campeão inserido
                              </span>
                            )}

                            <button
                              onClick={() => {
                                setEditingCellId(cell.id);
                                setEditNameText(championName);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1 text-neutral-500 hover:text-white rounded transition-opacity"
                              title="Editar texto do nome"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Status Badge */}
                      <td className="py-2.5 px-4">
                        {isFilled ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            Definido
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-neutral-800 text-neutral-400 border border-neutral-700/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80" />
                            Pendente
                          </span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => onOpenImagePickerForCell(cell.id)}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 transition-all flex items-center gap-1"
                            title="Escolher campeão da lista alfabética"
                          >
                            <ImageIcon className="w-3 h-3" />
                            <span>{isFilled ? 'Trocar' : 'Inserir'}</span>
                          </button>

                          {isFilled && (
                            <button
                              onClick={() => handleClearCell(cell.id)}
                              className="p-1 text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                              title="Remover campeão desta edição"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Sticky Info Bar */}
      <div className="px-6 py-3 border-t border-neutral-800 bg-neutral-900/90 flex flex-wrap items-center justify-between text-xs text-neutral-400 shrink-0">
        <div>
          <span>Exibindo <strong>{filteredCells.length}</strong> de <strong>{project.cells.length}</strong> edições do torneio.</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => exportProjectToCsv(project)}
            className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar Planilha .CSV</span>
          </button>
          <span>•</span>
          <button
            onClick={onBackToEditor}
            className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1.5 transition-colors"
          >
            <span>Ver Arte no Diagramador</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
