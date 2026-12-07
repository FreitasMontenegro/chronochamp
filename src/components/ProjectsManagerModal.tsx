import React, { useState, useMemo } from 'react';
import {
  FolderOpen,
  Plus,
  Trash2,
  Copy,
  Edit2,
  Download,
  Upload,
  X,
  Check,
  Calendar,
  Layers,
  Image as ImageIcon,
  Clock,
  Sparkles,
  ExternalLink,
  AlertCircle,
  Layout,
  FileSpreadsheet,
  Trophy,
  Search,
  MoreVertical,
  Cloud,
  ChevronRight,
  FolderPlus,
  MoveRight
} from 'lucide-react';
import { ProjectState, ProjectFolder } from '../types';
import { exportProjectJson } from '../utils/exportUtils';
import { exportFullAppBackup, importFullAppBackup } from '../utils/projectStorage';

interface ProjectsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectState[];
  folders: ProjectFolder[];
  activeProjectId: string;
  onSelectProjectInMode: (project: ProjectState, mode: 'editor' | 'spreadsheet' | 'rankings' | 'imageBank') => void;
  onCreateNewProject: (folderId?: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onRenameProject: (id: string, newName: string) => void;
  onMoveProjectToFolder: (projectId: string, folderId: string) => void;
  onCreateFolder: (name: string, color?: string) => ProjectFolder;
  onRenameFolder: (folderId: string, newName: string) => void;
  onDeleteFolder: (folderId: string, deleteProjectsInside: boolean) => void;
  onImportBackup: () => void;
}

export const ProjectsManagerModal: React.FC<ProjectsManagerModalProps> = ({
  isOpen,
  onClose,
  projects,
  folders,
  activeProjectId,
  onSelectProjectInMode,
  onCreateNewProject,
  onDuplicateProject,
  onDeleteProject,
  onRenameProject,
  onMoveProjectToFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onImportBackup,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Project rename inline state
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editProjectNameText, setEditProjectNameText] = useState('');
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);

  // Folder create & edit states
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderNameInput, setNewFolderNameInput] = useState('');
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editFolderNameInput, setEditFolderNameInput] = useState('');
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);
  const [deleteFolderProjectsChoice, setDeleteFolderProjectsChoice] = useState<'move' | 'delete'>('move');

  // Move project modal/dropdown state
  const [movingProjectId, setMovingProjectId] = useState<string | null>(null);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Folder map
  const folderMap = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);

  // Filter projects by folder and search
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const pFolder = p.folderId || 'folder_geral';
      const matchesFolder = selectedFolderId === 'all' || pFolder === selectedFolderId;
      const matchesSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
        p.title?.text?.toLowerCase().includes(searchQuery.toLowerCase().trim());
      return matchesFolder && matchesSearch;
    });
  }, [projects, selectedFolderId, searchQuery]);

  // Project count per folder
  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    projects.forEach((p) => {
      const fid = p.folderId || 'folder_geral';
      counts[fid] = (counts[fid] || 0) + 1;
    });
    return counts;
  }, [projects]);

  if (!isOpen) return null;

  const handleStartRenameProject = (proj: ProjectState, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProjectId(proj.id);
    setEditProjectNameText(proj.name);
  };

  const handleSaveRenameProject = (id: string, e: React.MouseEvent | React.FormEvent) => {
    e.stopPropagation();
    if (editProjectNameText.trim()) {
      onRenameProject(id, editProjectNameText.trim());
    }
    setEditingProjectId(null);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderNameInput.trim()) {
      const created = onCreateFolder(newFolderNameInput.trim());
      setSelectedFolderId(created.id);
      setNewFolderNameInput('');
      setIsCreatingFolder(false);
      setNotification({ type: 'success', message: `Pasta "${created.name}" criada com sucesso!` });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleSaveRenameFolder = (id: string, e: React.FormEvent) => {
    e.preventDefault();
    if (editFolderNameInput.trim()) {
      onRenameFolder(id, editFolderNameInput.trim());
      setEditingFolderId(null);
    }
  };

  const handleDeleteFolderConfirmed = (folderId: string) => {
    onDeleteFolder(folderId, deleteFolderProjectsChoice === 'delete');
    setConfirmDeleteFolderId(null);
    setSelectedFolderId('all');
    setNotification({ type: 'success', message: 'Pasta excluída com sucesso!' });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const res = importFullAppBackup(content);
          if (res.success) {
            onImportBackup();
            setNotification({ type: 'success', message: res.message });
          } else {
            setNotification({ type: 'error', message: res.message });
          }
        } catch {
          setNotification({ type: 'error', message: 'Erro ao ler arquivo JSON.' });
        }
        setTimeout(() => setNotification(null), 4000);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-6xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[90vh] max-h-[850px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
              <Cloud className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">Nuvem do App: Pastas & Projetos</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Armazenamento Permanente
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Organize seus pôsteres em pastas. Acesse cada projeto diretamente no Editor, Planilha, Ranking ou Banco.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onCreateNewProject(selectedFolderId !== 'all' ? selectedFolderId : undefined);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/30 transition-all hover:scale-[1.02]"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Projeto</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Global Notifications */}
        {notification && (
          <div
            className={`px-6 py-2.5 flex items-center justify-between text-xs border-b ${
              notification.type === 'success'
                ? 'bg-emerald-950/70 border-emerald-800 text-emerald-200'
                : 'bg-rose-950/70 border-rose-800 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{notification.message}</span>
            </div>
            <button onClick={() => setNotification(null)} className="p-1 opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Action Toolbar */}
        <div className="px-6 py-2.5 border-b border-neutral-800/80 bg-neutral-950/60 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-neutral-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar projeto salvo..."
                className="w-full pl-8 pr-3 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <span className="text-neutral-400">
              Total de pôsteres na nuvem: <strong className="text-white">{projects.length}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={exportFullAppBackup}
              className="text-neutral-300 hover:text-white font-medium flex items-center gap-1.5 transition-colors"
              title="Baixar arquivo de backup com todas as pastas e todos os projetos"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>Exportar Backup Nuvem (.JSON)</span>
            </button>

            <span className="text-neutral-700">|</span>

            <label className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>Restaurar / Importar (.JSON)</span>
              <input type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        </div>

        {/* Main Body: Two Columns (Folders Sidebar + Projects Grid) */}
        <div className="flex-1 flex overflow-hidden">
          {/* LEFT: Folders List Panel */}
          <div className="w-64 sm:w-72 border-r border-neutral-800 bg-neutral-950/50 flex flex-col shrink-0">
            <div className="p-3.5 border-b border-neutral-800 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
                <span>Pastas do App</span>
              </span>

              <button
                onClick={() => setIsCreatingFolder(true)}
                className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-indigo-300 hover:text-indigo-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                title="Criar nova pasta para organizar projetos"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Nova Pasta</span>
              </button>
            </div>

            {/* Inline New Folder Input */}
            {isCreatingFolder && (
              <form onSubmit={handleCreateFolder} className="p-3 border-b border-neutral-800 bg-neutral-900/90 space-y-2">
                <div className="text-[11px] font-semibold text-neutral-300">Nova Pasta:</div>
                <input
                  type="text"
                  value={newFolderNameInput}
                  onChange={(e) => setNewFolderNameInput(e.target.value)}
                  placeholder="Nome da pasta..."
                  className="w-full px-2.5 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
                  autoFocus
                />
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsCreatingFolder(false)}
                    className="px-2.5 py-1 text-[11px] text-neutral-400 hover:text-white rounded"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold rounded"
                  >
                    Criar
                  </button>
                </div>
              </form>
            )}

            {/* Folders List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {/* All Projects Item */}
              <button
                onClick={() => setSelectedFolderId('all')}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition-all ${
                  selectedFolderId === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Layers className="w-4 h-4 shrink-0" />
                  <span className="truncate">Todos os Projetos</span>
                </div>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                    selectedFolderId === 'all' ? 'bg-white/20 text-white' : 'bg-neutral-900 text-neutral-500'
                  }`}
                >
                  {projects.length}
                </span>
              </button>

              <div className="pt-2 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                Pastas Criadas ({folders.length})
              </div>

              {folders.map((folder) => {
                const isSelected = selectedFolderId === folder.id;
                const count = folderCounts[folder.id] || 0;
                const isEditing = editingFolderId === folder.id;

                if (isEditing) {
                  return (
                    <form
                      key={folder.id}
                      onSubmit={(e) => handleSaveRenameFolder(folder.id, e)}
                      className="p-2 bg-neutral-900 border border-neutral-700 rounded-xl space-y-1.5"
                    >
                      <input
                        type="text"
                        value={editFolderNameInput}
                        onChange={(e) => setEditFolderNameInput(e.target.value)}
                        className="w-full px-2 py-1 bg-neutral-950 border border-neutral-700 rounded text-xs text-white"
                        autoFocus
                      />
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingFolderId(null)}
                          className="px-2 py-0.5 text-[10px] text-neutral-400"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-2.5 py-0.5 bg-indigo-600 text-white text-[10px] font-bold rounded"
                        >
                          Salvar
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={folder.id}
                    onClick={() => setSelectedFolderId(folder.id)}
                    className={`group w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-neutral-800 text-white border border-indigo-500/50 shadow-xs'
                        : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/60 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-md shrink-0 shadow-xs"
                        style={{ backgroundColor: folder.color || '#6366f1' }}
                      />
                      <span className="truncate">{folder.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-900/80 text-neutral-400">
                        {count}
                      </span>

                      {/* Folder actions dropdown / buttons */}
                      <div className="hidden group-hover:flex items-center gap-0.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingFolderId(folder.id);
                            setEditFolderNameInput(folder.name);
                          }}
                          className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-700 rounded"
                          title="Renomear pasta"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>

                        {folder.id !== 'folder_geral' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteFolderId(folder.id);
                            }}
                            className="p-1 text-neutral-400 hover:text-rose-400 hover:bg-neutral-700 rounded"
                            title="Excluir pasta"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Folder delete confirm popup */}
            {confirmDeleteFolderId && (
              <div className="p-3 bg-neutral-900 border-t border-rose-800 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-rose-300 font-bold">
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <span>Excluir Pasta?</span>
                </div>
                <div className="text-[11px] text-neutral-300">
                  O que fazer com os projetos desta pasta?
                </div>
                <div className="space-y-1 text-[11px]">
                  <label className="flex items-center gap-1.5 text-neutral-300 cursor-pointer">
                    <input
                      type="radio"
                      checked={deleteFolderProjectsChoice === 'move'}
                      onChange={() => setDeleteFolderProjectsChoice('move')}
                    />
                    <span>Mover projetos para "Geral"</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-rose-300 cursor-pointer">
                    <input
                      type="radio"
                      checked={deleteFolderProjectsChoice === 'delete'}
                      onChange={() => setDeleteFolderProjectsChoice('delete')}
                    />
                    <span>Excluir também os projetos</span>
                  </label>
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    onClick={() => setConfirmDeleteFolderId(null)}
                    className="px-2 py-1 text-[11px] text-neutral-400 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => handleDeleteFolderConfirmed(confirmDeleteFolderId)}
                    className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] rounded"
                  >
                    Confirmar Exclusão
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Projects in selected folder Grid */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-neutral-900/40">
            {/* Folder Title bar in right panel */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">
                  {selectedFolderId === 'all'
                    ? 'Todos os Projetos'
                    : `Pasta: ${folderMap.get(selectedFolderId)?.name || 'Geral'}`}
                </span>
                <span className="text-xs text-neutral-500">
                  ({filteredProjects.length} {filteredProjects.length === 1 ? 'projeto' : 'projetos'})
                </span>
              </div>

              {selectedFolderId !== 'all' && (
                <button
                  onClick={() => {
                    onClose();
                    onCreateNewProject(selectedFolderId);
                  }}
                  className="px-3 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-indigo-300 text-xs font-semibold flex items-center gap-1 border border-neutral-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar Projeto Nesta Pasta</span>
                </button>
              )}
            </div>

            {filteredProjects.length === 0 ? (
              <div className="p-16 text-center text-neutral-500 space-y-3">
                <FolderOpen className="w-12 h-12 mx-auto opacity-30 text-neutral-400" />
                <p className="text-sm font-semibold text-neutral-300">Nenhum projeto encontrado nesta pasta</p>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  Crie um novo projeto ou mova um projeto existente para esta pasta.
                </p>
                <button
                  onClick={() => {
                    onClose();
                    onCreateNewProject(selectedFolderId !== 'all' ? selectedFolderId : undefined);
                  }}
                  className="mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  Criar Primeiro Projeto
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProjects.map((proj) => {
                  const isActive = proj.id === activeProjectId;
                  const totalYears = proj.cells?.length || 0;
                  const imagesCount = proj.imageBank?.length || 0;
                  const assignedCount = proj.cells?.filter((c) => c.imageId || c.championName).length || 0;
                  const projFolder = folderMap.get(proj.folderId || 'folder_geral');
                  const isConfirmingDelete = confirmDeleteProjectId === proj.id;
                  const isRenaming = editingProjectId === proj.id;
                  const isMoving = movingProjectId === proj.id;

                  return (
                    <div
                      key={proj.id}
                      className={`group relative rounded-2xl border p-4 transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? 'bg-neutral-900 border-indigo-500/80 shadow-lg shadow-indigo-500/10'
                          : 'bg-neutral-900/70 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900'
                      }`}
                    >
                      {/* Top Canvas Preview Thumbnail */}
                      <div
                        className="w-full h-24 rounded-xl p-2.5 border border-white/10 flex flex-col justify-between shadow-inner relative overflow-hidden mb-3.5"
                        style={{
                          background: proj.canvas?.backgroundGradient?.enabled
                            ? `linear-gradient(135deg, ${proj.canvas.backgroundGradient.color1}, ${proj.canvas.backgroundGradient.color2})`
                            : proj.canvas?.backgroundColor || '#110931',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-mono uppercase tracking-wider text-white/80 px-1.5 py-0.5 rounded bg-black/50">
                            {proj.canvas?.width}×{proj.canvas?.height} ({proj.canvas?.preset || '4:5'})
                          </span>

                          <div className="flex items-center gap-1.5">
                            {/* Folder Pill */}
                            <span
                              className="text-[9px] font-semibold text-white px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs"
                              style={{ backgroundColor: `${projFolder?.color || '#6366f1'}cc` }}
                            >
                              <span>{projFolder?.name || 'Geral'}</span>
                            </span>

                            {isActive && (
                              <span className="text-[9px] font-bold text-emerald-300 bg-emerald-950/90 border border-emerald-600 px-2 py-0.5 rounded-full">
                                Ativo
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-center font-bold text-white text-xs uppercase line-clamp-1 drop-shadow-md">
                          {proj.title?.text || proj.name}
                        </div>
                      </div>

                      {/* Project Title and Stats */}
                      <div className="space-y-1.5 mb-3">
                        {isRenaming ? (
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={editProjectNameText}
                              onChange={(e) => setEditProjectNameText(e.target.value)}
                              className="flex-1 px-2.5 py-1 text-xs bg-neutral-950 border border-neutral-700 rounded-lg text-white font-bold"
                              autoFocus
                            />
                            <button
                              onClick={(e) => handleSaveRenameProject(proj.id, e)}
                              className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-500"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingProjectId(null)}
                              className="p-1 text-neutral-400 hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-bold text-white truncate max-w-[200px]" title={proj.name}>
                              {proj.name}
                            </h4>
                            <button
                              onClick={(e) => handleStartRenameProject(proj, e)}
                              className="p-1 text-neutral-500 hover:text-white rounded"
                              title="Renomear"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-3 text-[11px] text-neutral-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-cyan-400" />
                            <span>{totalYears} anos ({assignedCount} campeões)</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <ImageIcon className="w-3 h-3 text-indigo-400" />
                            <span>{imagesCount} escudos</span>
                          </span>
                        </div>
                      </div>

                      {/* Move Folder Dropdown inline */}
                      {isMoving && (
                        <div className="p-2.5 mb-3 bg-neutral-950 border border-indigo-500/50 rounded-xl space-y-1.5 text-xs">
                          <span className="text-[11px] text-neutral-300 font-semibold">Mover para a pasta:</span>
                          <select
                            value={proj.folderId || 'folder_geral'}
                            onChange={(e) => {
                              onMoveProjectToFolder(proj.id, e.target.value);
                              setMovingProjectId(null);
                            }}
                            className="w-full px-2 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-white text-xs"
                          >
                            {folders.map((f) => (
                              <option key={f.id} value={f.id}>
                                📁 {f.name}
                              </option>
                            ))}
                          </select>
                          <div className="flex justify-end">
                            <button
                              onClick={() => setMovingProjectId(null)}
                              className="text-[10px] text-neutral-400 hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Delete Confirmation Warning */}
                      {isConfirmingDelete && (
                        <div className="p-3 mb-3 bg-rose-950/80 border border-rose-800 rounded-xl space-y-2 text-xs">
                          <div className="text-rose-200 font-semibold flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                            <span>Excluir este pôster da nuvem?</span>
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setConfirmDeleteProjectId(null)}
                              className="px-2.5 py-1 text-[11px] text-neutral-300 hover:text-white"
                            >
                              Não, cancelar
                            </button>
                            <button
                              onClick={() => {
                                onDeleteProject(proj.id);
                                setConfirmDeleteProjectId(null);
                              }}
                              className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] rounded-lg shadow-sm"
                            >
                              Sim, excluir
                            </button>
                          </div>
                        </div>
                      )}

                      {/* DIRECT ACCESS SHORTCUT BUTTONS (Requested by user: editor, planilha, ranking, banco) */}
                      <div className="pt-2 border-t border-neutral-800/80 space-y-2">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-neutral-400 block">
                          Acessar Individualmente:
                        </span>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            onClick={() => {
                              onClose();
                              onSelectProjectInMode(proj, 'editor');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border border-neutral-700/60"
                            title="Abrir no Diagramador Visual de Pôster"
                          >
                            <Layout className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Editor</span>
                          </button>

                          <button
                            onClick={() => {
                              onClose();
                              onSelectProjectInMode(proj, 'spreadsheet');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border border-neutral-700/60"
                            title="Abrir no Modo Planilha .CSV"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Planilha</span>
                          </button>

                          <button
                            onClick={() => {
                              onClose();
                              onSelectProjectInMode(proj, 'rankings');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border border-neutral-700/60"
                            title="Abrir no Quadro de Campeões e Estatísticas"
                          >
                            <Trophy className="w-3.5 h-3.5 text-amber-400" />
                            <span>Ranking</span>
                          </button>

                          <button
                            onClick={() => {
                              onClose();
                              onSelectProjectInMode(proj, 'imageBank');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border border-neutral-700/60"
                            title="Abrir Banco de Imagens PNG deste projeto"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Banco</span>
                          </button>
                        </div>

                        {/* Additional Utility Actions (Move folder, Duplicate, Export JSON, Delete) */}
                        <div className="flex items-center justify-between pt-1.5 text-xs text-neutral-400">
                          <button
                            onClick={() => setMovingProjectId(proj.id)}
                            className="hover:text-indigo-300 flex items-center gap-1 text-[11px]"
                            title="Mover projeto para outra pasta"
                          >
                            <FolderOpen className="w-3 h-3" />
                            <span>Mover Pasta</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onDuplicateProject(proj.id)}
                              className="hover:text-white p-1"
                              title="Duplicar projeto"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => exportProjectJson(proj)}
                              className="hover:text-white p-1"
                              title="Exportar arquivo .JSON individual"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => setConfirmDeleteProjectId(proj.id)}
                              className="hover:text-rose-400 p-1"
                              title="Excluir projeto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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
    </div>
  );
};
