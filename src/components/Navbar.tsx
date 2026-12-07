import React from 'react';
import {
  Trophy,
  Layout,
  Image as ImageIcon,
  Download,
  Plus,
  Medal,
  Sparkles,
  Undo2,
  Redo2,
  Home,
  Sliders,
  X,
  FolderOpen,
  ChevronDown,
  Maximize2,
  FileSpreadsheet,
  Save,
  Check
} from 'lucide-react';

interface NavbarProps {
  currentView: 'home' | 'editor' | 'spreadsheet' | 'rankings';
  onSwitchView: (view: 'home' | 'editor' | 'spreadsheet' | 'rankings') => void;
  projectName?: string;
  folderName?: string;
  dimensionsText?: string;
  onOpenProjectsManager: () => void;
  onOpenCanvasDimensions: () => void;
  onOpenNewProject: () => void;
  onOpenImageBank: () => void;
  onOpenTitleEditor: () => void;
  onOpenExport: () => void;
  onOpenSaveProject: () => void;
  isSavedRecently?: boolean;
  imageCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isMobileSidebarOpen?: boolean;
  onToggleMobileSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onSwitchView,
  projectName,
  folderName,
  dimensionsText,
  onOpenProjectsManager,
  onOpenCanvasDimensions,
  onOpenNewProject,
  onOpenImageBank,
  onOpenTitleEditor,
  onOpenExport,
  onOpenSaveProject,
  isSavedRecently,
  imageCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isMobileSidebarOpen,
  onToggleMobileSidebar,
}) => {
  return (
    <header className="h-14 bg-neutral-900 border-b border-neutral-800 flex items-center justify-between px-3 sm:px-6 select-none shrink-0 z-40">
      {/* Brand logo & Project Switcher */}
      <div className="flex items-center gap-2 sm:gap-3">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onSwitchView('home');
          }}
          className="text-base font-black tracking-tight text-white hover:text-indigo-400 transition-colors flex items-center gap-2 group shrink-0"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-600/20 group-hover:scale-105 transition-transform shrink-0">
            <Trophy className="w-4 h-4 fill-white/20" />
          </div>
          <span className="hidden sm:inline font-mono uppercase tracking-wider text-[10px] font-extrabold bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-300">
            PRO
          </span>
          <span className="font-extrabold tracking-tight hidden xs:inline">ChronoChamp</span>
        </a>

        {/* Project Switcher button */}
        <button
          onClick={onOpenProjectsManager}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-800 border border-neutral-700/60 text-xs font-semibold text-neutral-200 transition-colors shrink-0"
          title="Pastas & Projetos na Nuvem do App"
        >
          <FolderOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <div className="flex items-center gap-1.5 max-w-[130px] sm:max-w-[200px] truncate">
            {folderName && (
              <span className="text-[10px] text-neutral-300 bg-neutral-900 border border-neutral-700/60 px-1.5 py-0.2 rounded font-mono hidden md:inline truncate">
                {folderName}
              </span>
            )}
            <span className="truncate text-white">{projectName || 'Meus Projetos'}</span>
          </div>
          <ChevronDown className="w-3 h-3 text-neutral-400 shrink-0" />
        </button>

        {/* Global Undo & Redo buttons */}
        <div className="hidden sm:flex items-center gap-0.5 pl-1 border-l border-neutral-800">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 disabled:opacity-25 disabled:hover:bg-transparent transition-colors"
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 disabled:opacity-25 disabled:hover:bg-transparent transition-colors"
            title="Refazer (Ctrl+Y / Ctrl+Shift+Z)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main View Switcher Pills */}
      <nav className="flex items-center gap-1 bg-neutral-950/80 p-1 rounded-xl border border-neutral-800">
        <button
          onClick={() => onSwitchView('home')}
          className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            currentView === 'home'
              ? 'bg-neutral-800 text-white shadow-xs'
              : 'text-neutral-400 hover:text-white'
          }`}
          title="Início & Modelos Virgens"
        >
          <Home className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden md:inline">Início</span>
        </button>

        <button
          onClick={() => onSwitchView('editor')}
          className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            currentView === 'editor'
              ? 'bg-neutral-800 text-white shadow-xs'
              : 'text-neutral-400 hover:text-white'
          }`}
          title="Editor Visual do Pôster"
        >
          <Layout className="w-3.5 h-3.5" />
          <span>Editor</span>
        </button>

        {/* Planilha .CSV Mode Tab */}
        <button
          onClick={() => onSwitchView('spreadsheet')}
          className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            currentView === 'spreadsheet'
              ? 'bg-neutral-800 text-white shadow-xs text-emerald-400'
              : 'text-neutral-400 hover:text-white'
          }`}
          title="Modo Planilha: Insira campeões linha a linha e exporte .CSV"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
          <span>Planilha .CSV</span>
        </button>

        <button
          onClick={() => onSwitchView('rankings')}
          className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            currentView === 'rankings'
              ? 'bg-neutral-800 text-white shadow-xs'
              : 'text-neutral-400 hover:text-white'
          }`}
          title="Quadro Histórico de Campeões"
        >
          <Medal className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden lg:inline">Ranking</span>
        </button>

        <button
          onClick={onOpenImageBank}
          className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-neutral-400 hover:text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          title="Banco de Imagens .PNG (adicione e gerencie escudos)"
        >
          <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden xl:inline">Banco PNG</span>
          <span className="text-[10px] text-neutral-300 bg-neutral-800 font-mono px-1.5 py-0.2 rounded">
            {imageCount}
          </span>
        </button>
      </nav>

      {/* Primary Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Dedicated Dimensions Quick Button */}
        {dimensionsText && (
          <button
            onClick={onOpenCanvasDimensions}
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-800 border border-neutral-700 text-xs font-mono text-neutral-300 hover:text-white transition-colors"
            title="Escolher as dimensões da imagem final"
          >
            <Maximize2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>{dimensionsText}</span>
          </button>
        )}

        {/* Save Project Button */}
        <button
          onClick={onOpenSaveProject}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs border whitespace-nowrap ${
            isSavedRecently
              ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-300'
              : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-200 hover:text-white'
          }`}
          title="Salvar projeto completo (Ctrl+S) ou baixar arquivo offline com todos os escudos e campeões"
        >
          {isSavedRecently ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Save className="w-3.5 h-3.5 text-indigo-400" />
          )}
          <span>{isSavedRecently ? 'Salvo!' : 'Salvar'}</span>
        </button>

        <button
          onClick={onOpenExport}
          className="px-3 sm:px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors whitespace-nowrap"
          title="Exportar documento PDF ou imagem PNG em alta resolução"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Exportar</span>
        </button>

        {/* Mobile Toggle Button for Inspector on small screens */}
        {currentView === 'editor' && onToggleMobileSidebar && (
          <button
            onClick={onToggleMobileSidebar}
            className="md:hidden p-1.5 rounded-lg bg-neutral-800 text-neutral-200 hover:text-white border border-neutral-700 transition-colors"
            title="Alternar Inspetor de Propriedades"
          >
            {isMobileSidebarOpen ? <X className="w-4 h-4" /> : <Sliders className="w-4 h-4" />}
          </button>
        )}
      </div>
    </header>
  );
};
