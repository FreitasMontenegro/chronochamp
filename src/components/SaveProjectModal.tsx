import React, { useState, useEffect } from 'react';
import {
  Save,
  Download,
  Upload,
  Check,
  X,
  FileCheck,
  HardDrive,
  Sparkles,
  Layers,
  Image as ImageIcon,
  Calendar,
  AlertCircle,
  FolderOpen,
  Plus,
  Cloud
} from 'lucide-react';
import { ProjectState, ProjectFolder } from '../types';
import { exportProjectJson } from '../utils/exportUtils';
import confetti from 'canvas-confetti';

interface SaveProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectState;
  folders: ProjectFolder[];
  onSaveToBrowser: (updatedProject: ProjectState) => void;
  onCreateFolder: (name: string) => ProjectFolder;
  onRenameProject: (newName: string) => void;
  onImportProjectJson: (imported: ProjectState) => void;
}

export const SaveProjectModal: React.FC<SaveProjectModalProps> = ({
  isOpen,
  onClose,
  project,
  folders,
  onSaveToBrowser,
  onCreateFolder,
  onRenameProject,
  onImportProjectJson,
}) => {
  const [projectName, setProjectName] = useState(project.name);
  const [selectedFolderId, setSelectedFolderId] = useState<string>(project.folderId || 'folder_geral');
  const [isCreatingNewFolder, setIsCreatingNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setProjectName(project.name);
      setSelectedFolderId(project.folderId || 'folder_geral');
      setIsCreatingNewFolder(false);
      setNewFolderName('');
      setSaveSuccess(false);
      setDownloadSuccess(false);
      setImportError(null);
    }
  }, [isOpen, project.id, project.name, project.folderId]);

  if (!isOpen) return null;

  const handleCreateFolderInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      const created = onCreateFolder(newFolderName.trim());
      setSelectedFolderId(created.id);
      setNewFolderName('');
      setIsCreatingNewFolder(false);
    }
  };

  const handleSaveBrowser = () => {
    const trimmedName = projectName.trim() || project.name;
    if (trimmedName !== project.name) {
      onRenameProject(trimmedName);
    }
    const updated: ProjectState = {
      ...project,
      name: trimmedName,
      folderId: selectedFolderId,
      updatedAt: Date.now(),
    };

    onSaveToBrowser(updated);
    setSaveSuccess(true);
    confetti({ particleCount: 40, spread: 55, origin: { y: 0.6 } });
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 1200);
  };

  const handleDownloadFile = () => {
    const trimmedName = projectName.trim() || project.name;
    const currentToExport: ProjectState = {
      ...project,
      name: trimmedName,
      folderId: selectedFolderId,
      updatedAt: Date.now(),
    };
    exportProjectJson(currentToExport);
    setDownloadSuccess(true);
    confetti({ particleCount: 40, spread: 60, origin: { y: 0.7 } });
    setTimeout(() => setDownloadSuccess(false), 2500);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string) as ProjectState;
          if (parsed.canvas && parsed.grid && parsed.cells) {
            onImportProjectJson(parsed);
            onClose();
          } else {
            setImportError('Arquivo JSON incompatível. Verifique se é um arquivo do ChronoChamp.');
          }
        } catch {
          setImportError('Erro ao ler arquivo do projeto.');
        }
      };
      reader.readAsText(file);
    }
  };

  const assignedCount = project.cells.filter((c) => c.imageId || c.championName).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Salvar na Nuvem do App</h3>
              <p className="text-xs text-neutral-400">
                Salva todas as edições, imagens e campeões em sua pasta permanente.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {/* Project Name Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-300">
              Nome do Projeto
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Ex: Campeões da Copa do Mundo"
              className="w-full px-3.5 py-2.5 text-sm bg-neutral-800/90 border border-neutral-700 rounded-xl text-white font-semibold focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Folder Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
                <span>Salvar na Pasta</span>
              </label>

              {!isCreatingNewFolder && (
                <button
                  type="button"
                  onClick={() => setIsCreatingNewFolder(true)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Criar Nova Pasta</span>
                </button>
              )}
            </div>

            {isCreatingNewFolder ? (
              <form onSubmit={handleCreateFolderInline} className="p-3 rounded-xl bg-neutral-950 border border-indigo-500/50 space-y-2">
                <span className="text-[11px] text-neutral-300 font-medium">Nome da nova pasta:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Ex: Fórmula 1, Basquete NBA..."
                    className="flex-1 px-3 py-1.5 text-xs bg-neutral-900 border border-neutral-700 rounded-lg text-white focus:outline-none focus:border-indigo-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
                  >
                    Criar & Selecionar
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingNewFolder(false)}
                    className="p-1.5 text-neutral-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </form>
            ) : (
              <select
                value={selectedFolderId}
                onChange={(e) => setSelectedFolderId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-neutral-800/90 border border-neutral-700 rounded-xl text-white font-semibold focus:outline-none focus:border-indigo-500"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    📁 {f.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Cloud Persistence Guarantee Banner */}
          <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex items-start gap-3">
            <Cloud className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
            <div className="text-xs text-neutral-300 leading-relaxed">
              <span className="font-bold text-white block">Armazenamento Permanente na Nuvem do App</span>
              Todos os projetos salvos permanecem gravados na memória persistente (IndexedDB) deste app até que você decida excluí-los.
            </div>
          </div>

          {/* Project Details Overview Card */}
          <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800 space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
              Conteúdo do Arquivo de Salvamento:
            </span>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-neutral-900/80 border border-neutral-800">
                <span className="text-[10px] text-neutral-400 block flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-cyan-400" />
                  Edições
                </span>
                <span className="font-bold text-white text-sm font-mono mt-0.5 block">
                  {project.cells.length} anos
                </span>
                <span className="text-[10px] text-emerald-400">
                  {assignedCount} campeões
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-neutral-900/80 border border-neutral-800">
                <span className="text-[10px] text-neutral-400 block flex items-center gap-1">
                  <ImageIcon className="w-3 h-3 text-indigo-400" />
                  Escudos Anexos
                </span>
                <span className="font-bold text-white text-sm font-mono mt-0.5 block">
                  {project.imageBank.length} times
                </span>
                <span className="text-[10px] text-neutral-500">
                  PNGs embutidos
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-neutral-900/80 border border-neutral-800">
                <span className="text-[10px] text-neutral-400 block flex items-center gap-1">
                  <Layers className="w-3 h-3 text-amber-400" />
                  Grid & Cores
                </span>
                <span className="font-bold text-white text-sm font-mono mt-0.5 block">
                  {project.canvas.width}×{project.canvas.height}
                </span>
                <span className="text-[10px] text-neutral-500">
                  Layout completo
                </span>
              </div>
            </div>
          </div>

          {importError && (
            <div className="p-3 bg-rose-950/60 border border-rose-800 rounded-xl text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2.5 pt-2">
            <button
              onClick={handleSaveBrowser}
              className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg ${
                saveSuccess
                  ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30 hover:scale-[1.01]'
              }`}
            >
              {saveSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Projeto Salvo com Sucesso na Nuvem do App!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Salvar na Pasta do App (Permanente)</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownloadFile}
              className={`w-full py-2.5 px-4 rounded-xl font-semibold text-xs border transition-all flex items-center justify-center gap-2 ${
                downloadSuccess
                  ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
                  : 'bg-neutral-800/80 hover:bg-neutral-800 border-neutral-700 text-neutral-200 hover:text-white'
              }`}
            >
              {downloadSuccess ? (
                <>
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  <span>Arquivo .JSON Baixado!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-indigo-400" />
                  <span>Baixar Arquivo Completo do Projeto (.JSON)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="px-6 py-3 border-t border-neutral-800/80 bg-neutral-950/80 flex items-center justify-between text-[11px] text-neutral-400">
          <span>Tudo (campeões, imagens e layout) é preservado.</span>
          <label className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer flex items-center gap-1">
            <Upload className="w-3 h-3" />
            <span>Restaurar outro .JSON</span>
            <input type="file" accept=".json" className="hidden" onChange={handleFileInput} />
          </label>
        </div>
      </div>
    </div>
  );
};
